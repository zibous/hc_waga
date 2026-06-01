import json
from consumption_service import ConsumptionService

service = ConsumptionService(
    db_file="/dockerapps/apps_v2/hc_waga/app/data/meter_history.db",
    state_file="/dockerapps/apps_v2/hc_waga/app/data/meter_state.json"
)

# rows = service.load_period_auto()
# series = service.build_series(rows)
# kpi = service.compute_kpi(rows)

result = service.load_all()
with open("verbrauch.json", "w") as f:
    json.dump(result, f, indent=2)
