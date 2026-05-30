/**
 * Haupt-ESM-Modul. Trennt historische DB-Werte von echten RAM/JSON-Live-Verbräuchen.
 */
import { fetchConsumptionData } from './api.js';
import { initChart, updateChartData } from './chart.js';

let isInitialLoad = true;

async function updateDashboard() {
    // 1. Frische Daten vom FastAPI-Backend laden
    const response = await fetch('/api/v1/consumption');
    if (!response.ok) return;
    const json = await response.get_json ? await response.get_json() : await response.json();

    const historyData = json.database_history;
    const liveCurrent = json.live_current;

    if (!historyData || historyData.length === 0) return;

    // 2. 🔧 Befülle die KPI-Karten direkt mit den echten Live-Werten aus dem RAM/JSON
    const elTotal = document.getElementById('kpi-water-total');
    const elWarm = document.getElementById('kpi-water-warm');
    const elCold = document.getElementById('kpi-water-cold');
    const elGas = document.getElementById('kpi-gas');

    if (elTotal && elWarm && elCold && elGas) {
        elTotal.textContent = liveCurrent.wasser.toFixed(3);
        elWarm.textContent = liveCurrent.warmwasser.toFixed(3);
        elCold.textContent = liveCurrent.kaltwasser.toFixed(3);
        elGas.textContent = liveCurrent.gas.toFixed(3);
    }

    // 3. Chart steuern (Das Chart nutzt weiterhin die stabilen historischen Stundenwerte aus SQLite)
    if (isInitialLoad) {
        initChart('consumptionChart', historyData);
        isInitialLoad = false;
    } else {
        updateChartData(historyData);
    }
}

// Intervall für das geräuschlose Hintergrund-Update (alle 30s)
document.addEventListener('DOMContentLoaded', () => {
    updateDashboard();
    setInterval(updateDashboard, 30000);
});
