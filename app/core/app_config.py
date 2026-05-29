from __future__ import annotations

import logging
import os
from pathlib import Path
from typing import Any, Dict, List
from dotenv import load_dotenv
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from models.gasmeter import GasmeterReadings
from models.watermeter import WatermeterReadings
from models.warmwatermeter import WarmwatermeterReadings

logger = logging.getLogger("MeterReader.Config")

# =================================================================
# 🔧 ABSOLUT SICHERE PFADFINDUNG & PRÜFUNG (KORRIGIERT)
# =================================================================
# Diese Datei liegt in: /dockerapps/apps_v2/hc_waga/app/core/app_config.py
# .parent        -> /dockerapps/apps_v2/hc_waga/app/core/
# .parent.parent -> /dockerapps/apps_v2/hc_waga/app/
# .parent.parent.parent -> /dockerapps/apps_v2/hc_waga/ (Das echte Hauptverzeichnis!)
BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Wir prüfen erst im echten Hauptverzeichnis, danach im aktuellen Arbeitsverzeichnis
if (BASE_DIR / ".env").exists():
    ENV_PATH = BASE_DIR / ".env"
else:
    ENV_PATH = Path(os.getcwd()).parent / ".env"

# Falls das auch nicht klappt, nehmen wir den aktuellen Arbeitsordner als letzte Option
if not ENV_PATH.exists():
    ENV_PATH = Path(os.getcwd()) / ".env"

# 🔥 CRITICAL CHECK: Wenn die .env fehlt, stoppen wir das Programm sofort!
if not ENV_PATH.exists():
    critical_msg = (
        f"\n==================================================\n"
        f"❌ FEHLER: .env-Datei wurde nicht gefunden!\n"
        f"Gesuchter Pfad: {ENV_PATH}\n"
        f"Bitte erstelle die .env-Datei im Hauptverzeichnis.\n"
        f"=================================================="
    )
    logger.critical(critical_msg)
    raise FileNotFoundError(f".env-Datei fehlt unter: {ENV_PATH}")

# Laden der .env im ermittelten Wurzelverzeichnis
load_dotenv(ENV_PATH)


# =================================================================
# ⚙️ SETTINGS SCHEMA (PYDANTIC)
# =================================================================
class AppSettings(BaseSettings):
    """Zentrale Konfigurationsklasse für die Anwendung."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    fetch_interval_seconds: int = Field(
        default=60,
        validation_alias="FETCH_INTERVAL_SECONDS",
    )

    water_sensor_url: str = Field(
        default="",
        validation_alias="WATER_SENSOR_URL",
    )

    gasmeter_sensor_url: str = Field(
        default="",
        validation_alias="GASMETER_SENSOR_URL",
    )

    warmwater_sensor_url: str = Field(
        default="",
        validation_alias="WARMWASSER_SENSOR_URL",
    )

    @property
    def meters_config(self) -> List[Dict[str, Any]]:
        """Baut die dynamische Liste für die Abfrageschleife mit numerischen IDs."""
        return [
            {
                "id": 1,
                "name": "WASSER",
                "url": self.water_sensor_url,
                "model": WatermeterReadings,
            },
            {
                "id": 2,
                "name": "GAS",
                "url": self.gasmeter_sensor_url,
                "model": GasmeterReadings,
            },
            {
                "id": 3,
                "name": "WARMWASSER",
                "url": self.warmwater_sensor_url,
                "model": WarmwatermeterReadings,
            },
        ]


# Instanziierung der Konfigurationsklasse
settings = AppSettings()

# Logs zur Bestätigung, dass alles geladen wurde
logger.info(f"Erfolgreich geladen: .env unter {ENV_PATH}")
