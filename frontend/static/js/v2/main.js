// frontend/static/js/v2/main.js
// Entry-Point: Layout, DateSelector, Daten-Dispatch

import { buildHTMLSkeleton } from './layout.js';
import { initDateSelector } from './dateselector.js';
import { initChart, updateChartData, initCostChart } from './chart.js';
import { renderLiveCards, renderKpiCards, updateTimestamp, renderHistoryTable, renderConsumptionKpi, renderCostKpi } from './dataView.js';
import { loadClosings } from './closingView.js';
import { formatChartLabels } from './utils.js';

let isInitialLoad = true;
let currentStart = '';
let currentEnd = '';

const STORAGE_THEME_KEY = 'health-theme';

async function handlePeriodChange(start, end) {
  currentStart = start;
  currentEnd = end;

  try {
    const response = await fetch(`api/v1/consumption/range?start=${start}&end=${end}`);
    if (!response.ok) return;
    const daten = await response.json();

    // Live-Zähler Cards (oben)
    renderLiveCards(daten);

    // Zeitstempel
    if (daten.ts) updateTimestamp(daten.ts);

    // Chart-Daten
    if (daten.verlauf && daten.verlauf.length > 0) {
      const isSingleDay = (start === end);
      const formatted = formatChartLabels(daten.verlauf, isSingleDay);

      if (isInitialLoad) {
        initChart('consumptionChart', formatted);
        isInitialLoad = false;
      } else {
        updateChartData(formatted);
      }

      // Kosten-Chart
      initCostChart('costChart', formatted);

      // KPI-Bars unter den Charts
      renderConsumptionKpi(formatted);
      renderCostKpi(formatted);

      // KPI-Cards (unter dem Chart)
      renderKpiCards(daten, daten.verlauf);

      // Historiendaten-Tabelle
      renderHistoryTable(formatted);
    }
  } catch (err) {
    console.error('API-Fehler:', err);
  }
}

/**
 * 🌟 Initialisiert das Theme beim App-Start basierend auf dem localStorage
 */
function initTheme() {
  const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Text im Footer passend zum geladenen Zustand setzen
  const btn = document.getElementById('themeToggleFooter');
  if (btn) {
    btn.innerHTML = savedTheme === 'dark' ? '☀️ Helles Design' : '🌙 Dunkles Design';
  }
}

function init() {
  buildHTMLSkeleton();

  // 🌟 Theme laden, nachdem das Skelett gebaut wurde
  initTheme();

  // DateSelector initialisieren
  initDateSelector(document.getElementById('ds-container'), handlePeriodChange);

  // Monatsabschluss laden
  loadClosings();

  // Auto-Refresh alle 30s
  setInterval(() => {
    if (currentStart && currentEnd) handlePeriodChange(currentStart, currentEnd);
  }, 30000);
}

init();

// 🌟 GLOBALER EVENT-LISTENER FÜR DEN FOOTER-UMSCHALTER
document.addEventListener('click', (event) => {
  if (event.target && event.target.id === 'themeToggleFooter') {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem(STORAGE_THEME_KEY, nextTheme);

    // Text direkt anpassen
    event.target.innerHTML = nextTheme === 'dark' ? '☀️ Helles Design' : '🌙 Dunkles Design';

    // Falls deine Chart-Bibliothek in v2 eine Theme-Aktualisierung hat, hier triggern:
    // (z.B. Chart.js neu zeichnen falls nötig, ansonsten entfällt das)
    if (currentStart && currentEnd) {
       handlePeriodChange(currentStart, currentEnd);
    }
  }
});

// ─── App Info ───────────────────────────────────────────
console.info(
  '%c 💧 Wasser & Gas Dashboard %c ESM v2.1.0 ',
  'color:#fff;background:#0ea5e9;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px',
  'color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px'
);
