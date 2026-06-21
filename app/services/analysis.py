# app/services/analysis.py
import sqlite3
import json
import logging
from datetime import datetime, date
from statistics import mean

from core.costs import CostConfig

logger = logging.getLogger("MeterReader.Analysis")

class ConsumptionService:

    def __init__(self, db_file, state_file, wasserpreise: dict = None, gaspreise: dict = None, costs_config: CostConfig = None):
        """Initialisiert den Service. Bevorzugt costs_config (YAML), Fallback auf Dict-Preise."""
        self.db_file = db_file
        self.state_file = state_file
        self.costs = costs_config
        # Fallback für alte .env-basierte Preise (wird nur genutzt wenn keine costs.yaml da)
        self.wasserpreise = wasserpreise or {}
        self.gaspreise = gaspreise or {}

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
        try:
            with open(self.state_file, "r", encoding="utf-8") as f:
                data = json.load(f)

            # Zählerstände (total)
            wasser_total = data["WASSER"]["total"]
            warmwasser_total = data["WARMWASSER"]["total"]
            gas_total = data["GAS"]["total"]

            # Aktuelle Verbräuche (current)
            wasser = data["WASSER"]["current"]
            warmwasser = data["WARMWASSER"]["current"]
            kaltwasser = max(wasser - warmwasser, 0.0)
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
        except Exception as e:
            logger.error(f"Fehler beim Live-Zustand: {e}")
            return {}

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
    # Zeitraum laden (Summen pro Bucket)
    # ------------------------------------------------------------
    def load_period_auto(self, start=None, end=None):
        if start is None or end is None:
            today = datetime.now().date()
            start_dt = datetime.combine(today, datetime.min.time())
            end_dt = datetime.combine(today, datetime.max.time())
        else:
            start_dt = datetime.fromisoformat(start)
            end_dt = datetime.combine(datetime.fromisoformat(end).date(), datetime.max.time())

        start_ts = int(start_dt.timestamp())
        end_ts = int(end_dt.timestamp())
        group_fmt, group_key = self._resolution(start_dt, end_dt)

        sql = f"""
            SELECT
                strftime('{group_fmt}', datetime(timestamp, 'unixepoch', 'localtime')) AS zeitraum,
                ROUND(SUM(COALESCE(wasser, 0.0)), 3) AS wasser,
                ROUND(SUM(COALESCE(warmwasser, 0.0)), 3) AS warmwasser,
                ROUND(MAX(SUM(COALESCE(wasser, 0.0)) - SUM(COALESCE(warmwasser, 0.0)), 0.0), 3) AS kaltwasser,
                ROUND(SUM(COALESCE(gas, 0.0)), 3) AS gas
            FROM dashboard_verbrauch
            WHERE timestamp BETWEEN ? AND ?
            GROUP BY strftime('{group_key}', datetime(timestamp, 'unixepoch', 'localtime'))
            ORDER BY zeitraum ASC
        """
        rows = self._query(sql, (start_ts, end_ts))

        # Kosten pro Bucket berechnen
        if self.costs:
            year = start_dt.year
            ref_date = date(year, start_dt.month, 15)
            for row in rows:
                row["kosten_wasser"] = round(self.costs.compute_water_cost(row["wasser"], year), 4)
                row["kosten_gas"] = round(self.costs.compute_gas_cost(row["gas"], ref_date), 4)
        else:
            # Fallback
            target_year = str(start_dt.year)
            current_year = str(datetime.now().year)
            w_preis = self.wasserpreise.get(target_year, self.wasserpreise.get(current_year, 2.50))
            g_preis = self.gaspreise.get(target_year, self.gaspreise.get(current_year, 0.12))
            for row in rows:
                row["kosten_wasser"] = round(row["wasser"] * w_preis, 4)
                row["kosten_gas"] = round((row["gas"] * 10.46) * g_preis, 4)

        return rows

    # ------------------------------------------------------------
    # Kosten (nutzt CostConfig mit Perioden-Logik)
    # ------------------------------------------------------------
    def compute_costs(self, rows, target_year: str):
        if not rows:
            return {
                "kosten_wasser": 0,
                "kosten_warmwasser": 0,
                "kosten_gas": 0
            }

        total_wasser = sum(r["wasser"] for r in rows)
        total_warmwasser = sum(r["warmwasser"] for r in rows)
        total_gas = sum(r["gas"] for r in rows)

        if self.costs:
            # Nutze costs.yaml: Perioden-basierte Preise
            year = int(target_year)
            # Für Gas: Mittelpunkt des Jahres als Referenzdatum
            ref_date = date(year, 6, 15)
            kosten_gas = self.costs.compute_gas_cost(total_gas, ref_date)
            kosten_wasser = self.costs.compute_water_cost(total_wasser, year)
            kosten_warmwasser = self.costs.compute_water_cost(total_warmwasser, year)
        else:
            # Fallback: alte .env-basierte Berechnung
            current_year = str(datetime.now().year)
            w_preis = self.wasserpreise.get(target_year, self.wasserpreise.get(current_year, 2.50))
            g_preis = self.gaspreise.get(target_year, self.gaspreise.get(current_year, 0.12))
            kosten_wasser = total_wasser * w_preis
            kosten_warmwasser = total_warmwasser * w_preis
            kosten_gas = (total_gas * 10.46) * g_preis

        return {
            "kosten_wasser": kosten_wasser,
            "kosten_warmwasser": kosten_warmwasser,
            "kosten_gas": kosten_gas
        }

    # ------------------------------------------------------------
    # KPI (korrekt für Summen)
    # ------------------------------------------------------------
    def compute_kpi(self, rows, target_year: str):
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

        return {
            "verbrauch_total_wasser": total_wasser,
            "verbrauch_total_warmwasser": total_warmwasser,
            "verbrauch_total_kaltwasser": total_kaltwasser,
            "verbrauch_total_gas": total_gas,
            "kosten": self.compute_costs(rows, target_year),
            "stats": self.compute_stats(rows)
        }

    # ------------------------------------------------------------
    # Finale Ausgabe für Frontend
    # ------------------------------------------------------------
    def load_all(self, start=None, end=None):
        rows = self.load_period_auto(start, end)
        if start:
            target_year = str(start.split("-")[0])
        else:
            target_year = str(datetime.now().year)
        kpi = self.compute_kpi(rows, target_year)
        live_data = self.load_live_from_file()
        output = {
            "ts": datetime.now().isoformat(),
            "version": "20260531v1",
            "live": live_data,
            "verlauf": rows,
            "kpi": kpi
        }
        return self._round_values(output)
