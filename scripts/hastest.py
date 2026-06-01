import os
import pymysql
from dotenv import load_dotenv

load_dotenv()

# Verbindungsaufbau zu Ihrer MariaDB
conn = pymysql.connect(
    host=os.getenv("MYSQL_HOST", "127.0.0.1"),
    port=int(os.getenv("MYSQL_PORT", 3306)),
    user=os.getenv("MYSQL_USER", "homeassistant"),
    password=os.getenv("MYSQL_PASS", ""),
    database=os.getenv("MYSQL_DB", "homeassistant"),
    cursorclass=pymysql.cursors.DictCursor
)

try:

    # entities = {
    #     1: {"name": "WASSER", "entity_id": "sensor.wasseruhr_anzeige"},
    #     2: {"name": "GAS", "entity_id": "sensor.wug_gaszahler_anzeige"},
    #     3: {"name": "WARMWASSER", "entity_id": "sensor.heizung_warmwasser_anzeige"}
    # }

    with conn.cursor() as cursor:
        print("==============================================================")
        print("🔍 SCHRITT 1: Suchen der genauen IDs in 'statistics_meta'")
        print("==============================================================")

        # Wir suchen nach allen IDs, die irgendetwas mit Wasser oder Gas im Namen haben
        search_query = """
            SELECT id, statistic_id, source, unit_of_measurement
            FROM statistics_meta
            WHERE statistic_id LIKE '%wasseruhr_anzeige%'
               OR statistic_id LIKE '%wug_gasverbrauch_gesamt%'
               OR statistic_id LIKE '%heizung_warmwasser_anzeige%'
            LIMIT 15;
        """
        cursor.execute(search_query)
        meta_entries = cursor.fetchall()

        if not meta_entries:
            print("❌ Keine passenden IDs mit 'wasser' oder 'gas' in statistics_meta gefunden!")
        else:
            for meta in meta_entries:
                print(f"Gefundene Meta-ID: {meta['id']} | Name in HA: {meta['statistic_id']} | Einheit: {meta['unit_of_measurement']}")

        print("\n==============================================================")
        print("📊 SCHRITT 2: Hole die ersten 10 Einträge aus 'statistics'")
        print("==============================================================")

        # Wenn wir IDs gefunden haben, prüfen wir die ersten 10 Einträge der Rohdaten
        if meta_entries:
            target_id = meta_entries[0]['id']
            target_name = meta_entries[0]['statistic_id']
            print(f"Prüfe Rohdaten-Spalten für ID {target_id} ({target_name}):\n")

            # Erst die Spaltenstruktur von statistics ausgeben, um Überraschungen zu vermeiden
            cursor.execute("DESCRIBE statistics;")
            columns = [row['Field'] for row in cursor.fetchall()]
            print(f"Verfügbare Spalten in 'statistics': {columns}\n")

            # Jetzt die ersten 10 Zeilen abfragen
            data_query = f"""
                SELECT start_ts, state, sum
                FROM statistics
                WHERE metadata_id = {target_id}
                ORDER BY start_ts DESC
                LIMIT 10;
            """
            try:
                cursor.execute(data_query)
                rows = cursor.fetchall()
                if not rows:
                    print(f"❌ ID {target_id} ist in 'statistics_meta' registriert, hat aber KEINE Einträge in 'statistics'!")
                else:
                    for i, row in enumerate(rows, 1):
                        print(f"Zeile {i:02d} | Zeit: {row.get('start_ts')} | state: {row.get('state')} | sum: {row.get('sum')}")
            except Exception as e:
                print(f"❌ Fehler bei der Rohdatenabfrage: {e}")
                print("Versuche Fallback-Abfrage ohne 'sum'...")
                cursor.execute(f"SELECT * FROM statistics WHERE metadata_id = {target_id} LIMIT 3;")
                for row in cursor.fetchall():
                    print(row)

finally:
    conn.close()
    print("==============================================================")
