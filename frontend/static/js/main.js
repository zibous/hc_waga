import { createKpiCard, createMiniCard } from './components.js';
import { initChart, updateChartData } from './chart.js';
import { initDateSelector } from './dateselector.js';

// 🔧 ZENTRALE VARIABLEN
let isInitialLoad = true;
let currentStart = "";
let currentEnd = "";
let appVersion = "3.0.1"; // Globale Variable als Fallback für das Konsolen-Log

async function initDashboard() {
    const elFilter = document.getElementById('filter-container');
    if (elFilter) {
        const triggerRefresh = initDateSelector(elFilter, async (start, end) => {
            currentStart = start;
            currentEnd = end;
            await handleRangeFilter(start, end);
        });

        // Startet den ersten Abruf beim Seitenladen
        triggerRefresh();
    }

    // Automatisches Update-Intervall alle 30 Sekunden starten
    setInterval(updateBackgroundData, 30000);
}

async function updateBackgroundData() {
    if (currentStart && currentEnd) {
        await handleRangeFilter(currentStart, currentEnd);
    }
}

async function handleRangeFilter(start, end) {
    try {
        const response = await fetch(`/api/v1/consumption/range?start=${start}&end=${end}`);
        if (!response.ok) return;
        const daten = await response.json();

        // Speichert die Version im globalen Scope ab, sobald die API antwortet
        if (daten && daten.version) {
            appVersion = daten.version;
        }

        // 1. Mini-Kacheln befüllen
        renderStaticInsights(daten);

        // 2. Große KPI-Karten füllen über den 'kpi'-Knoten deines neuen Backends
        const kpi = daten.kpi;
        const elKpi = document.getElementById('kpi-container');
        if (elKpi && kpi) {
            const waterSub = `Schnitt: ${kpi.stats.mean_wasser.toLocaleString(undefined, {minimumFractionDigits: 3})} m³/Eintrag`;
            const gasSub = `Schnitt: ${kpi.stats.mean_gas.toLocaleString(undefined, {minimumFractionDigits: 3})} m³/Eintrag`;
            const costTotal = kpi.kosten.kosten_wasser + kpi.kosten.kosten_gas;

            elKpi.innerHTML = `
                ${createKpiCard(`Wasser Gesamt`, kpi.verbrauch_total_wasser, "m³", waterSub, "🚰", "water")}
                ${createKpiCard(`Warmwasser`, kpi.verbrauch_total_warmwasser, "m³", `Kaltwasser: ${kpi.verbrauch_total_kaltwasser.toLocaleString(undefined, {minimumFractionDigits: 3})} m³`, "♨️", "gas")}
                ${createKpiCard(`Gasverbrauch`, kpi.verbrauch_total_gas, "m³", gasSub, "🔥", "gas")}
                ${createKpiCard(`Kosten Zeitraum`, costTotal, "€", `Gas: ${kpi.kosten.kosten_gas.toLocaleString(undefined, {minimumFractionDigits: 2})} €`, "💰", "water")}
            `;
        }

        // 3. Diagramm füllen (verlauf)
        if (daten.verlauf && daten.verlauf.length > 0) {
            const formatiertFuerChart = daten.verlauf.map(v => {
                let label = v.zeitraum;

                // Sicheres Parsen des SQLite-Zeitstempels 'YYYY-MM-DD HH:MM:SS'
                if (label && label.includes(" ")) {
                    try {
                        const teile = label.split(" ");      // ['YYYY-MM-DD', 'HH:MM:SS']
                        const dt = teile[0].split("-");      // ['YYYY', 'MM', 'DD']
                        const kurzesJahr = dt[0].slice(-2);  // '26'

                        if (start === end) {
                            label = teile[1].substring(0, 5); // Zeigt nur 'HH:MM'
                        } else {
                            label = `${dt[2]}.${dt[1]}.${kurzesJahr} ${teile[1].substring(0, 5)}`;
                        }
                    } catch (e) {
                        label = v.zeitraum;
                    }
                } else if (label && label.includes("-W")) {
                    // Wochen-Format: '2025-W03' → 'KW 3'
                    try {
                        const woche = parseInt(label.split("W")[1], 10);
                        label = `KW ${woche}`;
                    } catch (e) {
                        label = v.zeitraum;
                    }
                } else if (label && label.includes("-")) {
                    try {
                        const dt = label.split("-");
                        const kurzesJahr = dt[0].slice(-2);
                        if (dt.length === 3) {
                            label = `${dt[2]}.${dt[1]}.${kurzesJahr}`;
                        } else if (dt.length === 2) {
                            // Monats-Format: '2025-03' → '03.25'
                            label = `${dt[1]}.${kurzesJahr}`;
                        }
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
    } catch (err) {
        console.error("Fehler beim Verarbeiten der API-Daten:", err);
    }
}

function renderStaticInsights(daten) {
    const kpi = daten.kpi;
    const live = daten.live;

    const elMini = document.getElementById('mini-kpi-container');
    if (elMini && kpi && live) {
        const trendPfeil = kpi.stats.trend_gas > 0 ? "🔺" : "🔻";
        const trendFarbe = kpi.stats.trend_gas > 0 ? "gas" : "water";

        // Duschfaktor live über die aktuellen Raten berechnen
        const gesamtwasser_live = live.wasser_current || 0.0;
        const warmwasser_live = live.warmwasser_current || 0.0;

        let dusch_faktor = 0.0;
        if (gesamtwasser_live > 0) {
            dusch_faktor = Math.round((warmwasser_live / gesamtwasser_live * 100) * 10) / 10;
        }

        // 1. Individuelle Zeitstempel für die Zähler extrahieren (Format: DD.MM.YYYY HH:MM:SS)
        const options = { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' };
        const zeitWasser = live.watermeter_ts ? new Date(live.watermeter_ts).toLocaleString('de-DE', options) : "--";
        const zeitWarm = live.warmwasser_ts ? new Date(live.warmwasser_ts).toLocaleString('de-DE', options) : "--";
        const zeitGas = live.gasmeter_ts ? new Date(live.gasmeter_ts).toLocaleString('de-DE', options) : "--";
        // Allgemeiner Zeitstempel für die System-Aktualisierung
        const [nurDatum, nurZeit] = daten.ts.split('T');
        const uhrzeitSystem = nurZeit.slice(0, 8);
        const datumSystem = nurDatum.split('-').reverse().join('.');

        // 🔧 ERWEITERT: Absolute Zählerstände mit ihren echten Live-Zeitstempeln injizieren
        elMini.innerHTML = `
            ${createMiniCard("Zähler Wasser", `${live.watermeter.toLocaleString(undefined, {minimumFractionDigits: 3})} m³`, "Zählerstand", "🚰", "water", zeitWasser)}
            ${createMiniCard("Zähler Warmwasser", `${live.warmwasser.toLocaleString(undefined, {minimumFractionDigits: 3})} m³`, "Zählerstand", "♨️", "gas", zeitWarm)}
            ${createMiniCard("Zähler Gas", `${live.gasmeter.toLocaleString(undefined, {minimumFractionDigits: 2})} m³`, "Zählerstand", "🔥", "gas", zeitGas)}
            ${createMiniCard("Wasser-Fluss Live", `${live.wasser_current.toFixed(1)} L/min`, "Aktuelle Rate", "🛡️", "water")}
            ${createMiniCard("Dusch-Faktor (Live)", `${dusch_faktor.toFixed(1)} %`, "Warmwasser-Anteil", "🛁", "gas")}
            ${createMiniCard("Gas Trend", `${kpi.stats.trend_gas.toFixed(1)} m³`, "im gewählten Fenster", trendPfeil, trendFarbe)}
            ${createMiniCard("Aktualisiert", uhrzeitSystem, `Stand: ${datumSystem}`, "🔄", "water")}
        `;
    }
}

// ─── App Info ───────────────────────────────────────────
console.info(
  `%c ⚡ Wasser, Gas Dashboard %c ESM v${appVersion} `,
  'color:#fff;background:#e94560;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px',
  'color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px'
);

document.addEventListener('DOMContentLoaded', initDashboard);
