# app/api/meter_closing.py
"""API-Endpoint für Monatsabschluss-Zählerstände."""

import sqlite3
import logging
from fastapi import APIRouter, Query
from core.app_conf import settings

logger = logging.getLogger("MeterReader.API")
router = APIRouter()


@router.get("/api/v1/meter/closing")
def get_meter_closings(months: int = Query(default=6, description="Anzahl Monate zurück")):
    """Liefert die letzten Zählerstände am Monatsende."""
    try:
        db_path = settings.db_file
        logger.info(f"Meter closing: reading from {db_path}, months={months}")

        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row

        # Schritt 1: Alle verfügbaren Monate ermitteln
        monate = conn.execute("""
            SELECT DISTINCT strftime('%Y-%m', datetime(timestamp, 'unixepoch', 'localtime')) AS monat
            FROM meter_logs
            ORDER BY monat DESC
            LIMIT ?
        """, (months,)).fetchall()

        closings = []
        for row in monate:
            monat = row["monat"]

            # Schritt 2: Pro Monat den letzten Zählerstand pro Meter holen
            wasser = conn.execute("""
                SELECT total, datetime(timestamp, 'unixepoch', 'localtime') AS ts
                FROM meter_logs
                WHERE meter_id = 1
                  AND strftime('%Y-%m', datetime(timestamp, 'unixepoch', 'localtime')) = ?
                ORDER BY timestamp DESC LIMIT 1
            """, (monat,)).fetchone()

            gas = conn.execute("""
                SELECT total FROM meter_logs
                WHERE meter_id = 2
                  AND strftime('%Y-%m', datetime(timestamp, 'unixepoch', 'localtime')) = ?
                ORDER BY timestamp DESC LIMIT 1
            """, (monat,)).fetchone()

            warmwasser = conn.execute("""
                SELECT total FROM meter_logs
                WHERE meter_id = 3
                  AND strftime('%Y-%m', datetime(timestamp, 'unixepoch', 'localtime')) = ?
                ORDER BY timestamp DESC LIMIT 1
            """, (monat,)).fetchone()

            closings.append({
                "monat": monat,
                "wasser_m3": wasser["total"] if wasser else None,
                "gas_m3": gas["total"] if gas else None,
                "warmwasser_m3": warmwasser["total"] if warmwasser else None,
                "letzte_ablesung": wasser["ts"] if wasser else None,
            })

        conn.close()
        logger.info(f"Meter closing: found {len(closings)} months")
        return {"closings": closings, "months_requested": months}

    except Exception as e:
        logger.error(f"Meter closing error: {e}", exc_info=True)
        return {"closings": [], "error": str(e)}
