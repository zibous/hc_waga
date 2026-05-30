/**
 * ESM-Modul für alle API-Interaktionen mit dem FastAPI-Backend.
 */
export async function fetchConsumptionData() {
    try {
        const response = await fetch('/api/v1/consumption');
        if (!response.ok) {
            throw new Error(`HTTP-Fehler: ${response.status}`);
        }
        const json = await response.json();
        return json.data;
    } catch (error) {
        console.error("Fehler beim Laden der API-Daten:", error);
        return [];
    }
}
