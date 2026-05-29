from dataclasses import dataclass
from typing import Optional
from models.base import MeterReading


@dataclass
class GasmeterReadings(MeterReading):
    # Maximal plausibler Verbrauch in m³ pro Abfrageintervall (z. B. 1 m³ für Heizung)
    MAX_PLAUSIBLE_DELTA = 1.0

    @classmethod
    def from_json(
        cls, data: dict, url: str, last_reading: Optional["GasmeterReadings"] = None
    ) -> "GasmeterReadings":
        raw_value = data["value"]
        parts = [part.strip() for part in raw_value.split("|")]

        current_total = float(parts[0])
        calculated_current = 0.0
        saved_last_reading = last_reading

        if last_reading and last_reading.total is not None:
            delta = current_total - last_reading.total

            # Absicherung: Wert muss größer 0 sein und unter dem Max-Spike-Limit liegen
            if 0 <= delta <= cls.MAX_PLAUSIBLE_DELTA:
                calculated_current = delta
            else:
                # Spike oder Reset erkannt!
                # Wir verwerfen das last_reading, damit beim nächsten Durchlauf neu aufgesetzt wird
                saved_last_reading = None

        return cls(
            timestamp=parts[2],
            total=current_total,
            current=calculated_current,
            dataurl=url,
            last_total=saved_last_reading.total if saved_last_reading else None,
            last_reading=saved_last_reading,
        )
