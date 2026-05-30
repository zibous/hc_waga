import sqlite3
import logging
import asyncio
import json
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware
from core.app_config import settings
from main import main as reader_main

logger = logging.getLogger("MeterReader.Dashboard")

DB_FILE = settings.db_file
STATE_FILE = Path(settings.state_file)  # 🔧 KORREKTUR: Jetzt ein echtes Path-Objekt!

# 🔧 LIFESPAN-STEUERUNG: Startet den Reader parallel im Hintergrund
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🎬 Starte ESP32-MeterReader als Hintergrund-Task...")
    loop = asyncio.get_event_loop()
    reader_task = loop.run_in_executor(None, reader_main)

    yield  # Hier läuft das FastAPI Dashboard, bis der Server gestoppt wird
    logger.info("🛑 Dashboard-Server wird beendet. Bereinige SQLite WAL-Dateien...")

    try:
        with sqlite3.connect(DB_FILE) as conn:
            # Erzwingt das Schreiben aller WAL-Inhalte in die Hauptdatei und schließt sauber
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        logger.info("🧹 WAL-Dateien erfolgreich aufgeräumt.")
    except sqlite3.Error as e:
        logger.error(f"Fehler beim Bereinigen der WAL-Dateien: {e}")


# FastAPI-Initialisierung mit Lifespan-Event
app = FastAPI(
    title=f"{settings.friendly_name} Medien-Dashboard",
    version="1.1.0",
    lifespan=lifespan
)

# Middleware für CORS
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

# Statische Dateien und Templates registrieren
BASE_DIR = Path(__file__).resolve().parent
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

def get_db_data():
    """Liest die aggregierten Dashboard-Daten direkt aus der SQLite-View."""
    try:
        with sqlite3.connect(DB_FILE) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT zeit, wasser, gas, warmwasser
                FROM dashboard_verbrauch
                ORDER BY timestamp DESC
                LIMIT 48
            """
            )
            rows = cursor.fetchall()
            return [dict(row) for row in reversed(rows)]
    except sqlite3.Error as e:
        logger.error(f"Dashboard-Datenbankfehler: {e}")
        return []


@app.get("/", response_class=HTMLResponse)
async def read_dashboard(request: Request):
    """Rendert die Hauptseite."""
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/api/v1/consumption")
async def get_consumption_api():
    """API-Endpunkt liefert historische Stundenwerte UND den aktuellen Live-Verbrauch."""
    # 1. Historische Stundenwerte aus SQLite holen
    historische_daten = get_db_data()

    # Standard-Fallback, falls die JSON-Datei noch nicht existiert
    live_wasser = 0.0
    live_gas = 0.0
    live_warmwasser = 0.0

    if STATE_FILE.exists():
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                state_data = json.load(f)
                # Holt den 'current'-Wert über die GROSSGESCHRIEBENEN Keys Ihrer Pydantic-Config
                live_wasser = state_data.get("WASSER", {}).get("current", 0.0)
                live_gas = state_data.get("GAS", {}).get("current", 0.0)
                live_warmwasser = state_data.get("WARMWASSER", {}).get("current", 0.0)
                # Log zur Verifizierung im Terminal
                logger.info(f"API-Live-Fetch -> Wasser: {live_wasser}, Gas: {live_gas}, Warmwasser: {live_warmwasser}")

        except Exception as e:
            logger.error(f"Fehler beim Lesen der Live-Zustandsdatei: {e}")

    return {
        "status": "success",
        "database_count": len(historische_daten),
        "database_history": historische_daten,
        "live_current": {
            "wasser": float(live_wasser),
            "gas": float(live_gas),
            "warmwasser": float(live_warmwasser)
        }
    }
