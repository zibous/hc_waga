# app/services/analysis.py - TEIL 1 von 2
import json
import logging
from pathlib import Path
from datetime import datetime

logger = logging.getLogger("MeterReader.Analysis")


class DashboardAnalysisService:
    def __init__(
        self,
        repo,
        state_file: str,
        wasserpreise: dict[str, float],
        gaspreise: dict[str, float],
        strompreise: dict[str, float] = None,
    ):
        self.repo = repo
        self.state_file = Path(state_file)
        self.wasserpreise = wasserpreise
        self.gaspreise = gaspreise
        self.strompreise = strompreise or {}

    def _calculate_kaltwasser(self, wasser: float, warmwasser: float) -> float:
        return max(wasser - warmwasser, 0.0)

    def _get_tarife_for_year(self, year_str: str) -> dict[str, float]:
        return {
            "wasser": self.wasserpreise.get(
                year_str, self.wasserpreise.get("2026", 2.50)
            ),
            "gas": self.gaspreise.get(year_str, self.gaspreise.get("2026", 0.12)),
        }

    def _enrich_row_with_costs(self, r: dict, year_str: str) -> dict:
        tarife = self._get_tarife_for_year(year_str)
        w, g, ww = (
            round(float(r.get("wasser") or 0.0), 3),
            round(float(r.get("gas") or 0.0), 3),
            round(float(r.get("warmwasser") or 0.0), 3),
        )
        r.update(
            {
                "wasser": w,
                "gas": g,
                "warmwasser": ww,
                "kaltwasser": round(self._calculate_kaltwasser(w, ww), 3),
            }
        )
        r["kosten_wasser_euro"] = round(w * tarife["wasser"], 2)
        r["kosten_gas_euro"] = round(g * tarife["gas"], 2)
        r["kosten_gesamt_euro"] = round(
            r["kosten_wasser_euro"] + r["kosten_gas_euro"], 2
        )
        return r

    def get_live_data(self) -> dict:
        if not self.state_file.exists():
            return {}
        try:
            with open(self.state_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            w = round(float(data.get("WASSER", {}).get("current") or 0.0), 3)
            ww = round(float(data.get("WARMWASSER", {}).get("current") or 0.0), 3)
            return {
                "wasser": round(float(data.get("WASSER", {}).get("rate") or 0.0), 3),
                "warmwasser": round(
                    float(data.get("WARMWASSER", {}).get("rate") or 0.0), 3
                ),
                "kaltwasser": round(
                    self._calculate_kaltwasser(
                        float(data.get("WASSER", {}).get("rate") or 0.0),
                        float(data.get("WARMWASSER", {}).get("rate") or 0.0),
                    ),
                    3,
                ),
                "gas": round(float(data.get("GAS", {}).get("rate") or 0.0), 3),
                "stand_wasser_gesamt": w,
                "stand_warmwasser_gesamt": ww,
                "stand_kaltwasser_gesamt": round(max(w - ww, 0.0), 3),
                "stand_gas_gesamt": round(
                    float(data.get("GAS", {}).get("current") or 0.0), 3
                ),
            }
        except Exception:
            return {}

    def _process_rows(self, raw_rows: list) -> list[dict]:
        """Universelle Berechnungs-Schleife für Durchschnitte. Spart hunderte Zeilen Code!"""
        processed = []
        for r in raw_rows:
            jahr = r.pop("jahr") or "2026"
            tage = r.pop("anzahl_tage") or 1
            enriched = self._enrich_row_with_costs(r, jahr)
            enriched.update(
                {
                    f"avg_daily_{k}": round(enriched[k] / tage, 3)
                    if k != "kosten_euro"
                    else round(enriched["kosten_gesamt_euro"] / tage, 2)
                    for k in [
                        "wasser",
                        "gas",
                        "warmwasser",
                        "kaltwasser",
                        "kosten_euro",
                    ]
                }
            )
            processed.append(enriched)
        return processed

    def get_weekly_data(self) -> list[dict]:
        return self._process_rows(self.repo.get_aggregated_raw("%Y-W%W", 12))

    def get_monthly_data(self) -> list[dict]:
        return self._process_rows(self.repo.get_aggregated_raw("%Y-%m", 12))

    def get_yearly_data(self) -> list[dict]:
        return self._process_rows(self.repo.get_aggregated_raw("%Y", 5))

    def get_historical_data(self, limit: int = 72) -> list[dict]:
        return [
            self._enrich_row_with_costs(r, r.pop("jahr") or "2026")
            for r in self.repo.get_historical_raw(limit)
        ]

    def get_consumption_for_range(self, start_date: str, end_date: str) -> dict:
        try:
            d1, d2 = datetime.strptime(start_date, "%Y-%m-%d"), datetime.strptime(
                end_date, "%Y-%m-%d"
            )
            tage_diff = abs((d2 - d1).days) + 1
            sql_format = "%Y-%m-%d %H:00" if tage_diff < 3 else "%Y-%m-%d"

            rows = self.repo.get_raw_range_data(start_date, end_date, sql_format)
            verlauf, tot_w, tot_g, tot_ww = [], 0.0, 0.0, 0.0

            for r in rows:
                enriched = self._enrich_row_with_costs(r, r.pop("jahr") or "2026")
                enriched.update(
                    {
                        f"avg_daily_{k}": round(enriched[k], 3)
                        for k in ["wasser", "gas", "warmwasser", "kaltwasser"]
                    }
                )
                enriched["avg_daily_kosten_euro"] = enriched["kosten_gesamt_euro"]
                verlauf.append(enriched)
                tot_w += enriched["wasser"]
                tot_g += enriched["gas"]
                tot_ww += enriched["warmwasser"]

            gesamt = self._enrich_row_with_costs(
                {"wasser": tot_w, "gas": tot_g, "warmwasser": tot_ww},
                start_date.split("-")[0],
            )
            gesamt.update(
                {
                    "zeitraum": f"{start_date} bis {end_date}"
                    if start_date != end_date
                    else start_date,
                    "avg_daily_wasser": round(tot_w / tage_diff, 3),
                    "avg_daily_gas": round(tot_g / tage_diff, 3),
                    "avg_daily_warmwasser": round(tot_ww / tage_diff, 3),
                    "avg_daily_kaltwasser": round(gesamt["kaltwasser"] / tage_diff, 3),
                    "avg_daily_kosten_euro": round(
                        gesamt["kosten_gesamt_euro"] / tage_diff, 2
                    ),
                }
            )
            return {"verlauf": verlauf, "gesamt": gesamt}
        except Exception:
            return {"verlauf": [], "gesamt": {}}

    def get_full_dashboard_data(self) -> dict:
        live, historical_72h, weekly, monthly, yearly = (
            self.get_live_data(),
            self.get_historical_data(72),
            self.get_weekly_data(),
            self.get_monthly_data(),
            self.get_yearly_data(),
        )
        gas_trend = (
            round(
                ((monthly[0]["gas"] - monthly[1]["gas"]) / monthly[1]["gas"] * 100), 1
            )
            if len(monthly) >= 2 and monthly[1]["gas"] > 0
            else 0.0
        )

        potenzielles_leck, fortlaufend = False, 0
        for r in historical_72h:
            stunde = (
                int(r["zeit"].split(" ")[1].split(":")[0])
                if " " in r.get("zeit", "")
                else 0
            )
            fortlaufend = (
                fortlaufend + 1
                if 2 <= stunde <= 5 and r.get("wasser", 0.0) > 0.005
                else 0
            )
            if fortlaufend >= 3:
                potenzielles_leck = True

        ww_anteil = (
            round(
                (
                    live.get("stand_warmwasser_gesamt", 0.0)
                    / live.get("stand_wasser_gesamt", 1.0)
                    * 100
                ),
                1,
            )
            if live.get("stand_wasser_gesamt", 0.0) > 0
            else 0.0
        )
        return {
            "live": live,
            "historical_72h": historical_72h,
            "weekly": weekly,
            "monthly": monthly,
            "yearly": yearly,
            "insights": {
                "gas_vormonats_vergleich_prozent": gas_trend,
                "warnung_wasser_leck": potenzielles_leck,
                "warmwasser_anteil_live_prozent": ww_anteil,
            },
            "energy_comparison": self.get_energy_comparison(),
        }

    def get_energy_comparison(self) -> list[dict]:
        rows = self.repo.get_aggregated_raw("%Y-%m", limit=12)
        comparison = []
        for r in rows:
            jahr, gas_m3 = str(r.get("jahr") or "2026"), float(r.get("gas") or 0.0)
            gas_kwh = gas_m3 * 10.46
            gas_k = round(gas_kwh * self.gaspreise.get(jahr, 0.12), 2)
            wp_k = round((gas_kwh * 0.90 / 3.5) * self.strompreise.get(jahr, 0.24), 2)
            comparison.append(
                {
                    "monat": r.get("zeitraum"),
                    "gas_kwh": round(gas_kwh, 2),
                    "gas_kosten_euro": gas_k,
                    "wp_strom_kwh": round(gas_kwh * 0.90 / 3.5, 2),
                    "wp_kosten_euro": wp_k,
                    "ersparnis_euro": max(round(gas_k - wp_k, 2), 0.0),
                }
            )
        return comparison
