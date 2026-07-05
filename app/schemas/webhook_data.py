# -*- coding: utf-8 -*-
"""Webhook-Schemas für hc_waga – definieren welche Felder an HA gesendet werden."""

from pydantic import BaseModel


class HeartbeatKPI(BaseModel):
    """KPI-Daten im Heartbeat (alle 60s)."""
    wasser_total_m3: float = 0.0
    gas_total_m3: float = 0.0
    warmwasser_total_m3: float = 0.0
    wasser_current_m3: float = 0.0
    gas_current_m3: float = 0.0
    warmwasser_current_m3: float = 0.0
    wasserzaehler_online: bool = False
    gaszaehler_online: bool = False
    warmwasserzaehler_online: bool = False


class DailySummary(BaseModel):
    """Zusammenfassung bei Tageswechsel."""
    wasser_m3: float = 0.0
    gas_m3: float = 0.0
    warmwasser_m3: float = 0.0


class MonthlySummary(BaseModel):
    """Zusammenfassung bei Monatswechsel."""
    wasser_m3: float = 0.0
    gas_m3: float = 0.0
    warmwasser_m3: float = 0.0
