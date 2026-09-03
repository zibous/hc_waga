# -*- coding: utf-8 -*-
"""
hc_waga — Medien-Zähler Dashboard (Wasser, Gas, Warmwasser).

Copyright © 2026 Peter. All rights reserved.

THIS SOFTWARE IS PROPRIETARY AND CONFIDENTIAL.
No part of this software may be reproduced, distributed, or transmitted
in any form or by any means without prior written permission.

"""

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

logger = logging.getLogger("MeterReader.Dashboard")

# Frontend-Pfad (lokal oder Docker)
project_root = Path(__file__).resolve().parent.parent
local_frontend = project_root / "frontend"
docker_frontend = Path("/app/app/frontend")
BASE_DIR = local_frontend if local_frontend.exists() else docker_frontend

stop_event = threading.Event()


def reader_thread():
    """Reader-Thread Wrapper mit Error-Webhook."""
    try:
        reader_main(stop_event)
    except Exception as e:
        logger.error(f"Reader-Thread abgestürzt: {e}", exc_info=True)
        from core.webhook import notify_ha
        notify_ha("error", message=f"Reader-Thread abgestürzt: {e}", severity="critical")
    logger.info("Reader stopped")


# =================================================================
# LIFESPAN
# =================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    from core.webhook import notify_ha, WebhookPublisher
    from services.webhook_builder import build_heartbeat, build_daily, build_monthly

    logger.info("🎬 Start Reader...")
    notify_ha("app_start")

    # Reader-Thread starten
    loop = asyncio.get_event_loop()
    task = loop.run_in_executor(None, reader_thread)

    # Warten bis Reader den State geladen hat
    await asyncio.sleep(5)

    # Webhook Publisher
    webhook_publisher = WebhookPublisher(
        build_heartbeat=build_heartbeat,
        build_daily=build_daily,
        build_monthly=build_monthly,
    )
    webhook_publisher.start()

    yield

    # Shutdown
    logger.info("🛑 Shutdown...")
    webhook_publisher.stop()
    notify_ha("app_stop")
    stop_event.set()
    await asyncio.wrap_future(task)
    logger.info("Reader sauber gestoppt.")


# =================================================================
# FastAPI App
# =================================================================
app = FastAPI(title=f"{settings.APP_NAME}", version=settings.APP_VERSION, lifespan=lifespan)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.endswith((".html", ".js", ".css")):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


# Static + Templates
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Routes
from api.consumption import router as consumption_router
from api.kpi_card import router as kpicard_router
from api.kpi import router as kpi_router
from api.meter_closing import router as meter_closing_router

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
        "last_cycle": getattr(reader_main_module, "last_cycle_timestamp", None),
    }
