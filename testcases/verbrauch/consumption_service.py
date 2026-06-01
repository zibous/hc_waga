import sqlite3
import json
from datetime import datetime
from statistics import mean


class ConsumptionService:

    def __init__(self, db_file, state_file, wasserpreis=2.5, gaspreis=0.12):
        self.db_file = db_file
        self.state_file = state_file
        self.wasserpreis = wasserpreis
        self.gaspreis = gaspreis

    # ------------------------------------------------------------
    # SQL Helper
    # ------------------------------------------------------------
    def _query(self, sql, params=()):
        conn = sqlite3.connect(self.db_file)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()
        cur.execute(sql, params)
        rows = cur.fetchall()
        conn.close()
        return [dict(r) for r in rows]

    # ------------------------------------------------------------
    # Rundung
    # ------------------------------------------------------------
    def _round_values(self, data, digits=3):
        if isinstance(data, float):
            return round(data, digits)
        if isinstance(data, list):
            return [self._round_values(v, digits) for v in data]
        if isinstance(data, dict):
            return {k: self._round_values(v, digits) for k, v in data.items()}
        return data

    # ------------------------------------------------------------
    # Livedaten aus state_file laden
    # ------------------------------------------------------------
    def load_live_from_file(self):

        with open(self.state_file, "r") as f:
            data = json.load(f)

        # Zählerstände (total)
        wasser_total = data["WASSER"]["total"]
        warmwasser_total = data["WARMWASSER"]["total"]
        gas_total = data["GAS"]["total"]

        # Aktuelle Verbräuche (current)
        wasser = data["WASSER"]["current"]
        warmwasser = data["WARMWASSER"]["current"]
        kaltwasser = max(wasser - warmwasser, 0)
        gas = data["GAS"]["current"]

        # timestamps
        wasser_ts = data["WASSER"]["timestamp"]
        warmwasser_ts = data["WARMWASSER"]["timestamp"]
        gas_ts = data["GAS"]["timestamp"]

        return {
            # Anzeigezähler
            "watermeter": wasser_total,
            "warmwasser": warmwasser_total,
            "gasmeter": gas_total,
            # Aktuelle Verbräuche
            "wasser_current": wasser,
            "warmwasser_current": warmwasser,
            "kaltwasser_current": kaltwasser,
            "gas_current": gas,
            # timestamps
            "watermeter_ts": wasser_ts,
            "warmwasser_ts": warmwasser_ts,
            "gasmeter_ts": gas_ts,
        }

    # ------------------------------------------------------------
    # Automatische Zeitauflösung
    # ------------------------------------------------------------
    def _resolution(self, start_dt, end_dt):
        diff = end_dt - start_dt

        if diff.days < 3:
            return ("%Y-%m-%d %H:00:00", "%Y-%m-%d %H")   # Stunden
        elif diff.days < 60:
            return ("%Y-%m-%d", "%Y-%m-%d")              # Tage
        elif diff.days < 365:
            return ("%Y-W%W", "%Y-W%W")                  # Wochen
        else:
            return ("%Y-%m", "%Y-%m")                    # Monate

    # ------------------------------------------------------------
    # Zeitraum laden (Summen pro Bucket)
    # ------------------------------------------------------------
    def load_period_auto(self, start=None, end=None):
        if start is None or end is None:
            today = datetime.now().date()
            start_dt = datetime.combine(today, datetime.min.time())
            end_dt = datetime.combine(today, datetime.max.time())
        else:
            start_dt = datetime.fromisoformat(start)
            end_dt = datetime.fromisoformat(end)

        start_ts = int(start_dt.timestamp())
        end_ts = int(end_dt.timestamp())
        group_fmt, group_key = self._resolution(start_dt, end_dt)

        sql = f"""
            SELECT
                strftime('{group_fmt}', datetime(timestamp, 'unixepoch')) AS timestamp,
                SUM(wasser) AS wasser,
                SUM(warmwasser) AS warmwasser,
                (SUM(wasser) - SUM(warmwasser)) AS kaltwasser,
                SUM(gas) AS gas
            FROM dashboard_verbrauch
            WHERE timestamp BETWEEN ? AND ?
            GROUP BY strftime('{group_key}', datetime(timestamp, 'unixepoch'))
            ORDER BY timestamp ASC
        """

        return self._query(sql, (start_ts, end_ts))

    # ------------------------------------------------------------
    # Statistik (Mittelwerte + Trends)
    # ------------------------------------------------------------
    def compute_stats(self, rows):
        if not rows:
            return {
                "mean_wasser": 0,
                "mean_warmwasser": 0,
                "mean_kaltwasser": 0,
                "mean_gas": 0,
                "trend_wasser": 0,
                "trend_warmwasser": 0,
                "trend_kaltwasser": 0,
                "trend_gas": 0,
            }

        wasser = [r["wasser"] for r in rows]
        warmwasser = [r["warmwasser"] for r in rows]
        kaltwasser = [r["kaltwasser"] for r in rows]
        gas = [r["gas"] for r in rows]

        def safe_mean(values):
            return mean(values) if values else 0

        def safe_trend(values):
            return values[-1] - values[0] if len(values) > 1 else 0

        return {
            "mean_wasser": safe_mean(wasser),
            "mean_warmwasser": safe_mean(warmwasser),
            "mean_kaltwasser": safe_mean(kaltwasser),
            "mean_gas": safe_mean(gas),
            "trend_wasser": safe_trend(wasser),
            "trend_warmwasser": safe_trend(warmwasser),
            "trend_kaltwasser": safe_trend(kaltwasser),
            "trend_gas": safe_trend(gas),
        }

    # ------------------------------------------------------------
    # Kosten
    # ------------------------------------------------------------
    def compute_costs(self, rows):
        if not rows:
            return {
                "kosten_wasser": 0,
                "kosten_warmwasser": 0,
                "kosten_gas": 0
            }

        total_wasser = sum(r["wasser"] for r in rows)
        total_warmwasser = sum(r["warmwasser"] for r in rows)
        total_gas = sum(r["gas"] for r in rows)

        return {
            "kosten_wasser": total_wasser * self.wasserpreis,
            "kosten_warmwasser": total_warmwasser * self.wasserpreis,
            "kosten_gas": total_gas * self.gaspreis
        }

    # ------------------------------------------------------------
    # KPI (korrekt für Summen)
    # ------------------------------------------------------------
    def compute_kpi(self, rows):
        if not rows:
            return {
                "verbrauch_total_wasser": 0,
                "verbrauch_total_warmwasser": 0,
                "verbrauch_total_kaltwasser": 0,
                "verbrauch_total_gas": 0,
                "kosten": {
                    "kosten_wasser": 0,
                    "kosten_warmwasser": 0,
                    "kosten_gas": 0
                },
                "stats": self.compute_stats(rows)
            }

        total_wasser = sum(r["wasser"] for r in rows)
        total_warmwasser = sum(r["warmwasser"] for r in rows)
        total_kaltwasser = sum(r["kaltwasser"] for r in rows)
        total_gas = sum(r["gas"] for r in rows)

        costs = self.compute_costs(rows)

        return {
            "verbrauch_total_wasser": total_wasser,
            "verbrauch_total_warmwasser": total_warmwasser,
            "verbrauch_total_kaltwasser": total_kaltwasser,
            "verbrauch_total_gas": total_gas,
            "kosten": costs,
            "stats": self.compute_stats(rows)
        }

    # ------------------------------------------------------------
    # Finale Ausgabe für Frontend
    # ------------------------------------------------------------
    def load_all(self, start=None, end=None):
        rows = self.load_period_auto(start, end)
        kpi = self.compute_kpi(rows)
        ld = self.load_live_from_file()

        verlauf = [
            {
                "zeitraum": r["timestamp"],
                "wasser": r["wasser"],
                "warmwasser": r["warmwasser"],
                "kaltwasser": r["kaltwasser"],
                "gas": r["gas"]
            }
            for r in rows
        ]

        return self._round_values({
            "verlauf": verlauf,
            "kpi": kpi ,
            "data":ld,
        })
