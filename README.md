# 💧 hc_waga – Medien-Zähler Dashboard (Wasser, Gas, Warmwasser)

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/zibous/hc_waga/releases)
[![License](https://img.shields.io/badge/license-Open%20Source-green.svg)](https://github.com/zibous/hc_waga)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=fff)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-009485.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Pydantic](https://img.shields.io/badge/Pydantic-E92063?logo=Pydantic&logoColor=white)](https://docs.pydantic.dev)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=fff)](https://hub.docker.com)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-18BCF2?logo=homeassistant&logoColor=fff)](https://www.home-assistant.io)
[![ESPHome](https://img.shields.io/badge/ESPHome-000?logo=esphome&logoColor=fff)](https://esphome.io)
[![SQLite](https://img.shields.io/badge/SQLite-%2307405e.svg?logo=sqlite&logoColor=white)](https://sqlite.org)
[![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?logo=chartdotjs&logoColor=fff)](https://www.chartjs.org)
[![Jinja2](https://img.shields.io/badge/Jinja2-B41717?logo=jinja&logoColor=fff)](https://jinja.palletsprojects.com)
[![YAML](https://img.shields.io/badge/YAML-CB171E?logo=yaml&logoColor=fff)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000)](#)
[![CSS](https://img.shields.io/badge/CSS-639?logo=css&logoColor=fff)](#)
[![Bash](https://img.shields.io/badge/Bash-4EAA25?logo=gnubash&logoColor=fff)](#)
[![Support author](https://img.shields.io/badge/buy%20me%20a%20coffee-orange.svg)](https://www.buymeacoff.ee/zibous)

Erfasst Zählerstände von Wasser, Gas und Warmwasser über ESP32-Sensoren (ESPHome) und
stellt diese über ein Web-Dashboard mit historischen Verbrauchsanalysen und Kostenberechnung bereit.

![Screenshot der Anwendung](./docs/waga.png)

## Features

- 📡 **ESP32 Sensor-Polling** – HTTP-Abfrage alle 60s (Wasser, Gas, Warmwasser)
- 💾 **SQLite-Langzeitarchiv** – Stündliche Zählerstände mit Verbrauchsberechnung
- 💰 **Kostenberechnung** – Jahresbasierte Tarife aus `costs.yaml` (Gas: kWh-Umrechnung)
- 📊 **Web Dashboard** – Chart.js mit DateSelector und KPI-Cards
- 🔔 **Webhook Publisher** – Heartbeat, Tages- und Monatszusammenfassung an HA
- ⚠️ **Sensor-Monitoring** – Alarm bei 3 aufeinanderfolgenden Fehlern pro Sensor
- 📉 **Monatsabschluss** – Zählerstands-API für Abrechnungszwecke
- 🧮 **KPI-Endpoint** – für zentrales Übersichts-Dashboard
- 🐳 **Docker-ready** – Graceful Shutdown mit Reader-Thread-Absicherung
- 🔄 **InfluxDB-Backfill** – Migration historischer Daten bei Ausfällen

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

## Application Workflow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                          main.py (Lifespan)                                  │
│  1. Reader-Thread starten  2. Webhook-Publisher starten  3. HA notify        │
└─────────┬────────────────────────────────────────┬───────────────────────────┘
          │                                        │
          ▼                                        ▼
┌──────────────────────────┐          ┌──────────────────────────────────────┐
│  Worker-Thread (Reader)  │          │  FastAPI Server (Port 5027)          │
│  reader_main.py          │          ├──────────────────────────────────────┤
│                          │          │  /api/v1/consumption/range           │
│  Endlos-Schleife:        │          │  /api/kpidata                        │
│  ┌─────────────────────┐ │          │  /api/kpicard (HTML-Fragment)        │
│  │ 1. run_cycle()      │ │          │  /api/meter-closing?months=N         │
│  │   → HTTP GET ESP32  │ │          │  /health/reader                      │
│  │   → meter_state.json│ │          │  / (Dashboard-UI)                    │
│  │ 2. DB-Upsert        │ │          └───────────────────┬──────────────────┘
│  │   → meter_history.db│ │                              │
│  │ 3. Sleep 60s        │ │                              │
│  └─────────────────────┘ │                              ▼
└────────────┬─────────────┘               ┌──────────────────────────────┐
             │                             │  ConsumptionService          │
             ▼                             │  • Zeitraum-Aggregation      │
┌──────────────────────────┐               │  • KPI-Berechnung            │
│  ESP32 Sensoren (3×)     │               │  • Kostenberechnung          │
│  ┌─────────────────────┐ │               │  • Verbrauchs-Statistiken    │
│  │ Wasser  (Impuls)    │ │               └──────────────────────────────┘
│  │ Gas     (optisch)   │ │                              │
│  │ Warmwasser (Impuls) │ │                              ▼
│  └─────────────────────┘ │               ┌──────────────────────────────┐
└──────────────────────────┘               │  Frontend (Chart.js SPA)     │
             │                             │  • Zeitreihen-Chart          │
             │  Fehler ≥ 3×                │  • KPI-Cards                 │
             ▼                             │  • DateSelector              │
┌──────────────────────────┐               └──────────────────────────────┘
│  Webhook → HA            │
│  • sensor_offline/online │
│  • heartbeat (5min)      │     ┌──────────────────────────────┐
│  • daily_summary (0:00)  │     │  SQLite DB                   │
│  • monthly_summary (1.)  │     │  meter_logs (stündlich)      │
│  • app_start / app_stop  │     │  dashboard_verbrauch (View)  │
│  • error (Thread-Crash)  │     └──────────────────────────────┘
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
│   ├── api/
│   │   ├── consumption.py         # /api/v1/consumption/range (Zeitraum-Daten)
│   │   ├── kpi.py                 # /api/kpidata (KPI für Übersichts-Dashboard)
│   │   ├── kpi_card.py            # /api/kpicard (HTML-Fragment)
│   │   └── meter_closing.py       # /api/meter-closing (Monatsabschluss)
│   ├── core/
│   │   ├── app_conf.py            # Pydantic Settings (alle Env-Vars)
│   │   ├── costs.py               # Kosten-Konfiguration (YAML-basiert)
│   │   └── webhook.py             # HA Webhook Client + Publisher
│   ├── frontend/                  # Static Files Fallback (Docker)
│   ├── models/
│   │   └── base.py                # MeterReading Dataclass
│   ├── schemas/
│   │   ├── dashboard.py           # RangeFilterResponseSchema
│   │   └── webhook_data.py        # HeartbeatKPI, DailySummary, MonthlySummary
│   ├── services/
│   │   ├── analysis.py            # ConsumptionService (Aggregation + KPIs)
│   │   ├── database.py            # SQLite init + Upsert
│   │   ├── kpi_service.py         # KPI-Berechnung
│   │   ├── meter_service.py       # HTTP Sensor-Abfrage (fetch_meter)
│   │   ├── reader_service.py      # run_cycle() + Sensor-Monitoring
│   │   ├── storage.py             # JSON-State Persistence
│   │   └── webhook_builder.py     # Heartbeat/Daily/Monthly Payload Builder
│   ├── worker/
│   │   └── reader_main.py         # Hintergrund-Thread (Endlos-Schleife)
│   └── main.py                    # FastAPI App + Lifespan + Reader-Start
├── frontend/
│   ├── static/
│   │   ├── css/                   # Styles
│   │   └── js/v2/                 # Chart, DateSelector, Tiles, Main
│   └── templates/
│       └── index.html             # Dashboard Template (Jinja2)
├── data/
│   ├── costs.yaml                 # Tarife (Gas, Wasser, Energie)
│   ├── meter_history.db           # Produktions-Datenbank
│   └── meter_state.json           # Letzter Zustand (Live)
├── scripts/
│   ├── _gasmeterdata.py           # InfluxDB → SQLite Migration
│   ├── merge_db.sh                # DB-Merge Skript
│   └── validate_sqlite.py         # DB-Integritätsprüfung
├── docs/
│   └── hc_waga-webhook.yaml       # Webhook-Dokumentation
├── docker-compose.yml
├── Dockerfile
├── Makefile
├── pyproject.toml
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

## Kostenberechnung

Tarife werden in `data/costs.yaml` jahresbasiert gepflegt:

- **Gas**: Preis pro kWh × Brennwert (10,19 kWh/m³) → €/m³
- **Wasser**: Preis pro m³ (inkl. Abwasser)
- **Energie**: Preis pro kWh Strom

Gas-Abrechnungszeitraum: 01.09. bis 31.08. (nicht Kalenderjahr!)

## Webhook-Events an Home Assistant

| Event | Auslöser | Daten |
|-------|----------|-------|
| `app_start` | Container-Start | – |
| `app_stop` | Container-Stop | – |
| `heartbeat` | Alle 5 Minuten | Zählerstände + Online-Status |
| `daily_summary` | Tageswechsel (0:00) | Tagesverbrauch (m³) |
| `monthly_summary` | Monatswechsel (1.) | Monatszählerstände |
| `sensor_offline` | 3× Fehler in Folge | Sensor-Name, URL, Fehleranzahl |
| `sensor_online` | Recovery nach Offline | Sensor-Name, URL |
| `error` | Reader-Thread-Crash | Fehlermeldung, Severity: critical |

## Plausibilitätsprüfung

Jeder Sensor hat ein `MAX_DELTA`-Limit. Überschreitet ein einzelner Messwert diese Grenze (z.B. Sensor-Reset, Ausreißer), wird der Wert verworfen und geloggt.

## Requirements

- Python 3.10+ (getestet mit 3.12)
- ESP32/ATOM Lite mit ESPHome (HTTP-API aktiviert)
- Docker (optional, empfohlen)
- InfluxDB (nur für Backfill/Migration bei Ausfällen)

> [!IMPORTANT]
> **Lizenz & Kommerzielle Nutzung (Commercial Use)**
> Dieses Projekt ist für die **private, nicht-kommerzielle Nutzung** sowie für Fehlerkorrekturen (Pull Requests) völlig kostenlos. 
> 
> 🚫 **Eine kommerzielle Nutzung ist strikt untersagt.** 
> Wenn Sie diesen Code geschäftlich, in einem Unternehmen oder für ein monetarisiertes Projekt nutzen möchten, benötigen Sie eine separate Lizenz.
> 
> 📧 **Kontakt für kommerzielle Lizenzen:** peter.siebler@gmail.com
