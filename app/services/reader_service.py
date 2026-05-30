import logging
from typing import Dict, List, Optional
from models.base import MeterReading
from services.meter_service import fetch_meter
from services.storage import save_persisted_state

logger = logging.getLogger("MeterReader.Cycle")


def is_valid_url(url: Optional[str]) -> bool:
    """Prüft, ob die URL existiert und ein gültiges Schema besitzt."""
    if not url or not isinstance(url, str):
        return False
    # Entfernt eventuelle Leerzeichen
    url_stripped = url.strip()
    return url_stripped.startswith("http://") or url_stripped.startswith(
        "https://"
    )

def run_cycle(
    state: Dict[str, Optional[MeterReading]], meters_config: List[dict]
) -> None:
    """Führt einen einzelnen Abrufezyklus aus und überspringt ungültige URLs."""
    logger.info("Starte Abrufezyklus...")
    state_changed = False

    for meter in meters_config:

        name = meter["name"]
        url = meter.get("url", "")

        # 🔧 HIER DIE NEUE ABSICHERUNG:
        # Wenn die URL leer oder ungültig ist, holen wir NICHTS und springen zum nächsten Zähler
        if not is_valid_url(url):
            logger.warning(
                f"[{name:<11}] Übersprungen: URL ist leer oder ungültig ('{url}')."
            )
            continue

        # Abruf startet nur bei gültiger URL
        new_reading = fetch_meter(
            url=url,
            model_class=meter["model"],
            last_reading=state[name],
        )

        if new_reading:
            logger.info(
                f"[{name:<11}] Zeit: {new_reading.timestamp} | "
                f"Gesamt: {new_reading.total:.3f} m³ | "
                f"Verbrauch: {new_reading.current:.3f} m³"
            )
            # Begrenzung der Historie
            if new_reading.last_reading:
                new_reading.last_reading.last_reading = None

            state[name] = new_reading
            state_changed = True
        else:
            logger.warning(f"[{name:<11}] Abruf fehlgeschlagen.")

    if state_changed:
        save_persisted_state(state)
