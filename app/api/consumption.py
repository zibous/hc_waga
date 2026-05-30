import sqlite3
import json
import logging
from pathlib import Path
from fastapi import APIRouter

from core.app_config import settings

logger = logging.getLogger("MeterReader.API")

router = APIRouter()

DB_FILE = settings.db_file
STATE_FILE = Path(settings.state_file)


# --------------------------------------------------
# DB ACCESS
# --------------------------------------------------
def get_db_data():
    try:
        with sqlite3.connect(DB_FILE) as conn:
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()

            cur.execute("""
                SELECT zeit, wasser, gas, warmwasser
                FROM dashboard_verbrauch
                ORDER BY timestamp DESC
                LIMIT 72
            """)

            rows = [dict(r) for r in reversed(cur.fetchall())]

            # Kaltwasser berechnen: wasser - warmwasser (niemals negativ)
            for r in rows:
                wasser = r.get("wasser", 0.0) or 0.0
                warmwasser = r.get("warmwasser", 0.0) or 0.0
                r["kaltwasser"] = max(wasser - warmwasser, 0.0)

            return rows

    except sqlite3.Error as e:
        logger.error(f"DB error: {e}")
        return []


# --------------------------------------------------
# STATE ACCESS
# --------------------------------------------------
def get_live_data():
    if not STATE_FILE.exists():
        return {
            "wasser": 0.0,
            "warmwasser": 0.0,
            "kaltwasser": 0.0,
            "gas": 0.0
        }

    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)

        wasser = data.get("WASSER", {}).get("current", 0.0)
        warmwasser = data.get("WARMWASSER", {}).get("current", 0.0)
        gas = data.get("GAS", {}).get("current", 0.0)

        # Kaltwasser = Wasser - Warmwasser (niemals negativ)
        kaltwasser = max(wasser - warmwasser, 0.0)

        return {
            "wasser": wasser,
            "warmwasser": warmwasser,
            "kaltwasser": kaltwasser,
            "gas": gas
        }

    except Exception as e:
        logger.error(f"State error: {e}")
        return {
            "wasser": 0.0,
            "warmwasser": 0.0,
            "kaltwasser": 0.0,
            "gas": 0.0
        }


# --------------------------------------------------
# API ENDPOINT
# --------------------------------------------------
@router.get("/api/v1/consumption")
async def get_consumption_api():
    history = get_db_data()
    live = get_live_data()

    return {
        "status": "success",
        "database_count": len(history),
        "database_history": history,
        "live_current": live
    }