# app/schemas/dashboard.py
from pydantic import BaseModel

# 1. Zuerst die Basis-Strukturen definieren
class LiveDataSchema(BaseModel):
    wasser: float
    warmwasser: float
    kaltwasser: float
    gas: float
    stand_wasser_gesamt: float
    stand_warmwasser_gesamt: float
    stand_kaltwasser_gesamt: float
    stand_gas_gesamt: float

class HistoryRowSchema(BaseModel):
    zeit: str
    wasser: float
    gas: float
    warmwasser: float
    kaltwasser: float
    kosten_wasser_euro: float
    kosten_gas_euro: float
    kosten_gesamt_euro: float

class AggregatedRowSchema(BaseModel):
    zeitraum: str
    wasser: float
    gas: float
    warmwasser: float
    kaltwasser: float
    kosten_wasser_euro: float
    kosten_gas_euro: float
    kosten_gesamt_euro: float
    avg_daily_wasser: float
    avg_daily_gas: float
    avg_daily_warmwasser: float
    avg_daily_kaltwasser: float
    avg_daily_kosten_euro: float

class EnergyComparisonSchema(BaseModel):
    monat: str
    gas_kwh: float
    gas_kosten_euro: float
    wp_strom_kwh: float
    wp_kosten_euro: float
    ersparnis_euro: float

class InsightsSchema(BaseModel):
    gas_vormonats_vergleich_prozent: float
    warnung_wasser_leck: bool
    warmwasser_anteil_live_prozent: float


# 2. Das Haupt-Response-Schema ganz unten (nutzt alle obigen Klassen)
class DashboardResponseSchema(BaseModel):
    live: LiveDataSchema
    historical_72h: list[HistoryRowSchema]
    weekly: list[AggregatedRowSchema]
    monthly: list[AggregatedRowSchema]
    yearly: list[AggregatedRowSchema]
    insights: InsightsSchema
    energy_comparison: list[EnergyComparisonSchema]  # 💡 Jetzt vollzählig!


class RangeFilterResponseSchema(BaseModel):
    verlauf: list[AggregatedRowSchema]  # Validiert die Liste der einzelnen Tage
    gesamt: AggregatedRowSchema         # Validiert die Gesamtsummen-Kachel
