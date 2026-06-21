# app/core/costs.py
"""Lädt und interpretiert die Preiskonfiguration aus costs.yaml."""

import logging
from datetime import date
from pathlib import Path
from typing import Optional

import yaml

logger = logging.getLogger("MeterReader.Costs")


class CostConfig:
    """Verwaltet Gas- und Wasserpreise aus costs.yaml."""

    def __init__(self, yaml_path: str | Path):
        self.yaml_path = Path(yaml_path)
        self._data: dict = {}
        self._load()

    def _load(self):
        if not self.yaml_path.exists():
            logger.warning(f"costs.yaml nicht gefunden: {self.yaml_path}")
            return
        with open(self.yaml_path, "r", encoding="utf-8") as f:
            self._data = yaml.safe_load(f) or {}
        logger.info(f"Preiskonfiguration geladen: {self.yaml_path}")

    @property
    def gas_kwh_per_m3(self) -> float:
        """Brennwert Erdgas (kWh pro m³)."""
        return self._data.get("gas", {}).get("kwh_per_m3", 10.19)

    def get_gas_price_kwh(self, target_date: Optional[date] = None) -> float:
        """Ermittelt den Gaspreis pro kWh für ein Datum (period-basiert Sep-Aug)."""
        if target_date is None:
            target_date = date.today()

        periods = self._data.get("gas", {}).get("periods", [])
        for period in periods:
            from_date = date.fromisoformat(period["from"])
            to_date = date.fromisoformat(period["to"])
            if from_date <= target_date <= to_date:
                return period["price_per_kwh"]

        # Fallback: letzter bekannter Preis
        if periods:
            return periods[-1]["price_per_kwh"]
        return 0.12

    def get_water_price_m3(self, year: Optional[int] = None) -> float:
        """Ermittelt den Wasserpreis pro m³ für ein Kalenderjahr."""
        if year is None:
            year = date.today().year

        periods = self._data.get("water", {}).get("periods", [])
        for period in periods:
            if period["year"] == year:
                return period["price_per_m3"]

        # Fallback: letzter bekannter Preis
        if periods:
            return periods[-1]["price_per_m3"]
        return 2.50

    def compute_gas_cost(self, gas_m3: float, target_date: Optional[date] = None) -> float:
        """Berechnet Gaskosten: m³ × Brennwert × Preis/kWh."""
        kwh = gas_m3 * self.gas_kwh_per_m3
        price = self.get_gas_price_kwh(target_date)
        return kwh * price

    def compute_water_cost(self, water_m3: float, year: Optional[int] = None) -> float:
        """Berechnet Wasserkosten: m³ × Preis/m³."""
        price = self.get_water_price_m3(year)
        return water_m3 * price
