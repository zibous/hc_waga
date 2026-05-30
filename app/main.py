import logging
import time
import sqlite3
from datetime import datetime, timezone

from core.app_config import settings
from services.reader_service import run_cycle
from services.storage import load_persisted_state
from services.database import init_db, execute_upsert, DB_FILE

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
        run_cycle(state, settings.meters_config)

        # UTC-Stundentimestamp berechnen
        now_utc = datetime.now(timezone.utc)
        current_hour_utc = now_utc.replace(minute=0, second=0, microsecond=0)
        utc_timestamp = int(current_hour_utc.timestamp())

        # Die Datenbank wird exakt EINMAL pro Durchlauf für alle Zähler geöffnet
        try:
            with sqlite3.connect(DB_FILE) as conn:
                cursor = conn.cursor()
                cursor.execute("PRAGMA busy_timeout = 5000;")
                cursor.execute("PRAGMA synchronous = NORMAL;")

                for meter in settings.meters_config:
                    name = meter["name"]
                    meter_id = meter["id"]
                    reading = state.get(name)

                    if reading and reading.current >= 0:
                        execute_upsert(cursor, meter_id, reading, utc_timestamp)

                conn.commit()  # Schreibt alle Zähler auf einmal sicher in den Speicher
                logger.info("Zählerstände erfolgreich in DB gesichert.")
        except sqlite3.Error as e:
            logger.error(f"Fehler beim DB-Schreibzyklus: {e}")

        logger.info(f"Warte {settings.fetch_interval_seconds} Sekunden...\n")
        time.sleep(settings.fetch_interval_seconds)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        logger.info("Service manuell gestoppt.")
