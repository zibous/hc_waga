import json
import logging
import os
from typing import Dict, Optional, Type, TypeVar
from models.base import MeterReading
from core.app_config import settings

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=MeterReading)

DATA_FILE = settings.state_file

def load_persisted_state(
    meters_config: list
) -> Dict[str, Optional[MeterReading]]:
    """Lädt den Zustand aus dem JSON und rekonstruiert die Dataclass-Objekte."""
    state: Dict[str, Optional[MeterReading]] = {
        m["name"]: None for m in meters_config
    }

    if not os.path.exists(DATA_FILE):
        return state

    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            persisted_data = json.load(f)

        # Config in ein Map für schnelleren Zugriff umwandeln
        config_map = {m["name"]: m["model"] for m in meters_config}

        for name, p_meter in persisted_data.items():
            if name in config_map and p_meter:
                model_cls = config_map[name]
                state[name] = model_cls(
                    timestamp=p_meter["timestamp"],
                    total=p_meter["total"],
                    current=p_meter.get("current", 0.0),
                    last_total=p_meter.get("last_total", 0.0),
                    dataurl=p_meter["dataurl"],
                )
                logger.info(
                    f"[{name:<11}] Zustand aus Datei wiederhergestellt "
                    f"({p_meter['total']} m³)."
                )
    except Exception as e:
        logger.error(f"Fehler beim Laden des persistenten Zustands: {e}")

    return state


def save_persisted_state(state: Dict[str, Optional[MeterReading]]):
    """Extrahiert die Kerndaten aus den Modellen und speichert sie als JSON."""
    try:
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)

        serialized = {}
        for name, reading in state.items():
            if reading:
                serialized[name] = {
                    "timestamp": reading.timestamp,
                    "total": reading.total,
                    "current": reading.current,
                    "dataurl": reading.dataurl,
                }

        with open(DATA_FILE, "w", encoding="utf-8") as f:
            json.dump(serialized, f, indent=4, ensure_ascii=False)
    except Exception as e:
        logger.error(f"Fehler beim Speichern des Zustands: {e}")
