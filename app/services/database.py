import logging
import os
import sqlite3
from models.base import MeterReading
from core.app_config import settings


DB_FILE = settings.db_file

logger = logging.getLogger("MeterReader.Database")

def init_db() -> None:
    """Erstellt die optimierte Tabelle mit numerischen IDs, UTC-Timestamp und WAL-Modus."""
    try:
        os.makedirs(os.path.dirname(DB_FILE), exist_ok=True)
        # isolation_level=None erzwingt Autocommit, das ist für PRAGMA-Befehle stabiler
        with sqlite3.connect(DB_FILE, isolation_level=None) as conn:
            cursor = conn.cursor()

            # WAL-Modus einschalten (wird dauerhaft in der .db Datei hinterlegt)
            cursor.execute("PRAGMA journal_mode=WAL;")
            # Erhöht die Sicherheit gegen korrupte Tabellen bei Stromausfall
            cursor.execute("PRAGMA synchronous=NORMAL;")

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

            # 🔧 Virtuelle Pivot-Ansicht
            # SELECT zeit, wasser, gas, warmwasser FROM dashboard_verbrauch ORDER BY timestamp DESC;
            cursor.execute(
                """
                CREATE VIEW IF NOT EXISTS dashboard_verbrauch AS
                SELECT
                    timestamp,
                    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
                    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
                    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
                    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
                FROM meter_logs
                GROUP BY timestamp;
            """
            )

            logger.info("Datenbank und Dashboard-View erfolgreich initialisiert (WAL-Modus aktiv).")
    except sqlite3.Error as e:
        logger.error(f"Fehler bei DB-Initialisierung: {e}")


def execute_upsert(cursor, meter_id: int, reading: MeterReading, utc_timestamp: int) -> None:
    """Führt das UPSERT auf einem bestehenden, von außen übergebenen Cursor aus (Bulk-Modus).

    Verbrauch (current) wird addiert, total aktualisiert, last bleibt Stundenstartwert.
    """
    # Wenn die Stunde neu angelegt wird, ist 'last' der vorige Zählerstand (oder total - current)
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


def upsert_reading_to_db(
    meter_id: int, reading: MeterReading, utc_timestamp: int
) -> bool:
    """Schreibt einen einzelnen Wert per eigenständiger Verbindung (Kompatibilitäts-Modus).

    Öffnet eine eigene Verbindung, nutzt aber intern dieselbe stabile SQL-Logik.
    """
    try:
        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()

            # Timeout erhöhen (falls ein Leseprozess kurz blockiert) und WAL-Sicherheit aktivieren
            cursor.execute("PRAGMA busy_timeout = 5000;")
            cursor.execute("PRAGMA synchronous = NORMAL;")

            # Nutzt die zentrale SQL-Logik
            execute_upsert(cursor, meter_id, reading, utc_timestamp)

            conn.commit()
            return True
    except sqlite3.Error as e:
        logger.error(f"Fehler beim UPSERT in SQLite-DB (ID: {meter_id}): {e}")
        return False
