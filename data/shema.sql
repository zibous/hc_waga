CREATE TABLE meter_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp INTEGER NOT NULL,
                    meter_id INTEGER NOT NULL,
                    total REAL NOT NULL,
                    current REAL NOT NULL,
                    last REAL NOT NULL,
                    UNIQUE(meter_id, timestamp)
                );
CREATE TABLE sqlite_sequence(name,seq);
CREATE VIEW dashboard_verbrauch AS
                SELECT
                    timestamp,
                    datetime(timestamp, 'unixepoch', 'localtime') AS zeit,
                    SUM(CASE WHEN meter_id = 1 THEN current ELSE 0 END) AS wasser,
                    SUM(CASE WHEN meter_id = 2 THEN current ELSE 0 END) AS gas,
                    SUM(CASE WHEN meter_id = 3 THEN current ELSE 0 END) AS warmwasser
                FROM meter_logs
                GROUP BY timestamp
/* dashboard_verbrauch(timestamp,zeit,wasser,gas,warmwasser) */;
