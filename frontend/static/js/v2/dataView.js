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

  let h = '<table class="data-table"><thead><tr><th>Zeitraum</th><th>Wasser (m³)</th><th>Warmwasser (m³)</th><th>Gas (m³)</th><th>Kosten Wasser (€)</th><th>Kosten Gas (€)</th><th>Gesamt (€)</th></tr></thead><tbody>';
  verlauf.forEach(v => {
    const kw = v.kosten_wasser || 0;
    const kg = v.kosten_gas || 0;
    h += `<tr>
      <td>${v.zeit || v.zeitraum || '–'}</td>
      <td class="n" style="color:var(--color-water)">${F(v.wasser, 3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${F(v.warmwasser, 3)}</td>
      <td class="n" style="color:var(--color-gas)">${F(v.gas, 3)}</td>
      <td class="n">${F(kw, 3)}</td>
      <td class="n">${F(kg, 3)}</td>
      <td class="n" style="font-weight:600">${F(kw + kg, 3)}</td>
    </tr>`;
  });
  h += '</tbody></table>';
  el.innerHTML = h;

  // CSV-Download Button
  const csvBtn = document.getElementById('csvBtnHistory');
  if (csvBtn) {
    csvBtn.onclick = () => exportHistoryCsv(verlauf);
  }
}

/**
 * Exportiert die Historiendaten als CSV-Download
 */
function exportHistoryCsv(verlauf) {
  if (!verlauf || !verlauf.length) return;

  const sep = ';';
  const header = ['Zeitraum', 'Wasser (m³)', 'Warmwasser (m³)', 'Gas (m³)', 'Kosten Wasser (€)', 'Kosten Gas (€)', 'Gesamt (€)'];
  const rows = verlauf.map(v => {
    const kw = v.kosten_wasser || 0;
    const kg = v.kosten_gas || 0;
    return [
      v.zeit || v.zeitraum || '',
      (v.wasser || 0).toFixed(3),
      (v.warmwasser || 0).toFixed(3),
      (v.gas || 0).toFixed(3),
      kw.toFixed(3),
      kg.toFixed(3),
      (kw + kg).toFixed(3)
    ].join(sep);
  });

  const csv = '\uFEFF' + header.join(sep) + '\n' + rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `verbrauch_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}


/**
 * Rendert die KPI-Zusammenfassung unter dem Verbrauchschart (Badge-Layout)
 */
export function renderConsumptionKpi(verlauf) {
  const el = document.getElementById('consumption-kpi');
  if (!el || !verlauf || !verlauf.length) return;

  const sumW = verlauf.reduce((s, v) => s + (v.wasser || 0), 0);
  const sumWW = verlauf.reduce((s, v) => s + (v.warmwasser || 0), 0);
  const sumKW = sumW - sumWW;
  const sumG = verlauf.reduce((s, v) => s + (v.gas || 0), 0);
  const avgW = sumW / verlauf.length;
  const avgG = sumG / verlauf.length;
  const trendW = verlauf.length > 1 ? verlauf[verlauf.length - 1].wasser - verlauf[0].wasser : 0;
  const trendG = verlauf.length > 1 ? verlauf[verlauf.length - 1].gas - verlauf[0].gas : 0;

  const badge = (value, label, color = 'var(--text)') =>
    `<div style="display:flex;flex-direction:column;align-items:center;padding:8px 14px;border:1px solid var(--border,#334155);border-radius:10px;background:var(--surface,#1e2235);min-width:90px;">
      <span style="font-size:1.1rem;font-weight:700;color:${color};line-height:1.2;">${value}</span>
      <span style="font-size:.65rem;color:var(--text-muted,#94a3b8);margin-top:2px;white-space:nowrap;">${label}</span>
    </div>`;

  el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 0;">` +
    badge(F(sumKW, 2), 'Σ Kaltwasser m³', '#38bdf8') +
    badge(F(sumWW, 2), 'Σ Warmwasser m³', '#f43f5e') +
    badge(F(sumW, 2), 'Σ Gesamt Wasser m³', '#a78bfa') +
    badge(F(sumG, 2), 'Σ Gas m³', '#fb923c') +
    badge(F(avgW, 3), 'Ø Wasser m³', '#38bdf8') +
    badge(F(avgG, 3), 'Ø Gas m³', '#fb923c') +
    badge((trendW >= 0 ? '+' : '') + F(trendW, 3), '⇅ Wasser m³', '#a855f7') +
    badge((trendG >= 0 ? '+' : '') + F(trendG, 3), '⇅ Gas m³', '#a855f7') +
    `</div>`;
}

/**
 * Rendert die KPI-Zusammenfassung unter dem Kostenchart (Badge-Layout)
 */
export function renderCostKpi(verlauf) {
  const el = document.getElementById('cost-kpi');
  if (!el || !verlauf || !verlauf.length) return;

  const sumKW = verlauf.reduce((s, v) => s + (v.kosten_wasser || 0), 0);
  const sumKG = verlauf.reduce((s, v) => s + (v.kosten_gas || 0), 0);
  const sumTotal = sumKW + sumKG;
  const avgTotal = sumTotal / verlauf.length;
  const maxDay = Math.max(...verlauf.map(v => (v.kosten_wasser || 0) + (v.kosten_gas || 0)));

  const badge = (value, label, color = 'var(--text)') =>
    `<div style="display:flex;flex-direction:column;align-items:center;padding:8px 14px;border:1px solid var(--border,#334155);border-radius:10px;background:var(--surface,#1e2235);min-width:90px;">
      <span style="font-size:1.1rem;font-weight:700;color:${color};line-height:1.2;">${value}</span>
      <span style="font-size:.65rem;color:var(--text-muted,#94a3b8);margin-top:2px;white-space:nowrap;">${label}</span>
    </div>`;

  el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 0;">` +
    badge(F(sumKW, 2) + ' €', 'Σ Wasser', '#38bdf8') +
    badge(F(sumKG, 2) + ' €', 'Σ Gas', '#fb923c') +
    badge(F(sumTotal, 2) + ' €', 'Σ Gesamt', '#a855f7') +
    badge(F(avgTotal, 3) + ' €', 'Ø/Eintrag', 'var(--text)') +
    badge(F(maxDay, 3) + ' €', 'Max', '#ef4444') +
    `</div>`;
}
