import logging
import time
import sqlite3
from datetime import datetime, timezone

from core.app_conf import settings
from services.reader_service import run_cycle
from services.storage import load_persisted_state
from services.database import init_db, execute_upsert, DB_FILE

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("MeterReader")

# --------------------------------------------------
# Health-Check Variable (muss auf Modulebene stehen!)
# --------------------------------------------------
last_cycle_timestamp = None
meter_state = {}  # Wird nach erstem Zyklus befüllt


def main(stop_event=None):
    global last_cycle_timestamp, meter_state

    logger.info("Starte ESP32 Meter Reader Service...")

    init_db()
    state = load_persisted_state(settings.meters_config)
    meter_state = state

    # Falls kein stop_event übergeben wurde (z. B. direkter Start)
    if stop_event is None:
        class Dummy:
            def is_set(self): return False
        stop_event = Dummy()

    while not stop_event.is_set():

        # Health-Check aktualisieren
        last_cycle_timestamp = datetime.now(timezone.utc).isoformat()

        try:
            run_cycle(state, settings.meters_config)
        except Exception as e:
            logger.error(f"Fehler im Abrufezyklus: {e}", exc_info=True)

        now_utc = datetime.now(timezone.utc)
        current_hour_utc = now_utc.replace(minute=0, second=0, microsecond=0)
        utc_timestamp = int(current_hour_utc.timestamp())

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

                conn.commit()
                logger.info("Zählerstände erfolgreich in DB gesichert.")
        except sqlite3.Error as e:
            logger.error(f"Fehler beim DB-Schreibzyklus: {e}")

        logger.info(f"Warte {settings.FETCH_INTERVAL_SECONDS} Sekunden...\n")

        # Sleep abbrechbar machen
        for _ in range(settings.FETCH_INTERVAL_SECONDS):
            if stop_event.is_set():
                break
            time.sleep(1)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        logger.info("Service manuell gestoppt.")
