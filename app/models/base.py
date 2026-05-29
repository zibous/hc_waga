from dataclasses import dataclass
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
        cls, data: dict, url: str, last_reading: Optional[Any] = None
    ) -> "MeterReading":
        """Wird von den Kindklassen für ihr spezifisches Parsing überschrieben."""
        raise NotImplementedError
