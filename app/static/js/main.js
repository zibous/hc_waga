import { createKpiCard, createHeatpumpTable, createMiniCard } from './components.js';
import { initChart, updateChartData } from './chart.js';
import { initDateSelector } from './dateselector.js'; // 👈 Hier dein neues Dropdown importieren!

let isInitialLoad = true;
let currentStart = "";
let currentEnd = "";

async function initDashboard() {
    const elFilter = document.getElementById('filter-container');
    if (elFilter) {
        // 🔧 Dropdown initialisieren und Callback für Datenänderung binden
        const triggerRefresh = initDateSelector(elFilter, async (start, end) => {
            currentStart = start;
            currentEnd = end;
            await handleRangeFilter(start, end);
        });

        // Startet den allerersten Lauf basierend auf dem gecachten localStorage-Wert
        triggerRefresh();
    }

    // Statische Langzeit-Auswertungen laden
    await loadStaticInsights();

    // Automatisches Update-Intervall alle 30 Sekunden starten
    setInterval(updateBackgroundData, 30000);
}

// Hintergrund-Aktualisierung für Live-Werte
async function updateBackgroundData() {
    const today = new Date().toISOString().split('T')[0];

    // Nur wenn wir gerade den heutigen Tag betrachten, aktualisieren wir live
    if (currentStart === today && currentEnd === today) {
        await handleRangeFilter(currentStart, currentEnd);
    }
    await loadStaticInsights(); // Leckage und WP-Anteil live prüfen
}

// Füttert Grafik und Kacheln mit den berechneten Bereichsdaten
async function handleRangeFilter(start, end) {
    const response = await fetch(`/api/v1/consumption/range?start=${start}&end=${end}`);
    if (!response.ok) return;
    const daten = await response.json();

    const gesamt = daten.gesamt;

    // Große Kacheln füllen
    const elKpi = document.getElementById('kpi-container');
    if (elKpi && gesamt) {
        const waterSub = `Schnitt: ${gesamt.avg_daily_wasser.toLocaleString(undefined, {minimumFractionDigits: 3})} m³/Tag`;
        const gasSub = `Schnitt: ${gesamt.avg_daily_gas.toLocaleString(undefined, {minimumFractionDigits: 3})} m³/Tag`;
        const costSub = `Schnitt: ${gesamt.avg_daily_kosten_euro.toLocaleString(undefined, {minimumFractionDigits: 2})} €/Tag`;

        elKpi.innerHTML = `
            ${createKpiCard(`Wasser Gesamt`, gesamt.wasser, "m³", waterSub, "🚰", "water")}
            ${createKpiCard(`Warmwasser`, gesamt.warmwasser, "m³", `Kaltwasser: ${gesamt.kaltwasser.toLocaleString(undefined, {minimumFractionDigits: 3})} m³`, "♨️", "gas")}
            ${createKpiCard(`Gasverbrauch`, gesamt.gas, "m³", gasSub, "🔥", "gas")}
            ${createKpiCard(`Kosten Zeitraum`, gesamt.kosten_gesamt_euro, "€", costSub, "💰", "water")}
        `;
    }

    // Grafik füllen
    if (daten.verlauf && daten.verlauf.length > 0) {
        const formatiertFuerChart = daten.verlauf.map(v => {
            let label = v.zeitraum;

            if (label && label.includes(" ")) {
                try {
                    const teile = label.split(" ");
                    const datumTeile = teile[0].split("-");
                    const kurzesJahr = datumTeile[0].slice(-2);

                    if (start === end) {
                        label = teile[1]; // Nur Uhrzeit im Tages-Modus
                    } else {
                        label = `${datumTeile[2]}.${datumTeile[1]}.${kurzesJahr} ${teile[1]}`;
                    }
                } catch (e) {
                    label = v.zeitraum;
                }
            } else if (label && label.includes("-")) {
                try {
                    const dt = label.split("-");
                    const kurzesJahr = dt[0].slice(-2);
                    label = `${dt[2]}.${dt[1]}.${kurzesJahr}`;
                } catch (e) {
                    label = v.zeitraum;
                }
            }

            return { ...v, zeit: label };
        });

        if (isInitialLoad) {
            initChart('consumptionChart', formatiertFuerChart);
            isInitialLoad = false;
        } else {
            updateChartData(formatiertFuerChart);
        }
    }
}

// Lädt die unbeweglichen Langzeit-Auswertungen
async function loadStaticInsights() {
    const response = await fetch('/api/v1/consumption');
    if (!response.ok) return;
    const json = await response.json();

    const elInsights = document.getElementById('insights-container');
    if (elInsights) {
        elInsights.innerHTML = createHeatpumpTable(json.energy_comparison);
    }

    const insights = json.insights;
    const elMini = document.getElementById('mini-kpi-container');
    if (elMini && insights) {
        const leckStatus = insights.warnung_wasser_leck ? "⚠️ GEFAHR" : "✅ OK";
        const leckFarbe = insights.warnung_wasser_leck ? "red" : "water";
        const trendPfeil = insights.gas_vormonats_vergleich_prozent > 0 ? "🔺" : "🔻";
        const trendFarbe = insights.gas_vormonats_vergleich_prozent > 0 ? "gas" : "water";

        elMini.innerHTML = `
            ${createMiniCard("Wasser-Leck Schutz", leckStatus, "Nacht-Überwachung", "🛡️", leckFarbe)}
            ${createMiniCard("Warmwasser-Anteil", `${insights.warmwasser_anteil_live_prozent} %`, "vom Gesamtwasser", "♨️", "gas")}
            ${createMiniCard("Gas Trend", `${insights.gas_vormonats_vergleich_prozent} %`, "zum Vormonat", trendPfeil, trendFarbe)}
        `;
    }
}

// ─── App Info ───────────────────────────────────────────
console.info(
  '%c ⚡ Wasser, Gass Dashboard %c ESM v2.3.0 ',
  'color:#fff;background:#e94560;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px',
  'color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px'
);

document.addEventListener('DOMContentLoaded', initDashboard);
