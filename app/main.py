import sys
from pathlib import Path
import logging
import time
from datetime import datetime, timezone  # 🔧 Zeitzonen-Imports

from core.app_config import settings
from services.reader_service import run_cycle
from services.storage import load_persisted_state
from services.database import init_db, upsert_reading_to_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("MeterReader")


def main():
    logger.info("Starte ESP32 Meter Reader Service...")

    init_db()

    state = load_persisted_state(settings.meters_config)

    while True:
        # Werte über deinen reader_service holen
        run_cycle(state, settings.meters_config)

        # 🔧 UTC-Stundentimestamp berechnen:
        # Aktuelle Zeit in UTC holen -> Minuten/Sekunden auf 0 setzen -> als Timestamp (int) ausgeben
        now_utc = datetime.now(timezone.utc)
        current_hour_utc = now_utc.replace(minute=0, second=0, microsecond=0)
        utc_timestamp = int(current_hour_utc.timestamp())

        for meter in settings.meters_config:
            name = meter["name"]
            meter_id = meter["id"]  # 🔧 Holt die numerische ID (1, 2, 3)
            reading = state.get(name)

            # Nur per UPSERT sichern, wenn Daten vorhanden sind
            if reading and reading.current >= 0:
                upsert_reading_to_db(meter_id, reading, utc_timestamp)

        logger.info(f"Warte {settings.fetch_interval_seconds} Sekunden...\n")
        time.sleep(settings.fetch_interval_seconds)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        logger.info("Service manuell gestoppt.")
