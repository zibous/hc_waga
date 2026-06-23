#!/bin/bash
# merge_db.sh – Merged Backup-DB (mit WW-Daten) + aktuelle DB (mit Wasser/Gas 22.+23.06.)
# Voraussetzung: Container ist gestoppt (docker stop hc_waga)
set -e

DATA_DIR="$(cd "$(dirname "$0")/../data" && pwd)"
BACKUP_DB="$DATA_DIR/meter_history.db.bak"
CURRENT_DB="$DATA_DIR/meter_history.db"
MERGED_DB="$DATA_DIR/meter_history.db.merged"
CUTOFF_TS=$(date -d '2026-06-21 19:00' +%s 2>/dev/null || date -j -f '%Y-%m-%d %H:%M' '2026-06-21 19:00' +%s)

echo "═══════════════════════════════════════════════════"
echo "  DB-Merge: Backup + fehlende Wasser/Gas-Daten"
echo "═══════════════════════════════════════════════════"
echo ""

# 1. Prüfen ob Dateien existieren
echo "1️⃣  Prüfe Dateien..."
[ -f "$BACKUP_DB" ] || { echo "❌ $BACKUP_DB nicht gefunden!"; exit 1; }
[ -f "$CURRENT_DB" ] || { echo "❌ $CURRENT_DB nicht gefunden!"; exit 1; }
echo "   ✅ Backup: $(du -h "$BACKUP_DB" | cut -f1)"
echo "   ✅ Aktuell: $(du -h "$CURRENT_DB" | cut -f1)"
echo ""

# 2. Backup als Basis kopieren
echo "2️⃣  Backup-DB als Basis kopieren..."
cp "$BACKUP_DB" "$MERGED_DB"
echo "   ✅ $MERGED_DB erstellt"
echo ""

# 3. Fehlende Wasser+Gas Daten (ab 21.06. 19:00) aus aktueller DB exportieren
echo "3️⃣  Fehlende Wasser/Gas-Daten exportieren (ab 21.06. 19:00)..."
EXPORT_FILE="/tmp/missing_wasser_gas.csv"
sqlite3 "$CURRENT_DB" <<EOF > "$EXPORT_FILE"
.mode csv
.headers off
SELECT timestamp, meter_id, total, current, last
FROM meter_logs
WHERE meter_id IN (1, 2)
  AND timestamp > $CUTOFF_TS;
EOF
LINES=$(wc -l < "$EXPORT_FILE")
echo "   ✅ $LINES Zeilen exportiert"
echo ""

# 4. In gemergte DB importieren (INSERT OR IGNORE bei Duplikaten)
echo "4️⃣  Daten in gemergte DB importieren..."
sqlite3 "$MERGED_DB" <<EOF
.mode csv
CREATE TEMP TABLE import_tmp (timestamp INTEGER, meter_id INTEGER, total REAL, current REAL, last REAL);
.import $EXPORT_FILE import_tmp
INSERT OR IGNORE INTO meter_logs (timestamp, meter_id, total, current, last)
SELECT timestamp, meter_id, total, current, last FROM import_tmp;
DROP TABLE import_tmp;
EOF
echo "   ✅ Import abgeschlossen"
echo ""

# 5. Ergebnis prüfen
echo "5️⃣  Ergebnis prüfen..."
echo ""
echo "   Zeilen pro Meter:"
sqlite3 "$MERGED_DB" "SELECT meter_id, COUNT(*), MIN(datetime(timestamp,'unixepoch','localtime')), MAX(datetime(timestamp,'unixepoch','localtime')) FROM meter_logs GROUP BY meter_id;"
echo ""
echo "   Letzte Tage:"
sqlite3 "$MERGED_DB" "SELECT date(timestamp,'unixepoch','localtime') as tag, COUNT(*) FROM meter_logs WHERE timestamp >= strftime('%s','2026-06-20') GROUP BY tag;"
echo ""

# 6. Gemergte DB als Produktions-DB setzen
echo "6️⃣  Gemergte DB als Produktions-DB setzen..."
mv "$CURRENT_DB" "$DATA_DIR/meter_history.db.pre_merge"
mv "$MERGED_DB" "$CURRENT_DB"
echo "   ✅ Fertig!"
echo ""
echo "═══════════════════════════════════════════════════"
echo "  Jetzt Container starten: docker start hc_waga"
echo "═══════════════════════════════════════════════════"
