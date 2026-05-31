# app/services/repository.py
import sqlite3
import logging

logger = logging.getLogger("MeterReader.RangeRepository")

class RangeConsumptionRepository:
    def __init__(self, db_file: str):
        """Kapselt ausschließlich die Datenbank-Lesezugriffe für den Zeitraumfilter und das Dashboard."""
        self.db_file = db_file

    def get_raw_range_data(self, start_date: str, end_date: str, sql_format: str) -> list[dict]:
        """Führt die stündliche (LAG) oder tägliche SQL-Abfrage auf der View aus."""
        start_full = f"{start_date} 00:00:00"
        end_full = f"{end_date} 23:59:59"

        try:
            with sqlite3.connect(self.db_file) as conn:
                conn.row_factory = sqlite3.Row
                cur = conn.cursor()

                if "%H:00" in sql_format:
                    cur.execute("""
                        WITH hourly_raw AS (
                            SELECT
                                strftime('%Y', zeit) AS j,
                                strftime('%Y-%m-%d %H:00', zeit) AS zr,
                                MAX(wasser) AS w,
                                MAX(gas) AS g,
                                MAX(warmwasser) AS ww
                            FROM dashboard_verbrauch
                            WHERE zeit BETWEEN ? AND ?
                            GROUP BY zr
                        )
                        SELECT
                            j AS jahr,
                            zr AS zeitraum,
                            MAX(round(w - LAG(w, 1, w) OVER (ORDER BY zr), 3), 0.0) AS wasser,
                            MAX(round(g - LAG(g, 1, g) OVER (ORDER BY zr), 3), 0.0) AS gas,
                            MAX(round(ww - LAG(ww, 1, ww) OVER (ORDER BY zr), 3), 0.0) AS warmwasser
                        FROM hourly_raw
                        ORDER BY zeitraum ASC
                    """, (start_full, end_full))
                else:
                    cur.execute("""
                        SELECT
                            strftime('%Y', zeit) AS jahr,
                            date(zeit) AS zeitraum,
                            (MAX(wasser) - MIN(wasser)) AS wasser,
                            (MAX(gas) - MIN(gas)) AS gas,
                            (MAX(warmwasser) - MIN(warmwasser)) AS warmwasser
                        FROM dashboard_verbrauch
                        WHERE zeit BETWEEN ? AND ?
                        GROUP BY zeitraum
                        ORDER BY zeitraum ASC
                    """, (start_full, end_full))

                return [dict(row) for row in cur.fetchall()]

        except sqlite3.Error as e:
            logger.error(f"Produktions-Fehler bei SQL-Range-Abfrage: {e}")
            return []

    def get_aggregated_raw(self, date_format: str, limit: int = 12) -> list[dict]:
        """Holt aggregierte Verbrauchssummen für Woche, Monat, Jahr aus der View."""
        try:
            with sqlite3.connect(self.db_file) as conn:
                conn.row_factory = sqlite3.Row
                cur = conn.cursor()
                cur.execute(f"""
                    SELECT
                        strftime('%Y', zeit) AS jahr,
                        strftime('{date_format}', zeit) AS zeitraum,
                        SUM(wasser) AS wasser,
                        SUM(gas) AS gas,
                        SUM(warmwasser) AS warmwasser,
                        COUNT(DISTINCT strftime('%Y-%m-%d', zeit)) AS anzahl_tage
                    FROM dashboard_verbrauch
                    GROUP BY zeitraum
                    ORDER BY zeitraum DESC
                    LIMIT ?
                """, (limit,))
                return [dict(row) for row in cur.fetchall()]
        except sqlite3.Error as e:
            logger.error(f"DB Fehler bei Aggregation Raw ({date_format}): {e}")
            return []

    def get_historical_raw(self, limit: int = 72) -> list[dict]:
        """Holt die letzten Stundendaten für die 72h-Historie und Leckage-Erkennung."""
        try:
            with sqlite3.connect(self.db_file) as conn:
                conn.row_factory = sqlite3.Row
                cur = conn.cursor()
                cur.execute("""
                    SELECT zeit, wasser, gas, warmwasser, strftime('%Y', timestamp) as jahr
                    FROM dashboard_verbrauch
                    ORDER BY timestamp DESC
                    LIMIT ?
                """, (limit,))
                return [dict(row) for row in reversed(cur.fetchall())]
        except sqlite3.Error as e:
            logger.error(f"DB Fehler bei get_historical_raw: {e}")
            return []
