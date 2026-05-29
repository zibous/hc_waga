from dataclasses import dataclass
from datetime import datetime
from typing import Optional
from models.base import MeterReading


@dataclass
class WarmwatermeterReadings(MeterReading):
    MAX_PLAUSIBLE_DELTA = 0.1  # Max 100 Liter pro Intervall

    @classmethod
    def from_json(
        cls, data: dict, url: str, last_reading: Optional["WarmwatermeterReadings"] = None
    ) -> "WarmwatermeterReadings":
        # Extrahiert den rohen Float direkt aus der Antwort
        current_total = float(data["value"])
        calculated_current = 0.0
        saved_last_reading = last_reading

        if last_reading and last_reading.total is not None:
            delta = current_total - last_reading.total

            if 0 <= delta <= cls.MAX_PLAUSIBLE_DELTA:
                calculated_current = delta
            else:
                saved_last_reading = None

        timestamp_str = datetime.now().isoformat()

        return cls(
            timestamp=timestamp_str,
            total=current_total,
            current=calculated_current,
            dataurl=url,
            last_total=saved_last_reading.total if saved_last_reading else None,
            last_reading=saved_last_reading,
        )
