// frontend/static/js/v2/main.js
// Entry-Point: Layout, DateSelector, Daten-Dispatch

import { initChart, initCostChart, updateChartData } from './chart.js';
import { loadClosings } from './closingView.js';
import { renderConsumptionKpi, renderCostKpi, renderHistoryTable, renderKpiCards, renderLiveCards, updateTimestamp } from './dataView.js';
import { initDateSelector } from './dateselector.js';
import { buildHTMLSkeleton } from './layout.js';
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

      // Header-Timestamp aktualisieren
      const el = document.getElementById('header-update');
      if (el) {
        const now = new Date();
        const dateStr = now.toLocaleDateString('sv-SE');
        const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        el.textContent = `${dateStr} um ${timeStr} Uhr`;
      }

      // Status-Banner entfernen falls vorhanden
      const banner = document.getElementById('no-data-banner');
      if (banner) banner.remove();
    } else {
      // Keine Daten – Hinweis anzeigen
      let banner = document.getElementById('no-data-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'no-data-banner';
        banner.style.cssText = 'padding:16px;margin:12px 0;border-radius:10px;background:var(--bg3,#22263a);border:1px solid var(--orange,#f59e0b);color:var(--orange,#f59e0b);text-align:center;font-weight:600;font-size:14px;';
        const chartEl = document.getElementById('consumptionChart');
        if (chartEl) chartEl.parentNode.insertBefore(banner, chartEl);
      }
      banner.textContent = `⚠ Keine Messdaten für den gewählten Zeitraum (${start} – ${end})`;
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
