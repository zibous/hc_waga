import logging
from typing import Optional, Type, TypeVar
import requests
from models.base import MeterReading

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=MeterReading)


def fetch_meter(
    url: str, model_class: Type[T], last_reading: Optional[T] = None
) -> Optional[T]:
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        json_data = response.json()

        if "value" not in json_data:
            logger.error(f"API {url} lieferte kein 'value'-Feld.")
            return None

        # Das Modell übernimmt das komplette Parsing des JSON-Bodys
        return model_class.from_json(
            data=json_data, url=url, last_reading=last_reading
        )

    except requests.exceptions.Timeout:
        logger.warning(f"Timeout bei {url}.")
    except requests.exceptions.RequestException as e:
        logger.error(f"Netzwerkfehler bei {url}: {e}")
    except (ValueError, IndexError, KeyError) as e:
        logger.error(f"Parsing-Fehler bei Daten von {url}: {e}")

    return None
