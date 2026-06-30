# app/services/kpi_service.py
"""KPI-Service für hc_waga – liefert Übersichtsdaten für das zentrale Dashboard."""

import logging
from datetime import datetime, timedelta

from core.app_conf import settings
from schemas.kpi import KpiHero, KpiIndicator, KpiMetric, KpiResponse
from services.analysis import ConsumptionService

logger = logging.getLogger("MeterReader.KPI")

# Deutsche Monatsnamen ohne Locale-Abhängigkeit
_MONATE = {
    1: "Januar", 2: "Februar", 3: "März", 4: "April",
    5: "Mai", 6: "Juni", 7: "Juli", 8: "August",
    9: "September", 10: "Oktober", 11: "November", 12: "Dezember",
}


class KpiService:
    """Aggregiert KPI-Daten aus dem ConsumptionService."""

    def __init__(self):
        from core.costs import CostConfig
        costs_path = settings.data_dir / "costs.yaml"
        self._service = ConsumptionService(
            db_file=settings.db_file,
            state_file=settings.state_file,
            wasserpreise=settings.WASSERPREISE,
            gaspreise=settings.GASPREISE,
            costs_config=CostConfig(costs_path),
        )

    def get_kpis(self) -> KpiResponse:
        now = datetime.now()
        year = str(now.year)
        month_start = now.replace(day=1).strftime("%Y-%m-%d")
        today = now.strftime("%Y-%m-%d")

        # Monatsdaten für Hero-Wert
        rows = self._service.load_period_auto(start=month_start, end=today)
        total_wasser = sum(r["wasser"] for r in rows) if rows else 0.0
        total_gas = sum(r["gas"] for r in rows) if rows else 0.0

        # Sparkline: Tagesverbrauch der letzten 7 Tage (Wasser, Warmwasser, Gas)
        week_start = (now - timedelta(days=6)).strftime("%Y-%m-%d")
        week_rows = self._service.load_period_auto(start=week_start, end=today)

        wasser_days = [round(r["wasser"], 3) for r in week_rows] if week_rows else []
        warmwasser_days = [round(r.get("warmwasser", 0), 3) for r in week_rows] if week_rows else []
        gas_days = [round(r["gas"], 3) for r in week_rows] if week_rows else []

        # Vormonat für Trend-Berechnung
        prev_month_end = now.replace(day=1) - timedelta(days=1)
        prev_month_start = prev_month_end.replace(day=1).strftime("%Y-%m-%d")
        prev_rows = self._service.load_period_auto(
            start=prev_month_start,
            end=prev_month_end.strftime("%Y-%m-%d"),
        )
        prev_wasser = sum(r["wasser"] for r in prev_rows) if prev_rows else 0.0

        # Trend (% Veränderung zum Vormonat, tageskorrigiert)
        days_this_month = now.day
        days_prev_month = prev_month_end.day
        trend_pct = None
        if prev_wasser > 0 and days_prev_month > 0:
            daily_avg_prev = prev_wasser / days_prev_month
            daily_avg_current = total_wasser / max(days_this_month, 1)
            trend_pct = round(
                (daily_avg_current - daily_avg_prev) / daily_avg_prev * 100, 1
            )

        # Kosten
        costs = self._service.compute_costs(rows, year) if rows else {}
        kosten_total = round(
            costs.get("kosten_wasser", 0) + costs.get("kosten_gas", 0), 2
        )

        # Live-Daten für Status-Check
        live = self._service.load_live_from_file()
        status = "ok" if live else "error"

        monat_name = _MONATE.get(now.month, str(now.month))

        return KpiResponse(
            app_id=settings.KPI_APP_ID,
            app_name=settings.KPI_APP_NAME,
            icon=settings.KPI_ICON,
            url=settings.KPI_URL,
            status=status,
            ts=now.isoformat(timespec="seconds"),
            hero=KpiHero(
                value=round(total_wasser, 2),
                unit="m³",
                label=f"Gas {round(total_gas, 1)} kWh · Kosten {kosten_total} €",
            ),
            detail=f"Monat {monat_name} {now.year}",
            indicator=KpiIndicator(
                type="groupbars",
                series=[
                    {"label": "Wasser", "values": wasser_days, "color": "#22d3ee"},
                    {"label": "Warmwasser", "values": warmwasser_days, "color": "#f43f5e"},
                    {"label": "Gas", "values": gas_days, "color": "#f97316"},
                ],
                trend_pct=trend_pct,
            ),
            metrics=[
                KpiMetric(label="Gas", value=round(total_gas, 1), unit="kWh"),
                KpiMetric(label="Kosten", value=kosten_total, unit="€"),
                KpiMetric(label="Ø/Tag", value=round(total_wasser / max(days_this_month, 1), 2), unit="m³"),
            ],
        )
