# Production 2024: Heizung Medien-Zähler (Wasser, Gas, Warmwasser) & Sensorik

Dieses Projekt basiert auf **ESPHOME (ESP32)** und dient der präzisen Erfassung und Übertragung von Zählerständen von GAS, Wasser, Warmwasser im Heizraum. Die erfassten Daten werden über eine lokale HTTP-REST-API bereitgestellt, zyklisch über ein Verarbeitungs-Skript abgefragt und in einer lokalen **SQLite-Datenbank** persistent gespeichert.

## 📋 Systemübersicht

*   **Hardware:** ESPHOME (ESP32) GERÄTE
*   **Standort:** Heizraum
*   **Firmware:** ESPHome 2024.8.1
*   **Protokolle:** HTTP REST-API (Port 80) & Home Assistant API (Port 6053)
*   **Datenbank:** SQLite 3 (Lokale dateibasierte Speicherung)


---

## 🏛️ Systemarchitektur (3-Schichten-Modell)

Das Gesamtsystem teilt sich in drei logische Schichten auf, um Datenerfassung, Logik und Speicherung strikt zu trennen:

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 1. ERFASSUNGSSCHICHT (Hardware / ESPHome)                                       │
│    - ATOM Lite erfasst GPIO-Impulse (Warmwasser) & Polling-Sensoren (Gas/Wasser)│
│    - Hält Live-Werte im RAM und sichert Stände alle 10 Min. im Flash-Speicher.  │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │ (Lokale REST-API / HTTP GET)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 2. LOGIK- & VERARBEITUNGSSCHICHT (MeterReader Python Service)                   │
│    - Triggerung über `MeterReader.Cycle` (30-Sekunden-Taktung / Zeitkorrektur). │
│    - Normalisierung der Zeitstempel (Umrechnung in lokale CEST-Zeit)            │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │ (SQL / SQL-Standardbefehle)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 3. SPEICHERSCHICHT (Persistenz / SQLite Datenbank)                              │
│    - Lokale SQLite-Datenbankdatei (z. B. `meter_database.db`)                   │
│    - ACID-konforme, ausfallsichere Speicherung der historischen Verbräuche      │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Datenfluss & Verarbeitung (Flowchart)

```text
   [ Wasser-Zähler ]           [ Gas-Zähler ]          [ Warmwasser Impuls ]
           │                          │                          │
           ▼ (Polling 30s)            ▼ (Polling)                ▼ (Echtzeit-GPIO)
   ┌───────────────┐          ┌───────────────┐          ┌───────────────┐
   │ state_class   │          │  Gesamt-Wert  │          │ globals.set:  │
   │ total_inc     │          │  32410.680m³  │          │ water_meter_* │
   └───────┬───────┘          └───────┬───────┘          └───────┬───────┘
           │                          │                          │
           └──────────────────────────┼──────────────────────────┘
                                      │ (HTTP-REST-Abfrage)
                                      ▼
                        ┌───────────────────────────┐
                        │    MeterReader.Cycle      │
                        │ (Python-Skript / Service) │
                        └─────────────┬─────────────┘
                                      │ (Zeitstempel-Normalisierung)
                                      ▼
                        ┌───────────────────────────┐
                        │ INSERT INTO meter_readings│
                        └─────────────┬─────────────┘
                                      │
                                      ▼
                        ┌───────────────────────────┐
                        │    SQLite-Datenbank       │
                        │  (meter_database.db)      │
                        └───────────────────────────┘
```

---

## 🗄️ SQLite Datenbankstruktur (Schema)

Die Zählerstände werden in einer relationalen Tabelle strukturiert abgelegt. Das relationale Schema sichert die Rückverfolgbarkeit jedes Verbrauchszeitpunkts.

### Tabellendefinition: `meter_readings`

```sql
CREATE TABLE meter_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,          -- Format: YYYY-MM-DD HH:MM:SS (normalisierte CEST-Zeit)
    meter_type TEXT NOT NULL,         -- 'WASSER', 'GAS' oder 'WARMWASSER'
    total_value REAL NOT NULL,        -- Absoluter Zählerstand in m³ (z. B. 127.278)
    consumption REAL DEFAULT 0.0      -- Berechneter Verbrauch seit der letzten Messung
);
```

### 🔧 Virtuelle Pivot-Ansicht

```sql
CREATE VIEW IF NOT EXISTS dashboard_verbrauch AS
SELECT
    timestamp,
    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
FROM meter_logs
GROUP BY timestamp;

```

> SELECT zeit, wasser, gas, warmwasser FROM dashboard_verbrauch ORDER BY timestamp DESC;


### Indizes für performante Abfragen (Optimierung)
Um historische Verbrauchsanalysen (z. B. Monats- oder Tagesberichte) zu beschleunigen, existiert ein kombinierter Index auf Zeitstempel und Medium:

```sql
CREATE INDEX idx_timestamp_type ON meter_readings (timestamp, meter_type);
```

### Standard-Abfrage (Konvertierung in Lokalzeit)

```sql
SELECT
    id,
    -- Rechnet den Unix-Timestamp in ein lesbares Datumsformat der Server-Lokalzeit um:
    datetime(timestamp, 'unixepoch', 'localtime') AS lokalzeit,
    meter_id,
    total AS zaehlerstand_gesamt,
    current AS verbrauch_aktuelle_stunde
FROM
    meter_logs
ORDER BY
    timestamp DESC;
```


---

## 🌐 HTTP REST-API Spezifikation

### 1. Zählerstand auslesen (GET)
*   **URL:** `http://<GERÄTE_IP>/sensor/heizung_warmwasser_anzeige`
*   **Methode:** `GET`
*   **Antwort-Beispiel:** `{"id": "sensor-heizung_warmwasser_anzeige", "state": "127.278", "value": 127.278}`


---

## ⚠️ Wichtige Betriebs- und Stabilitätshinweise

1.  **Speicheroptimierung (Webserver v1 vs. v3):**
    Aufgrund des begrenzten RAMs des ATOM Lite wird dringend empfohlen, im `web_server`-Block `version: 1` und `local: true` zu nutzen. Dies verhindert Abstürze (HTTP 404 / Timeouts), die durch den ressourcenintensiven Rendering-Prozess der Version 3 entstehen.

2.  **Log-Level im produktiven Einsatz:**
    Für den dauerhaften Betrieb sollte `log_level: "WARN"` gesetzt sein. Ein zu hohes Log-Level (`DEBUG`) bei einer seriellen Baudrate von `9600` blockiert den Hauptprozessor bei hoher Impulsdichte und führt zu Paketverlusten im WLAN (hohe Ping-Zeiten > 5000 ms).

3.  **SQLite Schreibzyklen:**
    Die SQLite-Datenbank sollte auf dem Host-System (z. B. Raspberry Pi oder Server) betrieben werden, **nicht** auf der SD-Karte direkt als permanenter Schreib-Stream. Nutzen Sie Write-Ahead-Logging (WAL-Modus) in SQLite, um Schreibzugriffe zu minimieren und Sperren zu verhindern.
