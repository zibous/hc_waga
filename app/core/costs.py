# app/core/costs.py
"""Lädt und interpretiert die Preiskonfiguration (Lokal mit HTTP-Fallback) aus energiepreise.yaml."""

import logging
import os
from datetime import date
from pathlib import Path
from typing import Optional

import requests
import yaml

logger = logging.getLogger("MeterReader.Costs")


def _get_env_clean(key: str, default: str = "") -> str:
    """Liest eine Umgebungsvariable sauber aus (ohne Anführungszeichen/Leerzeichen)."""
    return os.getenv(key, default).strip().strip('"').strip("'")


def _get_costs_yaml() -> str:
    """Liest COSTS_YAML aus der Umgebung (.env)."""
    return _get_env_clean("COSTS_YAML", "")


def _get_costs_url() -> str:
    """Liest COSTS_URL aus der Umgebung (.env) mit Standardwert."""
    return _get_env_clean("COSTS_URL", "http://localhost/config/energiepreise.yaml")


class CostConfig:
    """Verwaltet Gas- und Wasserpreise primär lokal (COSTS_YAML), Fallback per HTTP (COSTS_URL)."""

    def __init__(self, yaml_path: Optional[str | Path] = None, costs_url: Optional[str] = None):
        raw_yaml_path = str(yaml_path) if yaml_path is not None else _get_costs_yaml()
        self.yaml_path = raw_yaml_path.strip().strip('"').strip("'")
        self.costs_url = (costs_url or _get_costs_url()).strip().strip('"').strip("'")
        self._data: dict = {}
        self._load()

    def _load(self) -> None:
        # 1. Versuch: Lokale Datei über COSTS_YAML / yaml_path
        if self.yaml_path:
            path = Path(self.yaml_path)
            if path.is_file():
                try:
                    self._data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
                    logger.info(f"Preiskonfiguration aus lokaler Datei geladen: {path}")
                    return
                except Exception as e:
                    logger.warning(f"Fehler beim Lesen der lokalen Datei ({path}): {e} – versuche HTTP-Fallback.")
            else:
                logger.debug(f"Lokale Datei nicht gefunden ({path}) – nutze HTTP-Fallback.")

        # 2. Versuch (Fallback): HTTP-Request über COSTS_URL
        if not self.costs_url:
            logger.warning("Weder gültige COSTS_YAML noch COSTS_URL gesetzt.")
            return

        try:
            response = requests.get(self.costs_url, timeout=3)
            response.raise_for_status()
            self._data = yaml.safe_load(response.text) or {}
            logger.info(f"Preiskonfiguration per HTTP geladen von: {self.costs_url}")
        except Exception as e:
            logger.error(f"Fehler beim Laden der Preiskonfiguration ({self.costs_url}): {e}")

    def _get_sorted_years(self) -> list[int]:
        """Liefert alle gültigen Integer-Jahre aus den geladenen Daten."""
        return sorted(k for k in self._data.keys() if isinstance(k, int))

    @property
    def gas_kwh_per_m3(self) -> float:
        """Brennwert Erdgas (kWh pro m³) aus dem Block 'gas'."""
        return float(self._data.get("gas", {}).get("kwh_per_m3", 10.19))

    def get_gas_price_m3(self, target_date: Optional[date] = None) -> float:
        """Ermittelt den Gaspreis pro m³ für ein Datum (Periode 01.09.–31.08.)."""
        if target_date is None:
            target_date = date.today()

        jahre = self._get_sorted_years()
        if not jahre:
            return 1.25  # Fallback €/m³

        # Monat >= September -> aktuelles Jahr, sonst Vorjahr
        lookup_year = target_date.year if target_date.month >= 9 else target_date.year - 1

        # Passendes Jahr oder nächstgelegenes Vorjahr mit 'gas'-Eintrag suchen
        valid_years = [y for y in jahre if y <= lookup_year and "gas" in self._data[y]]
        if valid_years:
            return float(self._data[max(valid_years)]["gas"])

        # Fallback: letzter verfügbarer Gaspreis
        all_gas_years = [y for y in jahre if "gas" in self._data[y]]
        if all_gas_years:
            return float(self._data[max(all_gas_years)]["gas"])

        return 1.25

    def get_gas_price_kwh(self, target_date: Optional[date] = None) -> float:
        """Ermittelt den Gaspreis pro kWh (umgerechnet aus €/m³ ÷ Brennwert)."""
        price_m3 = self.get_gas_price_m3(target_date)
        faktor = self.gas_kwh_per_m3
        return price_m3 / faktor if faktor > 0 else 0.0

    def get_water_price_m3(self, year: Optional[int] = None) -> float:
        """Ermittelt den Wasserpreis pro m³ für ein Kalenderjahr."""
        if year is None:
            year = date.today().year

        jahre = self._get_sorted_years()
        if not jahre:
            return 6.97  # Fallback €/m³

        # Passendes Jahr oder letztes Vorjahr mit 'wasser'-Eintrag suchen
        valid_years = [y for y in jahre if y <= year and "wasser" in self._data[y]]
        if valid_years:
            return float(self._data[max(valid_years)]["wasser"])

        # Fallback: letzter verfügbarer Wasserpreis
        all_water_years = [y for y in jahre if "wasser" in self._data[y]]
        if all_water_years:
            return float(self._data[max(all_water_years)]["wasser"])

        return 6.97

    def compute_gas_cost(self, gas_m3: float, target_date: Optional[date] = None) -> float:
        """Berechnet Gaskosten: m³ × Brennwert × Preis/kWh (= m³ × Preis/m³)."""
        kwh = gas_m3 * self.gas_kwh_per_m3
        price = self.get_gas_price_kwh(target_date)
        return kwh * price

    def compute_water_cost(self, water_m3: float, year: Optional[int] = None) -> float:
        """Berechnet Wasserkosten: m³ × Preis/m³."""
        price = self.get_water_price_m3(year)
        return water_m3 * price
