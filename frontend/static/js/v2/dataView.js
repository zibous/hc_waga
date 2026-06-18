// frontend/static/js/v2/dataView.js
// Rendert Live-Zähler + KPI-Cards aus API-Daten

import { Card, Sparkline } from './tiles.js';

const F = (v, d) => Number(v || 0).toLocaleString('de-AT', { minimumFractionDigits: d, maximumFractionDigits: d });

/**
 * Rendert die oberen Live-Zählerstand-Cards
 */
export function renderLiveCards(daten) {
  const el = document.getElementById('live-cards');
  if (!el || !daten) return;

  const live = daten.live;
  const kpi = daten.kpi;
  if (!live || !kpi) return;

  // Dusch-Faktor berechnen
  const gesamtW = live.wasser_current || 0;
  const warmW = live.warmwasser_current || 0;
  const duschFaktor = gesamtW > 0 ? Math.round((warmW / gesamtW) * 1000) / 10 : 0;

  // Timestamps formatieren
  const fmtTs = (ts) => {
    if (!ts) return '–';
    try { return new Date(ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    catch { return '–'; }
  };

  const cardWasser = Card('Zähler Wasser', F(live.watermeter, 3) + ' m³', fmtTs(live.watermeter_ts), [
    { label: 'Fluss aktuell', value: F(live.wasser_current, 1) + ' L/min', color: 'var(--color-water)' },
  ], '🚰', 'var(--color-water)');

  const cardWarm = Card('Zähler Warmwasser', F(live.warmwasser, 3) + ' m³', fmtTs(live.warmwasser_ts), [
    { label: 'Dusch-Faktor', value: duschFaktor.toFixed(1) + ' %', color: 'var(--color-warmwater)' },
  ], '♨️', 'var(--color-warmwater)');

  const cardGas = Card('Zähler Gas', F(live.gasmeter, 2) + ' m³', fmtTs(live.gasmeter_ts), [
    { label: 'Trend', value: (kpi.stats.trend_gas > 0 ? '▲ ' : '▼ ') + F(Math.abs(kpi.stats.trend_gas), 1) + ' m³', color: kpi.stats.trend_gas > 0 ? 'var(--color-gas)' : 'var(--color-water)' },
  ], '🔥', 'var(--color-gas)');

  el.innerHTML = cardWasser + cardWarm + cardGas;
}

/**
 * Rendert die KPI-Zusammenfassungs-Cards unterhalb des Charts
 */
export function renderKpiCards(daten, verlauf) {
  const el = document.getElementById('kpi-cards');
  if (!el || !daten || !daten.kpi) return;

  const kpi = daten.kpi;
  const costTotal = (kpi.kosten.kosten_wasser || 0) + (kpi.kosten.kosten_gas || 0);

  // Sparklines aus Verlaufsdaten
  const wasserSpark = verlauf && verlauf.length > 2 ? Sparkline(verlauf.map(v => v.wasser || 0), 'var(--color-water)', 90, 28) : '';
  const gasSpark = verlauf && verlauf.length > 2 ? Sparkline(verlauf.map(v => v.gas || 0), 'var(--color-gas)', 90, 28) : '';

  const cardWasser = Card('Wasser Gesamt', F(kpi.verbrauch_total_wasser, 3) + ' m³', '', [
    { label: 'Warmwasser', value: F(kpi.verbrauch_total_warmwasser, 3) + ' m³', color: 'var(--color-warmwater)' },
    { label: 'Kaltwasser', value: F(kpi.verbrauch_total_kaltwasser, 3) + ' m³', color: 'var(--color-water)' },
    { label: 'Ø pro Eintrag', value: F(kpi.stats.mean_wasser, 3) + ' m³' },
  ], '', '', wasserSpark);

  const cardGas = Card('Gasverbrauch', F(kpi.verbrauch_total_gas, 3) + ' m³', '', [
    { label: 'Ø pro Eintrag', value: F(kpi.stats.mean_gas, 3) + ' m³' },
    { label: 'Trend', value: (kpi.stats.trend_gas > 0 ? '▲' : '▼') + ' ' + F(Math.abs(kpi.stats.trend_gas), 2) + ' m³', color: kpi.stats.trend_gas > 0 ? 'var(--color-gas)' : 'var(--color-water)' },
  ], '', '', gasSpark);

  const cardKosten = Card('Kosten Zeitraum', F(costTotal, 2) + ' €', '', [
    { label: 'Wasser', value: F(kpi.kosten.kosten_wasser, 2) + ' €', color: 'var(--color-water)' },
    { label: 'Gas', value: F(kpi.kosten.kosten_gas, 2) + ' €', color: 'var(--color-gas)' },
  ]);

  el.innerHTML = cardWasser + cardGas + cardKosten;
}

/**
 * Aktualisiert den Zeitstempel im Footer
 */
export function updateTimestamp(ts) {
  const el = document.getElementById('ts-display');
  if (!el || !ts) return;
  try {
    const [d, t] = ts.split('T');
    el.textContent = 'Aktualisiert: ' + t.slice(0, 8);
  } catch {
    el.textContent = '';
  }
}


/**
 * Rendert die Historiendaten-Tabelle aus dem Verlauf
 */
export function renderHistoryTable(verlauf) {
  const section = document.getElementById('history-table-section');
  const el = document.getElementById('history-table');
  if (!el || !verlauf || !verlauf.length) {
    if (section) section.style.display = 'none';
    return;
  }

  section.style.display = '';

  let h = '<table class="data-table"><thead><tr><th>Zeitraum</th><th>Wasser (m³)</th><th>Warmwasser (m³)</th><th>Gas (m³)</th></tr></thead><tbody>';
  verlauf.forEach(v => {
    h += `<tr>
      <td>${v.zeit || v.zeitraum || '–'}</td>
      <td class="n" style="color:var(--color-water)">${F(v.wasser, 3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${F(v.warmwasser, 3)}</td>
      <td class="n" style="color:var(--color-gas)">${F(v.gas, 3)}</td>
    </tr>`;
  });
  h += '</tbody></table>';
  el.innerHTML = h;
}
