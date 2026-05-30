import logging
import os
import sqlite3
from models.base import MeterReading
from core.app_config import settings

DB_FILE = settings.db_file
logger = logging.getLogger("MeterReader.Database")


def init_db() -> None:
    """Initialisiert die Datenbank im klassischen DELETE-Modus (kein WAL)."""
    try:
        os.makedirs(os.path.dirname(DB_FILE), exist_ok=True)

        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()

            # WAL deaktivieren – dauerhaft
            cursor.execute("PRAGMA journal_mode=DELETE;")
            cursor.execute("PRAGMA synchronous=NORMAL;")
            cursor.execute("PRAGMA busy_timeout=5000;")

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS meter_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp INTEGER NOT NULL,
                    meter_id INTEGER NOT NULL,
                    total REAL NOT NULL,
                    current REAL NOT NULL,
                    last REAL NOT NULL,
                    UNIQUE(meter_id, timestamp)
                )
            """)

            cursor.execute("""
                CREATE VIEW IF NOT EXISTS dashboard_verbrauch AS
                SELECT
                    timestamp,
                    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
                    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
                    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
                    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
                FROM meter_logs
                GROUP BY timestamp
            """)

            logger.info("DB initialisiert (journal_mode=DELETE, kein WAL).")

    except sqlite3.Error as e:
        logger.error(f"Fehler bei DB-Initialisierung: {e}")


def execute_upsert(cursor, meter_id: int, reading: MeterReading, utc_timestamp: int) -> None:
    initial_last = (
        reading.last_total
        if reading.last_total is not None
        else (reading.total - reading.current)
    )

    cursor.execute("""
        INSERT INTO meter_logs (timestamp, meter_id, total, current, last)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(meter_id, timestamp) DO UPDATE SET
            total = excluded.total,
            current = current + excluded.current
    """, (utc_timestamp, meter_id, reading.total, reading.current, initial_last))


def upsert_reading_to_db(meter_id: int, reading: MeterReading, utc_timestamp: int) -> bool:
    try:
        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()
            cursor.execute("PRAGMA busy_timeout=5000;")
            cursor.execute("PRAGMA synchronous=NORMAL;")

            execute_upsert(cursor, meter_id, reading, utc_timestamp)
            conn.commit()
            return True

    except sqlite3.Error as e:
        logger.error(f"Fehler beim UPSERT (ID: {meter_id}): {e}")
        return False
