import logging
import os
import sqlite3
from models.base import MeterReading

logger = logging.getLogger("MeterReader.Database")
DB_FILE = "data/meter_history.db"


def init_db() -> None:
    """Erstellt die optimierte Tabelle mit numerischen IDs und UTC-Timestamp."""
    try:
        os.makedirs(os.path.dirname(DB_FILE), exist_ok=True)
        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()
            # timestamp ist INTEGER (Unix-Epochenzeit in Sekunden, UTC)
            # meter_id ist INTEGER (1, 2, 3)
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS meter_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp INTEGER NOT NULL,
                    meter_id INTEGER NOT NULL,
                    total REAL NOT NULL,
                    current REAL NOT NULL,
                    last REAL NOT NULL,
                    UNIQUE(meter_id, timestamp)
                )
            """
            )
            conn.commit()
    except sqlite3.Error as e:
        logger.error(f"Fehler bei DB-Initialisierung: {e}")


def upsert_reading_to_db(
    meter_id: int, reading: MeterReading, utc_timestamp: int
) -> bool:
    """Schreibt den Wert per UPSERT.

    Verbrauch (current) wird addiert, total aktualisiert, last bleibt
    Stundenstartwert.
    """
    try:
        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()

            # Wenn die Stunde neu angelegt wird, ist 'last' der vorige Zählerstand (oder total - current)
            # Falls reading.last_total nicht da ist, berechnen wir es als Basis
            initial_last = (
                reading.last_total
                if reading.last_total is not None
                else (reading.total - reading.current)
            )

            cursor.execute(
                """
                INSERT INTO meter_logs (timestamp, meter_id, total, current, last)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(meter_id, timestamp) DO UPDATE SET
                    total = excluded.total,
                    current = current + excluded.current
            """,
                (utc_timestamp, meter_id, reading.total, reading.current, initial_last),
            )
            conn.commit()
            return True
    except sqlite3.Error as e:
        logger.error(f"Fehler beim UPSERT in SQLite-DB (ID: {meter_id}): {e}")
        return False
