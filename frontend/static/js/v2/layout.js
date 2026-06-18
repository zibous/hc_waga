// frontend/static/js/v2/layout.js
// DOM-Skelett für das Wasser/Gas Dashboard

export function buildHTMLSkeleton() {
  const root = document.getElementById('app-root');
  if (!root) return;

  root.innerHTML = `
    <div class="dashboard-container">
      <header>
        <h1>📊 Verbrauch Gas & Wasser</h1>
        <p class="subtitle">Echtzeit-Verbrauchsüberwachung · ESPHOME Meters</p>
      </header>

      <section id="live-cards" class="cd-grid"></section>

      <section class="chart-section">
        <div class="chart-header">
          <h2>📈 Verbrauchsverlauf</h2>
          <div id="ds-container"></div>
        </div>
        <div class="chart-wrap">
          <canvas id="consumptionChart"></canvas>
        </div>
      </section>

      <section id="kpi-cards" class="cd-grid"></section>

      <section class="table-section" id="closing-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 class="table-title" style="margin:0">📋 Monatsabschluss Zählerstände</h3>
          <div id="closing-pager" style="display:flex;gap:8px;align-items:center;"></div>
        </div>
        <div id="closing-content"></div>
      </section>

      <section class="table-section" id="history-table-section" style="display:none">
        <h3 class="table-title">📋 Historiendaten</h3>
        <div class="table-wrap" id="history-table"></div>
      </section>
    </div>

    <footer>
      <span>Verbrauchsmonitor · ESPHOME Meters</span>
      <span id="ts-display"></span>
    </footer>
  `;
}
