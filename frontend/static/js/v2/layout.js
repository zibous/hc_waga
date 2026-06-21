// frontend/static/js/v2/layout.js
// DOM-Skelett für das Wasser/Gas Dashboard

export function buildHTMLSkeleton() {
  const root = document.getElementById('app-root');
  if (!root) return;

  root.innerHTML = `
    <div class="header">
        <div class="title-info">
            <h1 id="title">Verbrauch Gas & Wasser</h1>
            <div class="subtitle" id="subtitle">Echtzeit-Verbrauchsüberwachung · ESPHOME Meters</div>
        </div>
        <div class="header-right">
            <span id="header-update" style="font-size:.72rem;color:var(--text-muted)"></span>
            <button id="themeBtn" class="ibtn" style="background:none;border:1px solid var(--border);border-radius:8px;padding:4px 10px;cursor:pointer;font-size:1rem;">🌙</button>
        </div>
    </div>
    <div class="dashboard-container">

      <section id="live-cards" class="cd-grid"></section>

      <section id="kpi-cards" class="cd-grid"></section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>📈 Verbrauchsverlauf</h2>
          <div id="ds-container"></div>
        </div>
        <div class="chart-wrap">
          <canvas id="consumptionChart"></canvas>
        </div>
        <div class="chart-kpi-bar" id="consumption-kpi"></div>
      </section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>💰 Kostenverlauf</h2>
        </div>
        <div class="chart-wrap">
          <canvas id="costChart"></canvas>
        </div>
        <div class="chart-kpi-bar" id="cost-kpi"></div>
      </section>

      <section class="table-section" id="closing-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 class="table-title" style="margin:0">📋 Monatsabschluss Zählerstände</h3>
          <div id="closing-pager" style="display:flex;gap:8px;align-items:center;"></div>
        </div>
        <div id="closing-content"></div>
      </section>

      <section class="table-section" id="history-table-section" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 class="table-title" style="margin:0">📋 Historiendaten</h3>
          <button class="csv-btn" id="csvBtnHistory">⬇ CSV</button>
        </div>
        <div class="table-wrap" id="history-table"></div>
      </section>
    </div>

    <footer style="text-align:center;color:var(--muted);font-size:.7rem;padding:16px">
        Verbrauchsmonitor  · Auto-Refresh <span id="refreshInterval">60</span>s
    </footer>
  `;
}
