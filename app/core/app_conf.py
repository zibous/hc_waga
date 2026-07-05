from __future__ import annotations
from pathlib import Path
from typing import Dict, Any, List

from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

from models.base import MeterReading


BASE_DIR = Path(__file__).resolve().parent.parent.parent


class AppSettings(BaseSettings):
    """Vollständige Konfiguration für hc_waga."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ---------------------------------------------------------
    # 🔧 Allgemeine App-Infos
    # ---------------------------------------------------------
    APP_NAME: str
    APP_VERSION: str

    # ---------------------------------------------------------
    # 🔧 HTTP Server
    # ---------------------------------------------------------
    HOST: str
    PORT: int
    PORT_FRONTEND: int

    # ---------------------------------------------------------
    # 🔧 Intervalle
    # ---------------------------------------------------------
    FETCH_INTERVAL_SECONDS: int

    # ---------------------------------------------------------
    # 🔧 Wasser-Sensor
    # ---------------------------------------------------------
    WATER_NAME: str
    WATER_SENSOR_URL: str
    WATER_HARDWARE: str
    WATER_SENSOR: str
    WATER_SOFTWARE: str

    # ---------------------------------------------------------
    # 🔧 Gas-Sensor
    # ---------------------------------------------------------
    GASMETER_NAME: str
    GASMETER_SENSOR_URL: str
    GASMETER_HARDWARE: str
    GASMETER_SENSOR: str
    GASMETER_SOFTWARE: str

    # ---------------------------------------------------------
    # 🔧 Warmwasser-Sensor
    # ---------------------------------------------------------
    WARMWASSER_NAME: str
    WARMWASSER_SENSOR_URL: str
    WARMWASSER_HARDWARE: str
    WARMWASSER_SENSOR: str
    WARMWASSER_SOFTWARE: str

    # ---------------------------------------------------------
    # 🔧 Faktoren
    # ---------------------------------------------------------
    FACTOR_WASSER: float
    FACTOR_GAS: float
    FACTOR_WARMWASSER: float

    # ---------------------------------------------------------
    # 🔧 Plausibilitätsgrenzen
    # ---------------------------------------------------------
    MAX_DELTA_WASSER: float
    MAX_DELTA_GAS: float
    MAX_DELTA_WARMWASSER: float

    # ---------------------------------------------------------
    # 🔧 Preislisten (automatisch JSON-geparst)
    # ---------------------------------------------------------
    WASSERPREISE: Dict[str, float]
    GASPREISE: Dict[str, float]

    # ---------------------------------------------------------
    # 🔧 Logging
    # ---------------------------------------------------------
    LOG_LEVEL: str
    LOG_MODE: str
    LOG_FILE: str
    LOG_MAX_BYTES: int
    LOG_BACKUP_COUNT: int

    # ---------------------------------------------------------
    # 🔧 MQTT (optional)
    # ---------------------------------------------------------
    MQTT_BROKER: str | None = None
    MQTT_PORT: int | None = None
    MQTT_USER: str | None = None
    MQTT_PASS: str | None = None

    # ---------------------------------------------------------
    # 🔧 Home Assistant (optional)
    # ---------------------------------------------------------
    HA_BASETOPIC: str | None = None
    HA_DISCOVERY: str | None = None
    HA_WEBHOOK_URL: str | None = None
    HA_WEBHOOK_ID: str | None = None

    # ---------------------------------------------------------
    # 🔧 Datenverzeichnis
    # ---------------------------------------------------------
    DATA_DIR_NAME: str = "data"

    # ---------------------------------------------------------
    # 🔧 KPI Dashboard
    # ---------------------------------------------------------
    KPI_APP_ID: str = "hc_waga"
    KPI_APP_NAME: str = "Verbrauch Gas & Wasser"
    KPI_ICON: str = "water_drop"
    KPI_URL: str = "http://nuc:5043"

    @computed_field
    @property
    def data_dir(self) -> Path:
        return BASE_DIR / self.DATA_DIR_NAME

    @computed_field
    @property
    def db_file(self) -> str:
        return str(self.data_dir / "meter_history.db")

    @computed_field
    @property
    def state_file(self) -> str:
        return str(self.data_dir / "meter_state.json")

    # ---------------------------------------------------------
    # 🔧 Dynamische Sensor-Konfiguration
    # ---------------------------------------------------------
    @property
    def meters_config(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": 1,
                "name": self.WATER_NAME,
                "url": self.WATER_SENSOR_URL,
                "model": MeterReading,
                "m3factor": self.FACTOR_WASSER,
                "max_delta": self.MAX_DELTA_WASSER,
                "device": "esp32-watermeter",
            },
            {
                "id": 2,
                "name": self.GASMETER_NAME,
                "url": self.GASMETER_SENSOR_URL,
                "model": MeterReading,
                "m3factor": self.FACTOR_GAS,
                "max_delta": self.MAX_DELTA_GAS,
                "device": "esp32-gasmeter",
            },
            {
                "id": 3,
                "name": self.WARMWASSER_NAME,
                "url": self.WARMWASSER_SENSOR_URL,
                "model": MeterReading,
                "m3factor": self.FACTOR_WARMWASSER,
                "max_delta": self.MAX_DELTA_WARMWASSER,
                "device": "esp32-warmwatermeter",
            },
        ]


settings = AppSettings()
