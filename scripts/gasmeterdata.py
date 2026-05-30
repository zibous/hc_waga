import logging
import os
import sqlite3
from influxdb import InfluxDBClient
import pandas as pd
from dotenv import load_dotenv

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("InfluxAllToSQLite")

load_dotenv()

# Variablen aus der .env
INFLUX_HOST = os.getenv("INFLUX_HOST", "127.0.0.1")
INFLUX_PORT = int(os.getenv("INFLUX_PORT", 8086))
INFLUX_USER = os.getenv("INFLUX_USER", "homeassistant")
INFLUX_PASS = os.getenv("INFLUX_PASS", "")
INFLUX_DB = os.getenv("INFLUX_DB", "homeassistant")

DB_FILE = "./data/meter_history.db"
BACKUP_DIR = "./data/backups"

def fetch_and_process(client: InfluxDBClient, query: str, meter_id: int, name: str) -> pd.DataFrame:
    """Holt die bereinigten Daten aus InfluxDB und berechnet die Verbräuche."""
    logger.info(f"📥 Frage historische Daten für [{name}] ab...")
    result = client.query(query)
    points = list(result.get_points())

    if not points:
        logger.warning(f"⚠️ Keine Daten für [{name}] in InfluxDB gefunden.")
        return pd.DataFrame()

    df = pd.DataFrame(points)

    # Da wir fill(none) nutzen, sind keine leeren Werte mehr da, wir sichern uns aber ab
    df.dropna(subset=["max"], inplace=True)

    # Sortierung nach Zeit sicherstellen
    df['time'] = pd.to_datetime(df['time'])
    df.sort_values('time', inplace=True)

    # Zeitstempel in Server-Lokalzeit (Ganzzahl / Unix-Sekunden) wandeln
    df['timestamp'] = df['time'].dt.tz_convert('Europe/Berlin').apply(lambda x: int(x.timestamp()))
    df["meter_id"] = meter_id

    # Wenn es sich um Warmwasser handelt, Liter in m³ umrechnen
    if name == "WARMWASSER":
        df["max"] = df["max"] * 0.001

    # 'max' ist der absolute Zählerstand aus der InfluxDB -> wird zu 'total'
    df.rename(columns={"max": "total"}, inplace=True)
    df["total"] = df["total"].round(3)

    # 🔧 MATHEMATISCHE DIFFERENZBERECHNUNG
    df["last"] = df["total"].shift(1)

    # Für die allererste Zeile gibt es keinen Vorgänger -> wir setzen 'last' gleich 'total'
    df["last"] = df["last"].fillna(df["total"])
    df["last"] = df["last"].round(3)

    # Verbrauch dieser Stunde berechnen (current = total - last)
    df["current"] = (df["total"] - df["last"]).round(3)

    # Schutz vor negativen Deltas
    df.loc[df["current"] < 0, "current"] = 0.0

    return df[["timestamp", "meter_id", "total", "current", "last"]]


def run_migration():
    client = InfluxDBClient(
        host=INFLUX_HOST, port=INFLUX_PORT, username=INFLUX_USER, password=INFLUX_PASS, database=INFLUX_DB
    )

    # 🔧 KORREKTUR: Alle Queries nutzen nun fill(none) am Ende!
    queries = {
        1: {
            "name": "WASSER",
            "query": 'SELECT max("value") FROM "m³" WHERE ("entity_id" = \'wasseruhr_anzeige\') GROUP BY time(1h) fill(none)'
        },
        2: {
            "name": "GAS",
            "query": 'SELECT max("value") FROM "m³" WHERE ("entity_id" = \'wug_gasverbrauch_heute\') GROUP BY time(1h) fill(none)'
        },
        3: {
            "name": "WARMWASSER",
            "query": 'SELECT max("value") FROM "l" WHERE ("entity_id" = \'heizung_warmwasser_liter\') GROUP BY time(1h) fill(none)'
        }
    }

    os.makedirs(BACKUP_DIR, exist_ok=True)
    all_data = []

    for m_id, cfg in queries.items():
        df_processed = fetch_and_process(client, cfg["query"], m_id, cfg["name"])
        if not df_processed.empty:
            csv_path = f"{BACKUP_DIR}/{cfg['name'].lower()}_backup.csv"
            df_processed.to_csv(csv_path, index=False, header=False)
            logger.info(f"💾 Backup-CSV erstellt: {csv_path} ({len(df_processed)} Zeilen)")
            all_data.append(df_processed)

    if not all_data:
        logger.error("❌ Keine Migrationsdaten generiert.")
        return

    final_df = pd.concat(all_data, ignore_index=True)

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
            logger.info(f"🚀 Schreibe {len(data_to_insert)} Datensätze via Bulk-Insert...")

            cursor.executemany("""
                INSERT OR IGNORE INTO meter_logs (timestamp, meter_id, total, current, last)
                VALUES (?, ?, ?, ?, ?)
            """, data_to_insert)

            conn.commit()
            logger.info("🎉 Migration erfolgreich abgeschlossen! Alle Daten sind sauber importiert.")

    except sqlite3.Error as e:
        logger.error(f"❌ SQLite-Fehler während der Migration: {e}")


if __name__ == "__main__":
    run_migration()
