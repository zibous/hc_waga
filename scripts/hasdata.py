import logging
import os
import sqlite3
import pandas as pd
import pymysql
from dotenv import load_dotenv

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("MySQLToSQLite")

load_dotenv()

# Variablen aus der .env
MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", 3306))
MYSQL_USER = os.getenv("MYSQL_USER", "homeassistant")
MYSQL_PASS = os.getenv("MYSQL_PASS", "")
MYSQL_DB = os.getenv("MYSQL_DB", "homeassistant")

# Bleibt starr auf Ihrem Wunschpfad fixiert
DB_FILE = "./data/meter_history.db"


def fetch_and_process_mysql(conn, entity_id: str, meter_id: int, name: str) -> pd.DataFrame:
    """
    Holt historische Daten direkt aus Home Assistant statistics/statistics_meta.
    """

    logger.info(f"📥 Lade Statistikdaten für [{name}] ({entity_id})...")

    try:
        with conn.cursor() as cursor:

            # metadata_id zur Entity suchen
            cursor.execute("""
                SELECT id
                FROM statistics_meta
                WHERE statistic_id = %s
                LIMIT 1
            """, (entity_id,))

            meta = cursor.fetchone()

            if not meta:
                logger.warning(
                    f"⚠️ Keine statistics_meta-ID für [{name}] ({entity_id}) gefunden."
                )
                return pd.DataFrame()

            metadata_id = meta["id"]

            logger.info(
                f"✅ statistics_meta-ID für [{name}] gefunden: {metadata_id}"
            )

            # Historische Statistikdaten laden
            cursor.execute("""
                SELECT
                    CAST(start_ts AS UNSIGNED) AS timestamp,
                    CAST(state AS DECIMAL(12,3)) AS total
                FROM statistics
                WHERE metadata_id = %s
                ORDER BY start_ts ASC
            """, (metadata_id,))

            rows = cursor.fetchall()

        if not rows:
            logger.warning(
                f"⚠️ Keine Statistikdaten für [{name}] gefunden."
            )
            return pd.DataFrame()

        logger.info(
            f"📊 {len(rows)} Datensätze für [{name}] geladen."
        )

        df = pd.DataFrame(rows)

        df["timestamp"] = pd.to_numeric(
            df["timestamp"],
            errors="coerce"
        )

        df["total"] = pd.to_numeric(
            df["total"],
            errors="coerce"
        )

        df.dropna(
            subset=["timestamp", "total"],
            inplace=True
        )

        if df.empty:
            logger.warning(
                f"⚠️ Nach Bereinigung keine gültigen Daten für [{name}] vorhanden."
            )
            return pd.DataFrame()

        df["meter_id"] = int(meter_id)

        df["total"] = df["total"].round(3)

        # Vorheriger Zählerstand
        df["last"] = df["total"].shift(1)
        df["last"] = df["last"].fillna(df["total"])
        df["last"] = df["last"].round(3)

        # Verbrauch berechnen
        df["current"] = (
            df["total"] - df["last"]
        ).round(3)

        # Zählerreset abfangen
        df.loc[
            df["current"] < 0,
            "current"
        ] = 0.0

        return df[
            ["timestamp", "meter_id", "total", "current", "last"]
        ]

    except Exception as e:
        logger.error(
            f"❌ Fehler beim Verarbeiten von [{name}]: {e}"
        )
        return pd.DataFrame()


def run_migration():
    try:
        mysql_conn = pymysql.connect(
            host=MYSQL_HOST,
            port=MYSQL_PORT,
            user=MYSQL_USER,
            password=MYSQL_PASS,
            database=MYSQL_DB,
            cursorclass=pymysql.cursors.DictCursor
        )
        logger.info(f"🔌 Erfolgreich mit Home Assistant MySQL verbunden ({MYSQL_HOST}:{MYSQL_PORT}).")
    except Exception as e:
        logger.error(f"❌ Verbindung zu MySQL fehlgeschlagen: {e}")
        return

    # 🔧 HIER DIE REALE MAPPING-SCHALTZENTRALE:
    entities = {
        1: {"name": "WASSER", "entity_id": "sensor.wasseruhr_anzeige"},
        2: {"name": "GAS", "entity_id": "sensor.wug_gasverbrauch_gesamt"},
        3: {"name": "WARMWASSER", "entity_id": "sensor.heizung_warmwasser_anzeige"}
    }

    all_data = []
    for m_id, cfg in entities.items():
        df_processed = fetch_and_process_mysql(mysql_conn, cfg["entity_id"], m_id, cfg["name"])
        if not df_processed.empty:
            all_data.append(df_processed)

    mysql_conn.close()

    if not all_data:
        logger.error("❌ Keine Migrationsdaten generiert. Bitte prüfen Sie, ob Daten in 'states' liegen.")
        return

    # Alle DataFrames zusammenfügen
    final_df = pd.concat(all_data, ignore_index=True)

    # Datentypen für SQLite erzwingen
    final_df["timestamp"] = final_df["timestamp"].astype(int)
    final_df["meter_id"] = final_df["meter_id"].astype(int)
    final_df["total"] = final_df["total"].astype(float)
    final_df["current"] = final_df["current"].astype(float)
    final_df["last"] = final_df["last"].astype(float)

    logger.info(f"🔌 Verbinde mit SQLite-Datenbank '{DB_FILE}'...")
    os.makedirs(os.path.dirname(DB_FILE), exist_ok=True)

    try:
        with sqlite3.connect(DB_FILE) as conn:
            cursor = conn.cursor()
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.execute("PRAGMA busy_timeout = 5000;")
            cursor.execute("PRAGMA synchronous = NORMAL;")

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS meter_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp INTEGER NOT NULL,
                    meter_id INTEGER NOT NULL,
                    total REAL NOT NULL,
                    current REAL NOT NULL,
                    last REAL NOT NULL,
                    UNIQUE(meter_id, timestamp)
                );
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
                GROUP BY timestamp;
            """)

            data_to_insert = list(final_df.itertuples(index=False, name=None))
            logger.info(f"🚀 Schreibe {len(data_to_insert)} bereinigte Datensätze via Bulk-Insert in SQLite...")

            cursor.executemany("""
                INSERT OR IGNORE INTO meter_logs (timestamp, meter_id, total, current, last)
                VALUES (?, ?, ?, ?, ?)
            """, data_to_insert)

            conn.commit()
            logger.info("🎉 Daten erfolgreich aus Home Assistant Zustands-Historie importiert!")

    except sqlite3.Error as e:
        logger.error(f"❌ SQLite-Fehler während der Migration: {e}")


if __name__ == "__main__":
    run_migration()
