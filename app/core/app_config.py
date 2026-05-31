from __future__ import annotations

import logging
import os
from pathlib import Path
from typing import Any, Dict, List
from dotenv import load_dotenv
from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

from models.base import MeterReading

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

    # WASSERPREISE='{"2024":2.30,"2025":2.50,"2026":2.65}'
    WASSERPREISE: dict[str, float] = Field(
        default_factory=lambda: {"2026": 0.24}
    )
    # GASPREISE='{"2024":0.11,"2025":0.12,"2026":0.14}'
    GASPREISE: dict[str, float] = Field(
        default_factory=lambda: {"2026": 0.24}
    )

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

    # 🔧 Faktoren & Grenzwerte
    factor_wasser: float = Field(default=0.001, validation_alias="FACTOR_WASSER")
    factor_gas: float = Field(default=10.46, validation_alias="FACTOR_GAS")
    factor_warmwasser: float = Field(default=0.001, validation_alias="FACTOR_WARMWASSER")
    max_delta_wasser: float = Field(default=0.1, validation_alias="MAX_DELTA_WASSER")
    max_delta_gas: float = Field(default=1.00, validation_alias="MAX_DELTA_GAS")
    max_delta_warmwasser: float = Field(default=0.1, validation_alias="MAX_DELTA_WARMWASSER")

    friendly_name: str = Field(default="Heizung", validation_alias="FRIENDLY_NAME")

    # Standardmäßig zeigt DATA_DIR auf das 'data' Verzeichnis im 'app' Ordner
    data_dir_name: str = Field(default="data", validation_alias="DATA_DIR_NAME")

    @computed_field
    @property
    def data_dir(self) -> Path:
        """Berechnet den absoluten Pfad zum Datenverzeichnis immer relativ zur app/ Struktur."""
        # /app/core/app_config.py -> .parent.parent -> /app/
        app_root = Path(__file__).resolve().parent.parent
        resolved_path = app_root / self.data_dir_name
        return resolved_path

    @computed_field
    @property
    def db_file(self) -> str:
        """Liefert den absoluten Pfad zur SQLite-Datenbankdatei."""
        return str(self.data_dir / "meter_history.db")

    @computed_field
    @property
    def state_file(self) -> str:
        """Liefert den absoluten Pfad zur JSON-Zustandsdatei."""
        return str(self.data_dir / "meter_state.json")

    @property
    def meters_config(self) -> List[Dict[str, Any]]:
        """Baut die dynamische Liste für die Abfrageschleife mit numerischen IDs."""
        return [
            {
                "id": 1,
                "name": "WASSER",
                "url": self.water_sensor_url,
                "model": MeterReading,
                "m3factor": self.factor_wasser,
                "max_delta": self.max_delta_wasser,
                "device": "esp32-watermeter",
            },
            {
                "id": 2,
                "name": "GAS",
                "url": self.gasmeter_sensor_url,
                "model": MeterReading,
                "max_delta": self.max_delta_gas,
                "m3factor": self.factor_gas,
                "device": "esp32-gasmeter",
            },
            {
                "id": 3,
                "name": "WARMWASSER",
                "url": self.warmwater_sensor_url,
                "model": MeterReading,
                "max_delta": self.max_delta_warmwasser,
                "m3factor": self.factor_warmwasser,
                "device": "esp32-warmwatermeter",
            },
        ]

# Instanziierung der Konfigurationsklasse
settings = AppSettings()

# Logs zur Bestätigung, dass alles geladen wurde
logger.info(f"Erfolgreich geladen: .env unter {ENV_PATH}")
