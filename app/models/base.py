from dataclasses import dataclass
from datetime import datetime
from typing import Optional, Any


@dataclass
class MeterReading:
    timestamp: str
    total: float
    current: float
    dataurl: str
    last_total: Optional[float] = None
    last_reading: Optional[Any] = None

    @classmethod
    def from_json(
        cls, data: dict, meter_config: dict, last_reading: Optional[Any] = None
    ) -> "MeterReading":
        """Allgemeines Parsing für alle Medien basierend auf der meters_config."""

        url = meter_config["url"]
        max_delta = meter_config["max_delta"]
        factor = meter_config["m3factor"]

        # 1. Rohwert aus dem ESPHome-JSON extrahieren
        raw_value = float(data["value"])

        # 2. Faktor anwenden (z.B. Gas * 10.46 für kWh, Wasser * 0.001) und runden
        current_total = round(raw_value * factor, 3)

        calculated_current = 0.0
        saved_last_reading = last_reading

        if last_reading and last_reading.total is not None:
            # Delta-Berechnung mit den bereits faktorisierten Werten
            delta = round(current_total - last_reading.total, 3)

            # Plausibilitätsprüfung mit dem dynamischen max_delta aus der Konfiguration
            if 0 <= delta <= max_delta:
                calculated_current = delta
            else:
                # Plausibilitätsfehler (z. B. Geräteneustart): Letzten Stand verwerfen
                saved_last_reading = None

        timestamp_str = datetime.now().isoformat()
        # timestamp_str = datetime.utcnow().isoformat()

        # cls() erstellt automatisch die richtige Kindklasse (Gas, Wasser oder Warmwasser)
        return cls(
            timestamp=timestamp_str,
            total=current_total,
            current=calculated_current,
            dataurl=url,
            last_total=saved_last_reading.total if saved_last_reading else None,
            last_reading=saved_last_reading,
        )
