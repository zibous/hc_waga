# -*- coding: utf-8 -*-
"""Webhook KPI Builder für hc_waga."""

from schemas.webhook_data import HeartbeatKPI, DailySummary, MonthlySummary
from worker import reader_main as reader_main_module


def build_heartbeat() -> HeartbeatKPI:
    """Baut HeartbeatKPI aus dem aktuellen Meter-State."""
    state = reader_main_module.meter_state
    wasser = state.get("WASSER")
    gas = state.get("GAS")
    warmwasser = state.get("WARMWASSER")
    return HeartbeatKPI(
        wasser_total_m3=round(wasser.total, 3) if wasser else 0.0,
        gas_total_m3=round(gas.total, 3) if gas else 0.0,
        warmwasser_total_m3=round(warmwasser.total, 3) if warmwasser else 0.0,
        wasser_current_m3=round(wasser.current, 3) if wasser else 0.0,
        gas_current_m3=round(gas.current, 3) if gas else 0.0,
        warmwasser_current_m3=round(warmwasser.current, 3) if warmwasser else 0.0,
        wasserzaehler_online=wasser is not None and wasser.total > 0,
        gaszaehler_online=gas is not None and gas.total > 0,
        warmwasserzaehler_online=warmwasser is not None and warmwasser.total > 0,
    )


def build_daily() -> DailySummary:
    """Baut DailySummary bei Tageswechsel."""
    state = reader_main_module.meter_state
    wasser = state.get("WASSER")
    gas = state.get("GAS")
    warmwasser = state.get("WARMWASSER")
    return DailySummary(
        wasser_m3=round(wasser.current, 3) if wasser else 0.0,
        gas_m3=round(gas.current, 3) if gas else 0.0,
        warmwasser_m3=round(warmwasser.current, 3) if warmwasser else 0.0,
    )


def build_monthly() -> MonthlySummary:
    """Baut MonthlySummary bei Monatswechsel."""
    state = reader_main_module.meter_state
    wasser = state.get("WASSER")
    gas = state.get("GAS")
    warmwasser = state.get("WARMWASSER")
    return MonthlySummary(
        wasser_m3=round(wasser.total, 3) if wasser else 0.0,
        gas_m3=round(gas.total, 3) if gas else 0.0,
        warmwasser_m3=round(warmwasser.total, 3) if warmwasser else 0.0,
    )
