# app/schemas/dashboard.py
from pydantic import BaseModel

# ------------------------------------------------------------
# 1. Live-Daten (Zählerstände & aktuelle Raten)
# ------------------------------------------------------------
class LiveDataSchema(BaseModel):
    watermeter: float
    warmwasser: float
    gasmeter: float
    wasser_current: float
    warmwasser_current: float
    kaltwasser_current: float
    gas_current: float
    watermeter_ts: str
    warmwasser_ts: str
    gasmeter_ts: str

# ------------------------------------------------------------
# 2. Verlauf & Tabellen-Buckets (Stunden, Tage, Wochen, Monate)
# ------------------------------------------------------------
class AutoPeriodRowSchema(BaseModel):
    zeitraum: str
    wasser: float
    warmwasser: float
    kaltwasser: float
    gas: float
    kosten_wasser: float = 0.0
    kosten_gas: float = 0.0

# ------------------------------------------------------------
# 3. Statistiken (Mittelwerte & Trends)
# ------------------------------------------------------------
class StatsSchema(BaseModel):
    mean_wasser: float
    mean_warmwasser: float
    mean_kaltwasser: float
    mean_gas: float
    trend_wasser: float
    trend_warmwasser: float
    trend_kaltwasser: float
    trend_gas: float

# ------------------------------------------------------------
# 4. Kosten-Struktur
# ------------------------------------------------------------
class CostsSchema(BaseModel):
    kosten_wasser: float
    kosten_warmwasser: float
    kosten_gas: float

# ------------------------------------------------------------
# 5. KPI-Gesamtsummen-Block
# ------------------------------------------------------------
class KpiSchema(BaseModel):
    verbrauch_total_wasser: float
    verbrauch_total_warmwasser: float
    verbrauch_total_kaltwasser: float
    verbrauch_total_gas: float
    kosten: CostsSchema
    stats: StatsSchema

# ------------------------------------------------------------
# 6. Endpunkt-Antworten (Response-Schemas)
# ------------------------------------------------------------
class RangeFilterResponseSchema(BaseModel):
    """Validiert die neue, schlanke Ausgabe deines load_all() Endpunkts."""
    ts: str
    version: str
    live: LiveDataSchema
    verlauf: list[AutoPeriodRowSchema]
    kpi: KpiSchema
