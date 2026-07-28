---
title: "💧 Wasser- und Gaszähler – Verbrauchserfassung mit ESP32"
date: 2026-07-02T16:00:00
description: "Digitalisierung von Wasser-, Gas- und Warmwasserzählern mit ESP32-Sensoren und einem FastAPI-Dashboard für Langzeit-Verbrauchsanalyse und Kostenberechnung."
type: "post"
draft: false
image: "posts/smarthome-wasser-gas-zaehler/waga.png"
author: "Peter Siebler"
snap_gallery: true
gallery: true
categories:
  - "Smarthome"
tags: ["docker", "python", "fastapi", "esphome", "homeassistant",  "dashboard"]
---

[![Github Project](https://img.shields.io/badge/Project-GitHub-yellow.svg)](https://github.com/zibous/hc_waga)
[![Support author](https://img.shields.io/badge/buy%20me%20a%20coffee-orange.svg)](https://www.buymeacoff.ee/zibous)
[![License](https://img.shields.io/badge/license-Open%20Source-green.svg)](https://opensource.org)
![Python](https://img.shields.io/badge/Python-3.12-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)


## Drei Zähler, ein Dashboard – der Medienverbrauch unter Kontrolle

Wasser, Gas und Warmwasser – drei Medien, die im Haushalt kontinuierlich verbraucht werden, aber selten in Echtzeit überwacht.
Die analogen Zähler im Heizraum drehen sich leise vor sich hin, und erst die Jahresabrechnung offenbart Überraschungen.
Mit **hc_waga** wird jeder Kubikmeter sichtbar: Drei ESP32-Sensoren erfassen die Zählerstände im Minutentakt, eine FastAPI-Anwendung aggregiert die Daten stündlich und berechnet die laufenden Kosten.

<!--more-->

## Das Konzept: Analoge Zähler digital auslesen

Die Herausforderung: Wasser- und Gaszähler haben keine digitale Schnittstelle.
Die Lösung sind **Impulszähler, optische -  und Funk Sensoren**, die über ESP32-Mikrocontroller (ESPHome) ausgelesen werden:

| Zähler <span style="display:inline-block;width:60px"> | Sensor-Typ <span style="display:inline-block;width:220px"> | ESP32-Plattform <span style="display:inline-block;width:60px"> | Erfassung |
|--------|-----------|-----------------|-----------|
| **Kaltwasser** | Impulsgeber an Wasseruhr | ATOM-ESP32 | wmbus_meter ESPhome Anwendung |
| **Gas** | Optischer Sensor am Balgengaszähler | ESP32  | Impulsaufnehmer IN-Z61 für ESPHome Anwendung |
| **Warmwasser** | Impulsgeber am WW-Zähler | ATOM-ESP32 | pulse_counter, ESPHome Anwendung  |

<br>
Alle drei Sensoren stellen ihren aktuellen Zählerstand über die **ESPHome HTTP-API** bereit (Port 80, JSON). Die hc_waga-Anwendung pollt diese Endpunkte alle 60 Sekunden.

### Verwendete Geräte
{{< devicelist "wasserundgas" "240" >}}

---

## 🏗️ Architektur & Datenfluss

Die Anwendung besteht aus zwei Hauptkomponenten: einem **Worker-Thread** für das Sensor-Polling und der **FastAPI-API** für Dashboard und Datenabfrage.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                          main.py (Lifespan)                                  │
│  1. Reader-Thread starten  2. Webhook-Publisher starten  3. HA notify        │
└─────────┬────────────────────────────────────────┬───────────────────────────┘
          │                                        │
          ▼                                        ▼
┌──────────────────────────┐          ┌──────────────────────────────────────┐
│  Worker-Thread (Reader)  │          │  FastAPI Server (Port 5027)          │
│                          │          ├──────────────────────────────────────┤
│  Endlos-Schleife:        │          │  /api/v1/consumption/range           │
│  ┌─────────────────────┐ │          │  /api/kpidata                        │
│  │ 1. run_cycle()      │ │          │  /api/kpicard (HTML-Fragment)        │
│  │   → HTTP GET ESP32  │ │          │  /api/meter-closing?months=N         │
│  │   → meter_state.json│ │          │  /health/reader                      │
│  │ 2. DB-Upsert        │ │          │  / (Dashboard-UI)                    │
│  │   → meter_history.db│ │          └───────────────────┬──────────────────┘
│  │ 3. Sleep 60s        │ │                              │
│  └─────────────────────┘ │                              ▼
└────────────┬─────────────┘               ┌──────────────────────────────┐
             │                             │  ConsumptionService          │
             ▼                             │  • Zeitraum-Aggregation      │
┌──────────────────────────┐               │  • KPI-Berechnung            │
│  ESP32 Sensoren (3×)     │               │  • Kostenberechnung          │
│  ┌─────────────────────┐ │               └──────────────────────────────┘
│  │ Wasser  (Impuls)    │ │                              │
│  │ Gas     (optisch)   │ │                              ▼
│  │ Warmwasser (Impuls) │ │               ┌──────────────────────────────┐
│  └─────────────────────┘ │               │  Frontend (Chart.js SPA)     │
└──────────────────────────┘               │  • Zeitreihen-Chart          │
             │                             │  • KPI-Cards                 │
             │  Fehler ≥ 3×                │  • DateSelector              │
             ▼                             └──────────────────────────────┘
┌──────────────────────────┐
│  Webhook → HA            │     ┌──────────────────────────────┐
│  • sensor_offline/online │     │  SQLite DB                   │
│  • heartbeat (5min)      │     │  meter_logs (stündlich)      │
│  • daily_summary (0:00)  │     │  dashboard_verbrauch (View)  │
│  • monthly_summary (1.)  │     └──────────────────────────────┘
└──────────────────────────┘
```

Die Trennung in Worker-Thread und API-Server sorgt dafür, dass das Dashboard immer reagiert – auch wenn ein Sensor gerade nicht erreichbar ist.

---

## 🔌 Hardware im Detail

### Kaltwasserzähler

Moderne Wasserzähler wie der **Diehl IZAR RC 868 I R4 PL** funken ihren Zählerstand regelmäßig per **wM-Bus** (Wireless Meter-Bus) auf 868 MHz.
Mit einem ESP32 und einem CC1101- oder SX1276-Funkmodul kann man diese Telegramme selbst empfangen – ganz ohne Eingriff am Zähler, ohne Kabel, ohne Impulsgeber.

### Gaszähler

Am Balgengaszähler (BK-G2,5) sitzt ein **optischer Sensor**, der die letzte Ziffer des Rollenzählwerks erfasst. ESPHome nutzt `pulse_meter` für die Erkennung. Die Umrechnung erfolgt über den Brennwert-Faktor: **10,19 kWh pro m³ Erdgas**.

### Warmwasserzähler

Ein dedizierter Warmwasserzähler mit **Impulsausgang**. Misst den Verbrauch am Warmwasserspeicher der Heizung.

---

## 📊 Der Reader-Zyklus

Alle 60 Sekunden durchläuft der Worker-Thread folgenden Ablauf:

1. **HTTP GET** an jeden der drei ESP32-Sensoren
2. **Plausibilitätsprüfung** – überschreitet der Verbrauch das `MAX_DELTA`-Limit (z.B. nach Sensor-Reset), wird der Wert verworfen
3. **State-Update** – `meter_state.json` wird aktualisiert (Live-Werte)
4. **DB-Upsert** – auf die volle Stunde gerundeter Zählerstand wird in SQLite geschrieben
5. **Fehler-Tracking** – nach 3 aufeinanderfolgenden Timeouts wird ein `sensor_offline`-Webhook gesendet

Das Runden auf die volle Stunde sorgt für ein gleichmäßiges Zeitraster in der Datenbank: Pro Stunde und Zähler genau ein Datenpunkt.

---

## 💰 Kostenberechnung – Was kostet der Kubikmeter?

Die Verbrauchskosten werden anhand jährlich gepflegter Tarife in `costs.yaml` berechnet:

```yaml
gas:
  kwh_per_m3: 10.19           # Brennwert Erdgas
  periods:
    - from: "2025-09-01"
      to: "2026-08-31"
      price_per_kwh: 0.1164   # → 1,19 €/m³

water:
  periods:
    - year: 2026
      price_per_m3: 2.65      # inkl. Abwasser
```

**Besonderheit Gas**: Der Abrechnungszeitraum läuft vom 1. September bis 31. August des Folgejahres – nicht nach Kalenderjahr. Die App berücksichtigt das automatisch bei der Kostenberechnung.

### Typische Monatswerte

| Medium<span style="display:inline-block;width:120px">| Verbrauch/Monat<span style="display:inline-block;width:60px"> | Kosten/Monat |
|--------|----------------|--------------|
| Kaltwasser | ~4 m³ | ~10,60 € |
| Gas (Heizperiode) | ~150 m³ | ~178 € |
| Gas (Sommer) | ~15 m³ | ~18 € |
| Warmwasser | ~3 m³ | ~8 € |

---

## 🖥️ Web Dashboard

Das Dashboard bietet eine **DateSelector-basierte Oberfläche** mit automatischer Aggregationsweiche:

- **Heute** → Stündliche Balken (Wasser + Gas + Warmwasser)
- **Woche/Monat** → Tägliche Aggregation
- **Jahr** → Monatliche Aggregation

### KPI-Cards

Am oberen Rand zeigt das Dashboard die wichtigsten Kennzahlen:

- Aktueller Zählerstand (m³) pro Medium
- Tagesverbrauch mit Kosten
- Monatsverbrauch mit Hochrechnung
- Sensor-Status (online/offline)

### Chart

Ein Chart.js Balkendiagramm mit drei Farben (Blau=Wasser, Orange=Gas, Cyan=Warmwasser) zeigt den Verbrauchsverlauf. Kaltwasser wird zusätzlich als Differenz berechnet: `Kaltwasser = Wasser - Warmwasser`.

---

## 🔔 Home Assistant Integration

### Webhooks

Die App sendet regelmäßig strukturierte Events an Home Assistant:

| Event <span style="display:inline-block;width:120px"> | Intervall <span style="display:inline-block;width:100px">| Inhalt |
|-------|-----------|--------|
| **heartbeat** | Alle 5 Minuten | Aktuelle Zählerstände + Online-Status aller 3 Sensoren |
| **daily_summary** | Täglich 0:00 | Tagesverbrauch (m³) pro Medium |
| **monthly_summary** | Monatlich 1. | Monatszählerstand für Abrechnung |
| **sensor_offline** | Bei Ausfall | Sensor-Name, URL, Anzahl Fehlversuche |
| **sensor_online** | Bei Recovery | Sensor ist zurück |

### Automations-Ideen

- Push-Benachrichtigung bei `sensor_offline` (WLAN-Problem am ESP32)
- Tägliche Zusammenfassung per Telegram
- Warnung bei ungewöhnlich hohem Tagesverbrauch (Wasserleck?)
- Monatsabschluss automatisch in Tabelle eintragen

---

## ⚙️ Installation & Konfiguration

### Docker (empfohlen)

```bash
git clone <repo-url> hc_waga
cd hc_waga
cp .env.example .env
nano .env                    # Sensor-URLs + HA-Webhook setzen
make build && make up
# → Dashboard: http://localhost:5043
```

### Wichtige Umgebungsvariablen

| Variable<span style="display:inline-block;width:300px"></span>| Beschreibung |
|----------------------------|--------------|
| `WATER_SENSOR_URL`         | ESPHome HTTP-URL Wasseruhr |
| `GASMETER_SENSOR_URL`      | ESPHome HTTP-URL Gaszähler |
| `WARMWASSER_SENSOR_URL`    | ESPHome HTTP-URL Warmwasser |
| `FETCH_INTERVAL_SECONDS`   | Polling-Intervall (Default: 60) |
| `MAX_DELTA_WASSER`         | Plausibilitätsgrenze Wasser (m³) |
| `MAX_DELTA_GAS`            | Plausibilitätsgrenze Gas (m³) |
| `HA_WEBHOOK_URL`           | Home Assistant Webhook-URL |
| `HA_WEBHOOK_ID`            | Webhook-ID |

---

## 📡 REST API

| Endpoint <span style="display:inline-block;width:300px"> | Beschreibung |
|----------|--------------|
| `GET /api/v1/consumption/range?start=&end=` | Verbrauchsdaten für Zeitraum (automatische Aggregation) |
| `GET /api/kpidata` | KPI für zentrales Dashboard |
| `GET /api/kpicard` | HTML-Fragment (embeddable) |
| `GET /api/meter-closing?months=N` | Monatsabschluss-Zählerstände |
| `GET /health/reader` | Worker-Thread Health-Check |
| `GET /` | Dashboard-UI |

### Response-Struktur

```json
{
  "ts": "2026-07-08T17:03:33",
  "version": "20260531v1",
  "live": {
    "watermeter": 173.528,
    "warmwasser": 128.822,
    "gasmeter": 32423.73
  },
  "verlauf": [
    { "zeitraum": "17:00", "wasser": 0.014, "warmwasser": 0.0, "kaltwasser": 0.014, "gas": 0.0 }
  ],
  "kpi": {
    "verbrauch_total_wasser": 0.014,
    "kosten": { "wasser_eur": 0.04, "gas_eur": 0.00 },
    "stats": { "avg_wasser_tag": 0.12, "avg_gas_tag": 0.8 }
  }
}
```

---

## 💾 Datenbank – Stündliche Granularität

### Schema

```sql
CREATE TABLE meter_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp INTEGER NOT NULL,      -- Unix-Timestamp (volle Stunde)
    meter_id INTEGER NOT NULL,       -- 1=Wasser, 2=Gas, 3=Warmwasser
    total REAL NOT NULL,             -- Absoluter Zählerstand (m³)
    current REAL NOT NULL,           -- Verbrauch dieser Stunde (m³)
    last REAL NOT NULL,              -- Vorheriger Zählerstand (m³)
    UNIQUE(meter_id, timestamp)
);
```

### Dashboard-View

```sql
CREATE VIEW dashboard_verbrauch AS
SELECT
    timestamp,
    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
FROM meter_logs GROUP BY timestamp;
```

Pro Tag entstehen 72 Datenpunkte (3 Zähler × 24 Stunden). Die Datenbank bleibt kompakt und performant.

---

## 🛠️ Technologie-Stack

| Komponente  <span style="display:inline-block;width:100px"> | Technologie |
|------------|-------------|
| **Backend** | Python 3.12, FastAPI, Pydantic Settings |
| **Datenbank** | SQLite (Zero-Config, UPSERT) |
| **Frontend** | Jinja2 Templates, Chart.js, ES-Module |
| **Sensoren** | ESP32 / ATOM Lite, ESPHome, HTTP-API |
| **Webhooks** | Home Assistant Webhooks (Heartbeat + Events) |
| **Deployment** | Docker Compose, Make-Workflow |
| **Backfill** | InfluxDB → SQLite Migration bei Ausfällen |

---

## 🔧 Betriebserfahrungen & Troubleshooting

### Gas-Sensor WLAN-Probleme

Der ESP32 am Gaszähler (Heizraum, Betonwände) hat sporadisch hohen Paketverlust. Die App überlebt Timeouts dank robustem Error-Handling:

- Einzelne Fehler werden geloggt und beim nächsten Zyklus erneut versucht
- Nach 3 Fehlern in Folge: `sensor_offline`-Webhook → Push-Benachrichtigung
- Bei Recovery: `sensor_online`-Webhook

**Tipp**: Eine externe WLAN-Antenne am ESP32 oder ein Mesh-Repeater im Heizraum lösen das Problem dauerhaft.

### Worker-Thread-Absturz (gefixt)

Vor dem Fix konnte eine unbehandelte Exception den Worker-Thread killen. Die API lieferte weiterhin 200 OK, aber die Datenbank wurde nicht mehr beschrieben. Lösung: `run_cycle()` ist jetzt komplett in try/except eingebettet + `error`-Webhook bei Thread-Crash.

### InfluxDB-Backfill

Wenn der Worker längere Zeit ausgefallen war, können die fehlenden Stunden aus einer vorhandenen InfluxDB nachgeladen werden:

```bash
make db-refresh    # InfluxDB → SQLite + Container-Restart
```

<hr style="margin-bottom: 4rem">

### Dashboard & Verbrauchsanalyse
{{< gallery >}}
  {{< image-dir >}}
{{< /gallery >}}

<hr style="margin-bottom: 4rem">

{{< notice tip >}}
  &raquo; **Monatsabschluss**: Der Endpoint `/api/meter-closing?months=12` liefert die Zählerstände zum Monatsersten – ideal für die Nebenkostenabrechnung.<br>
  &raquo; **Gastarif-Wechsel**: Bei neuem Gastarif (September!) die `costs.yaml` aktualisieren – die Kostenberechnung verwendet automatisch den richtigen Tarif pro Zeitraum.<br>
  &raquo; **Backup**: `make backup` sichert die SQLite-DB – bei ~26.000 Zeilen/Jahr bleibt die Datei unter 5 MB.<br>
  &raquo; **Sensor-Kalibrierung**: Nach Batterie- oder Firmware-Wechsel am ESP32 den Zählerstand in ESPHome manuell setzen (`number.set` Service).<br>
{{< /notice >}}
