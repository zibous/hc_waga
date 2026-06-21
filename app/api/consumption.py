# app/api/consumption.py
import logging
from fastapi import APIRouter, Depends, Query
from core.app_conf import settings
from core.costs import CostConfig
from services.analysis import ConsumptionService
from schemas.dashboard import RangeFilterResponseSchema

logger = logging.getLogger("MeterReader.API")
router = APIRouter()

# Singleton CostConfig
_cost_config = None

def _get_cost_config() -> CostConfig:
    global _cost_config
    if _cost_config is None:
        costs_path = settings.data_dir / "costs.yaml"
        _cost_config = CostConfig(costs_path)
    return _cost_config

# 🔧 ZENTRALE DEPENDENCY INJECTION (Vollkommen dynamisch)
def get_consumption_service():
    return ConsumptionService(
        db_file=settings.db_file,
        state_file=settings.state_file,
        wasserpreise=settings.WASSERPREISE,
        gaspreise=settings.GASPREISE,
        costs_config=_get_cost_config()
    )

@router.get("/api/v1/consumption/range", response_model=RangeFilterResponseSchema)
def get_consumption_range_api(
    start: str = Query(None, description="Startdatum (YYYY-MM-DD)"),
    end: str = Query(None, description="Enddatum (YYYY-MM-DD)"),
    service: ConsumptionService = Depends(get_consumption_service)
):
    """Liefert die vollaggregierten Daten basierend auf der automatischen Weiche."""
    return service.load_all(start=start, end=end)
