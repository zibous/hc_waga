import logging
from typing import Optional, Type, TypeVar, Dict, Any
import requests
from models.base import MeterReading

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=MeterReading)


def fetch_meter(
    url: str,
    model_class: Type[T],
    last_reading: Optional[T] = None,
    meter_config: Optional[Dict[str, Any]] = None
) -> Optional[T]:
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        json_data = response.json()

        if "value" not in json_data:
            logger.error(f"API {url} lieferte kein 'value'-Feld.")
            return None

        # 🔧 DAS MODELL ERLEDIGT ALLES: Parsing, Faktor, Delta & Plausibilität in einem Rutsch!
        return model_class.from_json(
            data=json_data,
            meter_config=meter_config if meter_config else {"url": url, "max_delta": 1.0, "m3factor": 1.0},
            last_reading=last_reading
        )

    except requests.exceptions.Timeout:
        logger.warning(f"Timeout bei {url}.")
    except requests.exceptions.RequestException as e:
        logger.error(f"Netzwerkfehler bei {url}: {e}")
    except (ValueError, IndexError, KeyError) as e:
        logger.error(f"Parsing-Fehler bei Daten von {url}: {e}")

    return None
