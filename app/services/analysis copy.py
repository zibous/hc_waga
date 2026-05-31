# app/services/analysis.py
import logging
from pathlib import Path
from datetime import datetime

logger = logging.getLogger("MeterReader.Analysis")

class DashboardAnalysisService:
    def __init__(self, repo, state_file: str, wasserpreise: dict[str, float], gaspreise: dict[str, float], strompreise: dict[str, float] = None):
        """Mathematischer Rechen-Service. Nutzt das injizierte Range-Repository."""
        self.repo = repo
        self.state_file = Path(state_file)
        self.wasserpreise = wasserpreise
        self.gaspreise = gaspreise
        self.strompreise = strompreise or {}

    def _calculate_kaltwasser(self, wasser: float, warmwasser: float) -> float:
        """Zentrale Hilfsmethode für die Kaltwasser-Berechnung."""
        return max(wasser - warmwasser, 0.0)

    def _get_tarife_for_year(self, year_str: str) -> dict[str, float]:
        """Sucht die Tarife für ein bestimmtes Jahr mit Fallback."""
        return {
            "wasser": self.wasserpreise.get(year_str, self.wasserpreise.get("2026", 2.50)),
            "gas": self.gaspreise.get(year_str, self.gaspreise.get("2026", 0.12))
        }

    def _enrich_row_with_costs(self, r: dict, year_str: str) -> dict:
        """Ergänzt ein Daten-Dictionary um Kaltwasser und periodengerechte Kosten mit Rundungsschutz."""
        tarife = self._get_tarife_for_year(year_str)

        wasser = round(float(r.get("wasser") or 0.0), 3)
        gas = round(float(r.get("gas") or 0.0), 3)
        warmwasser = round(float(r.get("warmwasser") or 0.0), 3)

        r["wasser"] = wasser
        r["gas"] = gas
        r["warmwasser"] = warmwasser
        r["kaltwasser"] = round(self._calculate_kaltwasser(wasser, warmwasser), 3)

        r["kosten_wasser_euro"] = round(wasser * tarife["wasser"], 2)
        r["kosten_gas_euro"] = round(gas * tarife["gas"], 2)
        r["kosten_gesamt_euro"] = round(r["kosten_wasser_euro"] + r["kosten_gas_euro"], 2)
        return r

    def get_consumption_for_range(self, start_date: str, end_date: str) -> dict:
        """Berechnet stunden- oder tagesbasierte Verläufe für den Von-Bis-Zeitraumfilter."""
        try:
            d1 = datetime.strptime(start_date, "%Y-%m-%d")
            d2 = datetime.strptime(end_date, "%Y-%m-%d")
            tage_differenz = abs((d2 - d1).days) + 1

            if tage_differenz < 3:
                sql_format = "%Y-%m-%d %H:00"
            else:
                sql_format = "%Y-%m-%d"

            # Datenabfrage komplett an das fehlerkapselnde Repository delegiert
            rows = self.repo.get_raw_range_data(start_date, end_date, sql_format)

            verlauf = []
            total_wasser = 0.0
            total_gas = 0.0
            total_ww = 0.0

            for r in rows:
                jahr = r.pop("jahr") or "2026"
                enriched = self._enrich_row_with_costs(r, jahr)

                enriched["avg_daily_wasser"] = round(enriched["wasser"], 3)
                enriched["avg_daily_gas"] = round(enriched["gas"], 3)
                enriched["avg_daily_warmwasser"] = round(enriched["warmwasser"], 3)
                enriched["avg_daily_kaltwasser"] = round(enriched["kaltwasser"], 3)
                enriched["avg_daily_kosten_euro"] = round(enriched["kosten_gesamt_euro"], 2)

                verlauf.append(enriched)

                total_wasser += enriched["wasser"]
                total_gas += enriched["gas"]
                total_ww += enriched["warmwasser"]

            gesamt_raw = {"wasser": total_wasser, "gas": total_gas, "warmwasser": total_ww}
            ziel_jahr = start_date.split("-")[0]
            gesamt_enriched = self._enrich_row_with_costs(gesamt_raw, ziel_jahr)

            return {
                "verlauf": verlauf,
                "gesamt": {
                    "zeitraum": f"{start_date} bis {end_date}" if start_date != end_date else start_date,
                    "wasser": round(total_wasser, 3),
                    "gas": round(total_gas, 2),
                    "warmwasser": round(total_ww, 3),
                    "kaltwasser": gesamt_enriched["kaltwasser"],
                    "kosten_wasser_euro": gesamt_enriched["kosten_wasser_euro"],
                    "kosten_gas_euro": gesamt_enriched["kosten_gas_euro"],
                    "kosten_gesamt_euro": gesamt_enriched["kosten_gesamt_euro"],
                    "avg_daily_wasser": round(total_wasser / tage_differenz, 3),
                    "avg_daily_gas": round(total_gas / tage_differenz, 3),
                    "avg_daily_warmwasser": round(total_ww / tage_differenz, 3),
                    "avg_daily_kaltwasser": round(gesamt_enriched["kaltwasser"] / tage_differenz, 3),
                    "avg_daily_kosten_euro": round(gesamt_enriched["kosten_gesamt_euro"] / tage_differenz, 2)
                }
            }
        except Exception as e:
            logger.error(f"Kritischer Fehler bei get_consumption_for_range: {e}")
            return {"verlauf": [], "gesamt": {}}

# app/services/analysis.py - TEIL 2 von 3 (Direkt unter get_consumption_for_range anfügen)

    def get_live_data(self) -> dict:
        """Liest den aktuellen RAM/JSON-Zustand aus der Datei aus und rundet die Werte."""
        default_state = {
            "wasser": 0.0, "warmwasser": 0.0, "kaltwasser": 0.0, "gas": 0.0,
            "stand_wasser_gesamt": 0.0, "stand_warmwasser_gesamt": 0.0,
            "stand_kaltwasser_gesamt": 0.0, "stand_gas_gesamt": 0.0
        }
        if not self.state_file.exists():
            return default_state

        try:
            with open(self.state_file, "r", encoding="utf-8") as f:
                data = json.load(f)

            stand_wasser = round(float(data.get("WASSER", {}).get("current") or 0.0), 3)
            stand_warmwasser = round(float(data.get("WARMWASSER", {}).get("current") or 0.0), 3)
            stand_gas = round(float(data.get("GAS", {}).get("current") or 0.0), 3)
            stand_kaltwasser = round(max(stand_wasser - stand_warmwasser, 0.0), 3)

            verbrauch_wasser = round(float(data.get("WASSER", {}).get("rate") or 0.0), 3)
            verbrauch_warmwasser = round(float(data.get("WARMWASSER", {}).get("rate") or 0.0), 3)
            verbrauch_gas = round(float(data.get("GAS", {}).get("rate") or 0.0), 3)
            verbrauch_kaltwasser = round(self._calculate_kaltwasser(verbrauch_wasser, verbrauch_warmwasser), 3)

            return {
                "wasser": verbrauch_wasser,
                "warmwasser": verbrauch_warmwasser,
                "kaltwasser": verbrauch_kaltwasser,
                "gas": verbrauch_gas,
                "stand_wasser_gesamt": stand_wasser,
                "stand_warmwasser_gesamt": stand_warmwasser,
                "stand_kaltwasser_gesamt": stand_kaltwasser,
                "stand_gas_gesamt": stand_gas
            }
        except Exception as e:
            logger.error(f"Fehler beim Live-Zustand (Zählerstände): {e}")
            return default_state

    def _get_aggregated_data(self, date_format: str, limit: int = 12) -> list[dict]:
        """Echte mathematische Aggregation über das Repository."""
        raw_rows = self.repo.get_aggregated_raw(date_format, limit)
        processed_rows = []

        for r in raw_rows:
            jahr_str = r.pop("jahr") or "2026"
            tage = r.pop("anzahl_tage") or 1

            enriched = self._enrich_row_with_costs(r, jahr_str)

            enriched["avg_daily_wasser"] = round(enriched["wasser"] / tage, 3)
            enriched["avg_daily_gas"] = round(enriched["gas"] / tage, 3)
            enriched["avg_daily_warmwasser"] = round(enriched["warmwasser"] / tage, 3)
            enriched["avg_daily_kaltwasser"] = round(enriched["kaltwasser"] / tage, 3)
            enriched["avg_daily_kosten_euro"] = round(enriched["kosten_gesamt_euro"] / tage, 2)

            processed_rows.append(enriched)

        return processed_rows

    def get_weekly_data(self) -> list[dict]:
        return self._get_aggregated_data("%Y-W%W", limit=12)

    def get_monthly_data(self) -> list[dict]:
        return self._get_aggregated_data("%Y-%m", limit=12)

    def get_yearly_data(self) -> list[dict]:
        return self._get_aggregated_data("%Y", limit=5)

# app/services/analysis.py - TEIL 3 von 3 (Ganz unten anfügen)

    def get_historical_data(self, limit: int = 72) -> list[dict]:
        """Holt die historischen Stundendaten sicher über das Repository."""
        raw_rows = self.repo.get_historical_raw(limit)
        processed_rows = []
        for r in raw_rows:
            jahr_str = r.pop("jahr") or "2026"
            enriched = self._enrich_row_with_costs(r, jahr_str)
            processed_rows.append(enriched)
        return processed_rows

    def get_full_dashboard_data(self) -> dict:
        """Sammelt alle Datenstrukturen und berechnet dynamische Zusatzanalysen."""
        live = self.get_live_data()
        historical_72h = self.get_historical_data(limit=72)
        weekly = self.get_weekly_data()
        monthly = self.get_monthly_data()
        yearly = self.get_yearly_data()

        # --- 1. Vormonats-Trend berechnen ---
        gas_trend_prozent = 0.0
        if len(monthly) >= 2:
            # Greift sicher auf die Dictionaries in der Liste zu
            aktueller_monat_gas = monthly[0].get("gas", 0.0)
            vormonat_gas = monthly[1].get("gas", 0.0)
            if vormonat_gas > 0:
                gas_trend_prozent = round(((aktueller_monat_gas - vormonat_gas) / vormonat_gas) * 100, 1)

        # --- 2. Nacht-Leckage-Erkennung (letzte 72 Stunden) ---
        potenzielles_leck = False
        fortlaufende_nacht_verbraeuche = 0

        for r in historical_72h:
            zeit_str = r.get("zeit", "")
            stunde = 0
            if " " in zeit_str and ":" in zeit_str:
                try:
                    stunde = int(zeit_str.split(" ")[1].split(":")[0])
                except (IndexError, ValueError):
                    stunde = 0
            elif ":" in zeit_str:
                try:
                    stunde = int(zeit_str.split(":")[0])
                except ValueError:
                    stunde = 0

            if 2 <= stunde <= 5:
                if r.get("wasser", 0.0) > 0.005:
                    fortlaufende_nacht_verbraeuche += 1
                else:
                    fortlaufende_nacht_verbraeuche = 0

            if fortlaufende_nacht_verbraeuche >= 3:
                potenzielles_leck = True

        # --- 3. Effizienz-Index (Dusch-Faktor) ---
        gesamtwasser = live.get("wasser", 0.0)
        warmwasser_anteil_prozent = 0.0
        if gesamtwasser > 0:
            warmwasser_anteil_prozent = round((live.get("warmwasser", 0.0) / gesamtwasser) * 100, 1)

        return {
            "live": live,
            "historical_72h": historical_72h,
            "weekly": weekly,
            "monthly": monthly,
            "yearly": yearly,
            "insights": {
                "gas_vormonats_vergleich_prozent": gas_trend_prozent,
                "warnung_wasser_leck": potenzielles_leck,  # 🔧 HIER GEFIXT: 'warnung' statt 'warning'
                "warmwasser_anteil_live_prozent": warmwasser_anteil_prozent
            },
            "energy_comparison": self.get_energy_comparison()
        }

    def get_energy_comparison(self) -> list[dict]:
        """Simuliert den Verbrauch und die Kosten einer virtuellen Wärmepumpe."""
        rows = self._get_aggregated_data("%Y-%m", limit=12)
        comparison_data = []

        gas_wirkungsgrad = 0.90
        waermepumpen_jaz = 3.5

        for r in rows:
            jahr = r.get("jahr") or "2026"
            gas_m3 = r.get("gas") or 0.0

            gas_kwh_roh = gas_m3 * 10.46
            benoetigte_waerme_kwh = gas_kwh_roh * gas_wirkungsgrad

            # Ermittelt die dynamischen Tarife aus den Settings
            gas_preis_kwh = float(self.gaspreise.get(jahr) or 0.12)
            strom_preis_kwh = float(self.strompreise.get(jahr) or 0.24)

            gas_kosten_euro = round(gas_kwh_roh * gas_preis_kwh, 2)
            wp_strom_bedarf_kwh = round(benoetigte_waerme_kwh / waermepumpen_jaz, 2)
            wp_kosten_euro = round(wp_strom_bedarf_kwh * strom_preis_kwh, 2)
            ersparnis_euro = round(gas_kosten_euro - wp_kosten_euro, 2)

            comparison_data.append({
                "monat": r.get("zeitraum"),
                "gas_kwh": round(gas_kwh_roh, 2),
                "gas_kosten_euro": gas_kosten_euro,
                "wp_strom_kwh": wp_strom_bedarf_kwh,
                "wp_kosten_euro": wp_kosten_euro,
                "ersparnis_euro": max(ersparnis_euro, 0.0)
            })
        return comparison_data
