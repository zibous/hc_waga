# hc_waga – Medien-Zähler Dashboard (Wasser, Gas, Warmwasser)

Erfasst Zählerstände von Wasser, Gas und Warmwasser über ESP32-Sensoren (ESPHome) und stellt diese über ein Web-Dashboard mit historischen Verbrauchsanalysen bereit.

## Systemübersicht

| Komponente | Details |
|---|---|
| Hardware | ESP32 / ATOM Lite (ESPHome) |
| Standort | Heizraum |
| Sensoren | Wasser (Impuls), Gas (optisch), Warmwasser (Impuls) |
| Protokoll | HTTP REST-API (Port 80) |
| Datenbank | SQLite 3 (`meter_history.db`) |
| Dashboard | FastAPI + Chart.js |
| Container | Docker, Port 5043 → 5027 intern |

## Architektur

```
ESP32 Sensoren (HTTP GET, alle 60s)
        │
        ▼
┌──────────────────────────┐
│ Worker-Thread (Reader)   │ → meter_state.json (Live)
│ run_cycle() + DB-Upsert  │ → meter_history.db (Stündlich)
└──────────────┬───────────┘
               │
               ▼
┌──────────────────────────┐
│ ConsumptionService       │ ← Zeitraum-Aggregation, KPIs, Kosten
│ load_all(start, end)     │
└──────────────┬───────────┘
               │
               ▼
┌──────────────────────────┐
│ FastAPI REST-API          │
│ /api/v1/consumption/range │
└──────────────┬───────────┘
               │ JSON
               ▼
┌──────────────────────────┐
│ Frontend (Chart.js)      │
│ DateSelector + KPI-Cards │
└──────────────────────────┘
```

## Sensor-Endpunkte (ESP32)

| Zähler | URL | Meter-ID |
|---|---|---|
| Wasser | `http://10.1.1.xxx/sensor/wasseruhr_anzeige` | 1 |
| Gas | `http://10.1.1.xxx/sensor/wug_gasz_hler_anzeige` | 2 |
| Warmwasser | `http://10.1.1.xxx/sensor/heizung_warmwasser_anzeige` | 3 |

## Datenbank

### Tabelle `meter_logs`

```sql
CREATE TABLE meter_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp INTEGER NOT NULL,      -- Unix-Timestamp (auf volle Stunde gerundet)
    meter_id INTEGER NOT NULL,       -- 1=Wasser, 2=Gas, 3=Warmwasser
    total REAL NOT NULL,             -- Absoluter Zählerstand (m³)
    current REAL NOT NULL,           -- Verbrauch dieser Stunde (m³)
    last REAL NOT NULL,              -- Vorheriger Zählerstand (m³)
    UNIQUE(meter_id, timestamp)
);
```

### View `dashboard_verbrauch`

```sql
CREATE VIEW dashboard_verbrauch AS
SELECT
    timestamp,
    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
FROM meter_logs
GROUP BY timestamp;
```

## API

| Endpoint | Beschreibung |
|---|---|
| `GET /api/v1/consumption/range?start=YYYY-MM-DD&end=YYYY-MM-DD` | Verbrauchsdaten für Zeitraum |
| `GET /api/kpicard` | KPI-Card HTML-Fragment |
| `GET /api/meter-closing?months=N` | Monatsabschluss-Zählerstände |
| `GET /health/reader` | Health-Check (Worker-Status) |
| `GET /` | Dashboard-UI |

### API-Response Struktur

```json
{
  "ts": "2026-06-23T17:03:33",
  "version": "20260531v1",
  "live": { "watermeter": 173.528, "warmwasser": 128.822, "gasmeter": 32423.73 },
  "verlauf": [
    { "zeitraum": "17:00", "wasser": 0.014, "warmwasser": 0.0, "kaltwasser": 0.014, "gas": 0.0 }
  ],
  "kpi": { "verbrauch_total_wasser": 0.014, "kosten": { ... }, "stats": { ... } }
}
```

## Makefile-Targets

| Target | Beschreibung |
|---|---|
| `make run` | Startet lokal mit uvicorn |
| `make dev` | Startet mit Auto-Reload |
| `make up` | Docker Container starten |
| `make down` | Docker Container stoppen |
| `make restart` | Docker Container restarten |
| `make logs` | Docker Logs anzeigen |
| `make backup` | Backup der Produktions-DB |
| `make db-refresh` | InfluxDB-Export → Produktions-DB → Container-Restart |
| `make jsbuild` | JS + CSS Bundle bauen |
| `make clean` | Cache-Dateien aufräumen |

### `make db-refresh` – Datenbank-Aktualisierung

Holt historische Daten aus InfluxDB und setzt sie als neue Produktions-DB ein:

1. Führt `scripts/_gasmeterdata.py` aus (InfluxDB → `scripts/data/meter_history.db`)
2. Prüft ob Daten vorhanden sind
3. Erstellt Backup der aktuellen Produktions-DB
4. Kopiert Scripts-DB als neue Produktions-DB
5. Restartet den Container

Nützlich wenn der Worker ausgefallen ist und Lücken in der DB entstanden sind.

## Projektstruktur

```
hc_waga/
├── app/
│   ├── api/              # FastAPI-Router (consumption, kpi, meter_closing)
│   ├── core/             # Config, Costs
│   ├── frontend/         # Static Files + Templates (Fallback)
│   ├── models/           # MeterReading Datenklasse
│   ├── schemas/          # Pydantic Response-Schemas
│   ├── services/         # analysis, database, reader_service, storage
│   ├── worker/           # reader_main.py (Hintergrund-Thread)
│   └── main.py           # FastAPI App + Lifespan
├── frontend/
│   ├── static/
│   │   ├── css/
│   │   └── js/v2/        # Chart, DateSelector, Tiles, Main
│   └── templates/
│       └── index.html
├── data/
│   └── meter_history.db  # Produktions-Datenbank
├── scripts/
│   ├── _gasmeterdata.py  # InfluxDB → SQLite Migration
│   └── data/             # Migrations-Output DB + Backups
├── docker-compose.yml
├── Dockerfile
├── Makefile
├── .env
└── requirements.txt
```

## Bekannte Probleme

- **Gas-Sensor WLAN instabil**: Der ESP32 am Gaszähler (10.1.1.246) hat sporadisch hohen Paketverlust. Der Worker überlebt Timeouts (seit Fix 2026-06-23), loggt Fehler und versucht es beim nächsten Zyklus erneut.
- **Worker-Thread-Absturz**: Vor dem Fix konnte eine unbehandelte Exception in `run_cycle()` den gesamten Worker-Thread killen. Die DB wurde dann nicht mehr beschrieben, obwohl die API weiterhin 200 OK lieferte. Fix: `run_cycle()` ist jetzt in try/except eingebettet.

## Hardware

- Warmwasserzähler: https://www.energie-zaehler.com/epages/61422236.sf/de_DE/?ObjectID=650212508
- Gas: Optischer Sensor am Balgengaszähler (ESPHome pulse_meter)
- Wasser: Impulszähler an der Wasseruhr (ESPHome pulse_counter)
