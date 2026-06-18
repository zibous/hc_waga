// frontend/static/js/v2/dateselector.js
// Vereinfachter Perioden-Selektor

const STORAGE_KEY = 'waga-period-label';

function calcRange(key) {
  const now = new Date();
  let f = new Date(), t = new Date();
  f.setHours(0, 0, 0, 0);
  t.setHours(23, 59, 59, 999);

  switch (key) {
    case 'today': break;
    case 'gestern': f.setDate(now.getDate() - 1); t.setDate(now.getDate() - 1); break;
    case '7tage': f.setDate(now.getDate() - 6); break;
    case '30tage': f.setDate(now.getDate() - 29); break;
    case 'monat': f.setDate(1); break;
  }
  return { from: fmtDate(f), to: fmtDate(t) };
}

function fmtDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/**
 * @param {HTMLElement} container
 * @param {Function} onPeriodChange - (start, end) => void
 * @param {string} basePath - API base for /api/v1/years (if available)
 */
export function initDateSelector(container, onPeriodChange, basePath = '') {
  let savedLabel = localStorage.getItem(STORAGE_KEY) || 'Letzte 30 Tage';

  const validLabels = ['Heute', 'Gestern', 'Letzte 7 Tage', 'Letzte 30 Tage', 'Dieser Monat', 'Individuell'];
  if (!validLabels.includes(savedLabel) && !savedLabel.startsWith('Jahr ')) {
    savedLabel = 'Letzte 30 Tage';
  }

  if (!document.getElementById('ds-styles')) {
    const style = document.createElement('style');
    style.id = 'ds-styles';
    style.textContent = `
      .ds-wrap { position: relative; display: inline-flex; align-items: center; gap: 6px; }
      .ds-btn {
        padding: 6px 14px; border-radius: 8px;
        border: 1px solid var(--border); background: var(--surface);
        color: var(--text); cursor: pointer; font-size: .82rem; font-weight: 600;
      }
      .ds-btn::after { content: " ▾"; opacity: .6; }
      .ds-dropdown {
        position: absolute; top: calc(100% + 6px); right: 0;
        min-width: 220px; border-radius: 12px; padding: 6px;
        z-index: 9999; max-height: 420px; overflow-y: auto;
        box-shadow: 0 16px 48px rgba(0,0,0,.5);
        background: var(--surface); border: 1px solid var(--border);
      }
      .ds-dropdown.hidden { display: none; }
      .ds-section { font-size: .68rem; font-weight: 700; color: var(--text-muted); padding: 8px 12px 2px; text-transform: uppercase; letter-spacing: .5px; }
      .ds-item { padding: 8px 12px; border-radius: 8px; font-size: .82rem; color: var(--text); cursor: pointer; }
      .ds-item:hover { background: rgba(128,128,128,.12); }
      .ds-item.active { background: var(--color-water); color: var(--bg); font-weight: 600; }
      .ds-select { width: calc(100% - 24px); margin: 4px 12px; padding: 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: .82rem; }
      .ds-custom { padding: 8px 12px; display: none; }
      .ds-custom.show { display: flex; flex-direction: column; gap: 6px; }
      .ds-custom input { padding: 5px 8px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: .82rem; }
      .ds-custom button { padding: 6px; border-radius: 6px; border: none; background: var(--color-water); color: var(--bg); font-size: .82rem; cursor: pointer; font-weight: 600; }
    `;
    document.head.appendChild(style);
  }

  const currentYear = new Date().getFullYear();
  let yearOptions = '';
  for (let y = currentYear; y >= 2024; y--) {
    yearOptions += `<option value="${y}">Jahr ${y}</option>`;
  }

  const wrap = document.createElement('div');
  wrap.className = 'ds-wrap';
  wrap.innerHTML = `
    <button class="ds-btn" id="dsBtn">${savedLabel}</button>
    <div class="ds-dropdown hidden" id="dsDrop">
      <div class="ds-section">Zeitraum</div>
      <div class="ds-item" data-key="today">Heute</div>
      <div class="ds-item" data-key="gestern">Gestern</div>
      <div class="ds-item" data-key="7tage">Letzte 7 Tage</div>
      <div class="ds-item" data-key="30tage">Letzte 30 Tage</div>
      <div class="ds-item" data-key="monat">Dieser Monat</div>
      <div class="ds-section">Archiv</div>
      <select class="ds-select" id="dsYear">
        <option value="">Jahr auswählen…</option>
        ${yearOptions}
      </select>
      <div class="ds-section" style="cursor:pointer" id="dsCustomToggle">Benutzerdefiniert…</div>
      <div class="ds-custom" id="dsCustom">
        <input type="date" id="dsFrom">
        <input type="date" id="dsTo">
        <button id="dsApply">Anwenden</button>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const btn = wrap.querySelector('#dsBtn');
  const drop = wrap.querySelector('#dsDrop');
  const yearSel = wrap.querySelector('#dsYear');
  const customToggle = wrap.querySelector('#dsCustomToggle');
  const customBox = wrap.querySelector('#dsCustom');
  const fromInput = wrap.querySelector('#dsFrom');
  const toInput = wrap.querySelector('#dsTo');
  const applyBtn = wrap.querySelector('#dsApply');

  btn.addEventListener('click', (e) => { e.stopPropagation(); drop.classList.toggle('hidden'); });
  document.addEventListener('click', () => drop.classList.add('hidden'));
  drop.addEventListener('click', (e) => e.stopPropagation());
  customToggle.addEventListener('click', () => customBox.classList.toggle('show'));

  function fire(label, start, end) {
    savedLabel = label;
    localStorage.setItem(STORAGE_KEY, label);
    btn.textContent = label;
    drop.classList.add('hidden');
    drop.querySelectorAll('.ds-item').forEach(el => {
      el.classList.toggle('active', el.textContent.trim() === label);
    });
    onPeriodChange(start, end);
  }

  drop.querySelectorAll('.ds-item').forEach(item => {
    item.addEventListener('click', () => {
      const key = item.dataset.key;
      const range = calcRange(key);
      fire(item.textContent.trim(), range.from, range.to);
    });
  });

  yearSel.addEventListener('change', () => {
    if (yearSel.value) fire('Jahr ' + yearSel.value, yearSel.value + '-01-01', yearSel.value + '-12-31');
  });

  applyBtn.addEventListener('click', () => {
    if (fromInput.value && toInput.value) fire('Individuell', fromInput.value, toInput.value);
  });

  // Initial fire
  const keyMap = { 'Heute': 'today', 'Gestern': 'gestern', 'Letzte 7 Tage': '7tage', 'Letzte 30 Tage': '30tage', 'Dieser Monat': 'monat' };
  if (keyMap[savedLabel]) {
    const range = calcRange(keyMap[savedLabel]);
    fire(savedLabel, range.from, range.to);
  } else if (savedLabel.startsWith('Jahr ')) {
    const y = savedLabel.replace('Jahr ', '');
    fire(savedLabel, y + '-01-01', y + '-12-31');
  } else {
    const range = calcRange('30tage');
    fire('Letzte 30 Tage', range.from, range.to);
  }
}
