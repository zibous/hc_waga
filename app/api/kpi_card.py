import logging
from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse
from core.app_conf import settings
from core.costs import CostConfig
from services.analysis import ConsumptionService

logger = logging.getLogger("MeterReader.API")
router = APIRouter()

def get_consumption_service():
    costs_path = settings.data_dir / "costs.yaml"
    return ConsumptionService(
        db_file=settings.db_file,
        state_file=settings.state_file,
        wasserpreise=settings.WASSERPREISE,
        gaspreise=settings.GASPREISE,
        costs_config=CostConfig(costs_path)
    )

@router.get("/api/kpicard", response_class=HTMLResponse)
def get_consumption_range_card(
    request: Request,
    service: ConsumptionService = Depends(get_consumption_service)
):
    try:
        data = service.load_all()
        templates = request.app.state.templates

        return templates.TemplateResponse(
            request=request,
            name="kpi_card.html",
            context={"data": data}
        )
    except Exception as e:
        logger.error(f"Fehler beim Rendern der KPI-Karte: {e}")
        return HTMLResponse(
            content="<div class='card' style='border-color:var(--accent); padding:24px;'>⚠️ Datenfehler</div>",
            status_code=500
        )
