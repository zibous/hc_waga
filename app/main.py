import threading
import logging
import asyncio
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware

from core.app_conf import settings
from worker import reader_main as reader_main_module
from worker.reader_main import main as reader_main

from api.consumption import router as consumption_router
from api.kpi_card import router as kpicard_router
from api.kpi import router as kpi_router
from api.meter_closing import router as meter_closing_router

logger = logging.getLogger("MeterReader.Dashboard")

project_root = Path(__file__).resolve().parent.parent
local_frontend = project_root / "frontend"
docker_frontend = Path("/app/app/frontend")
BASE_DIR = local_frontend if local_frontend.exists() else docker_frontend

stop_event = threading.Event()


# --------------------------------------------------
# Reader-Thread Wrapper
# --------------------------------------------------
def reader_thread():
    try:
        reader_main(stop_event)
    except Exception as e:
        logger.error(f"Reader-Thread abgestürzt: {e}", exc_info=True)
    logger.info("Reader stopped")


# --------------------------------------------------
# LIFESPAN
# --------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🎬 Start Reader...")

    loop = asyncio.get_event_loop()
    task = loop.run_in_executor(None, reader_thread)

    yield  # App läuft

    logger.info("🛑 Shutdown gestartet...")
    stop_event.set()

    # Auf Thread warten
    await asyncio.wrap_future(task)

    logger.info("Reader sauber gestoppt.")


# --------------------------------------------------
# FASTAPI SETUP
# --------------------------------------------------
app = FastAPI(
    title=f"{settings.APP_NAME} Medien-Dashboard",
    version=settings.APP_VERSION,
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware gegen Browser-Caching
@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.endswith((".html", ".js", ".css")):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

app.state.templates = templates

# --------------------------------------------------
# ROUTES
# --------------------------------------------------
app.include_router(consumption_router)
app.include_router(kpicard_router)
app.include_router(kpi_router)
app.include_router(meter_closing_router)

@app.get("/", response_class=HTMLResponse)
async def dashboard(request: Request):
    return templates.TemplateResponse(name="index.html", request=request)

@app.get("/health/reader")
async def reader_health():
    return {
        "running": not stop_event.is_set(),
        "last_cycle": getattr(reader_main_module, "last_cycle_timestamp", None)
    }
