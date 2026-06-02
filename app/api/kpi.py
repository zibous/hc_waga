# app/api/kpi.py
"""KPI-Endpoint für das Übersichts-Dashboard."""

import logging
from fastapi import APIRouter, Depends
from schemas.kpi import KpiResponse
from services.kpi_service import KpiService

logger = logging.getLogger("MeterReader.API")
router = APIRouter()


def get_kpi_service():
    return KpiService()


@router.get("/api/kpidata", response_model=KpiResponse, response_model_exclude_none=True)
def get_kpi_data(service: KpiService = Depends(get_kpi_service)):
    """Liefert KPI-Daten für das zentrale Übersichts-Dashboard."""
    return service.get_kpis()
