# app/api/consumption.py
import logging
from fastapi import APIRouter, Depends, Query
from core.app_config import settings
from services.analysis import ConsumptionService
from schemas.dashboard import RangeFilterResponseSchema

logger = logging.getLogger("MeterReader.API")
router = APIRouter()

# 🔧 ZENTRALE DEPENDENCY INJECTION (Vollkommen dynamisch)
def get_consumption_service():
    return ConsumptionService(
        db_file=settings.db_file,        # Nutzt: meter_history.db
        state_file=settings.state_file,  # Nutzt: meter_state.json
        wasserpreise=settings.WASSERPREISE,  # Übergibt das komplette Dict
        gaspreise=settings.GASPREISE         # Übergibt das komplette Dict
    )

@router.get("/api/v1/consumption/range", response_model=RangeFilterResponseSchema)
def get_consumption_range_api(
    start: str = Query(None, description="Startdatum (YYYY-MM-DD)"),
    end: str = Query(None, description="Enddatum (YYYY-MM-DD)"),
    service: ConsumptionService = Depends(get_consumption_service)
):
    """Liefert die vollaggregierten Daten basierend auf der automatischen Weiche."""
    return service.load_all(start=start, end=end)
