# app/api/consumption.py
import logging
from fastapi import APIRouter, Depends, Query
from core.app_config import settings
from services.repository import RangeConsumptionRepository
from services.analysis import DashboardAnalysisService
from schemas.dashboard import DashboardResponseSchema, RangeFilterResponseSchema

logger = logging.getLogger("MeterReader.API")

router = APIRouter()

def get_analysis_service():
    repo = RangeConsumptionRepository(db_file=settings.db_file)
    return DashboardAnalysisService(
        repo=repo,
        state_file=settings.state_file,
        wasserpreise=settings.WASSERPREISE,
        gaspreise=settings.GASPREISE
    )

@router.get("/api/v1/consumption", response_model=DashboardResponseSchema)
def get_consumption_api(service: DashboardAnalysisService = Depends(get_analysis_service)):
    """Liefert alle validierten Live-Daten sowie historische Tabellenanalysen."""
    return service.get_full_dashboard_data()

@router.get("/api/v1/consumption/range", response_model=RangeFilterResponseSchema)
def get_consumption_range_api(start: str, end: str, service: DashboardAnalysisService = Depends(get_analysis_service)):
    """Berechnet exakt den tagesbasierten Verlauf und die Gesamtsummen für einen Zeitraum."""
    return service.get_consumption_for_range(start, end)
