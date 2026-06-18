// frontend/static/js/v2/closingView.js
// Monatsabschluss-Zählerstände mit Pager

const F = (v, d) => Number(v || 0).toLocaleString('de-AT', { minimumFractionDigits: d, maximumFractionDigits: d });
const MONATE = ['', 'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

let _closings = [];
let _currentPage = 0;
const PAGE_SIZE = 3;

export async function loadClosings() {
  try {
    const res = await fetch('api/v1/meter/closing?months=12');
    if (!res.ok) return;
    const data = await res.json();
    _closings = data.closings || [];
    _currentPage = 0;
    _render();
  } catch (e) {
    console.error('Closing load error:', e);
  }
}

function _render() {
  const el = document.getElementById('closing-content');
  const pager = document.getElementById('closing-pager');
  if (!el || !_closings.length) {
    if (el) el.innerHTML = '<p style="color:var(--text-muted);font-size:.8rem">Keine Daten</p>';
    return;
  }

  const totalPages = Math.ceil(_closings.length / PAGE_SIZE);
  const start = _currentPage * PAGE_SIZE;
  const page = _closings.slice(start, start + PAGE_SIZE);

  // Tabelle rendern
  let h = '<table class="data-table"><thead><tr><th>Monat</th><th>Wasser (m³)</th><th>Warmwasser (m³)</th><th>Gas (m³)</th><th>Ablesung</th></tr></thead><tbody>';
  page.forEach(r => {
    const [y, m] = (r.monat || '').split('-');
    const monatName = MONATE[parseInt(m)] || r.monat;
    const label = `${monatName} ${y}`;
    const ablesung = r.letzte_ablesung ? r.letzte_ablesung.substring(0, 16) : '–';

    h += `<tr>
      <td><strong>${label}</strong></td>
      <td class="n" style="color:var(--color-water)">${F(r.wasser_m3, 3)}</td>
      <td class="n" style="color:var(--color-warmwater)">${F(r.warmwasser_m3, 3)}</td>
      <td class="n" style="color:var(--color-gas)">${F(r.gas_m3, 2)}</td>
      <td style="font-size:.72rem;color:var(--text-muted)">${ablesung}</td>
    </tr>`;
  });
  h += '</tbody></table>';
  el.innerHTML = h;

  // Pager
  if (pager) {
    const pageLabel = `${_currentPage + 1} / ${totalPages}`;
    pager.innerHTML = `
      <button class="pager-btn" id="closing-prev" ${_currentPage === 0 ? 'disabled' : ''}>◀</button>
      <span style="font-size:.75rem;color:var(--text-muted);min-width:50px;text-align:center">${pageLabel}</span>
      <button class="pager-btn" id="closing-next" ${_currentPage >= totalPages - 1 ? 'disabled' : ''}>▶</button>
    `;
    document.getElementById('closing-prev')?.addEventListener('click', () => { _currentPage--; _render(); });
    document.getElementById('closing-next')?.addEventListener('click', () => { _currentPage++; _render(); });
  }
}
