// frontend/static/js/v2/layout.js
// DOM-Skelett für das Wasser/Gas Dashboard

export function buildHTMLSkeleton() {
  const root = document.getElementById('app-root');
  if (!root) return;

  root.innerHTML = `
    <div class="header" style="position: relative; padding-right: 20px;">

        <div class="title-info">
            <h1 id="title">Verbrauch <span style="color: #f59e0b;">Gas</span> & <span style="color: #0ea5e9;">Wasser</span></h1>
            <div class="subtitle" id="subtitle">Echtzeit-Verbrauchsüberwachung · ESPHOME Meters</div>
        </div>

        <div class="header-right">
            <span id="header-update" style="font-size:.72rem;color:var(--text-muted)"></span>
        </div>

        <!-- 🌟 HIER AKTUALISIERT: Gasflamme in Gelb/Orange und Wassertropfen in Blau -->
        <div class="header-bg-wrapper" style="position: absolute; right: 20px; top: 50%; transform: translateY(-50%); pointer-events: none; z-index: 1;">
          <svg style="width: auto; height: 75px; stroke: currentColor; stroke-width: 2; fill: none; stroke-linecap: round; stroke-linejoin: round; opacity: 0.55;" viewBox="0 0 800 200">
            <!-- 🔥 Gasflamme links (Gelb/Orange mit warmem Fill) -->
            <path d="M 170 120 C 170 90, 190 60, 205 40 C 210 55, 220 70, 225 80 C 235 65, 245 50, 245 30 C 255 55, 260 85, 245 115 C 235 130, 215 140, 205 140 C 185 140, 170 130, 170 120 Z" stroke="#f59e0b" fill="#f59e0b" fill-opacity="0.2" stroke-width="4" />
            <path d="M 190 120 C 190 105, 200 90, 205 80 C 210 90, 220 105, 220 120 C 220 130, 210 135, 205 135 C 200 135, 190 130, 190 120 Z" stroke="#ef4444" fill="#ef4444" fill-opacity="0.3" stroke-width="3" />

            <!-- ⚡ Verbindungslinie & Puls (Bleibt dezent in der Textfarbe) -->
            <path d="M 50 100 L 150 100 M 260 100 L 290 100 L 305 100 L 315 50 L 330 160 L 345 20 L 360 130 L 370 100 L 410 100" stroke="currentColor" stroke-width="5" />
            <path d="M 410 100 L 460 100 L 470 60 L 485 150 L 500 30 L 515 120 L 525 100 L 580 100" stroke="currentColor" stroke-width="5" />

            <!-- 💧 Wassertropfen rechts (Klares Blau mit frischem Fill) -->
            <path d="M 620 115 C 620 135, 638 150, 660 150 C 682 150, 700 135, 700 115 C 700 95, 660 40, 660 40 C 660 40, 620 95, 620 115 Z" stroke="#0ea5e9" fill="#0ea5e9" fill-opacity="0.2" stroke-width="5" />
            <path d="M 640 110 C 640 100, 650 90, 655 85" stroke="#38bdf8" stroke-width="3" />

            <path d="M 700 100 L 750 100" stroke="currentColor" stroke-width="5" />
          </svg>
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

    <!-- 🌟 HIER NEU: Der Design-Umschalter sitzt jetzt sicher im Footer-Text -->
    <footer style="text-align:center;color:var(--muted);font-size:.7rem;padding:16px;user-select:none;">
        Verbrauchsmonitor  · Auto-Refresh <span id="refreshInterval">60</span>s
        <span style="margin: 0 8px; color: var(--border);">|</span>
        <span id="themeToggleFooter" style="cursor:pointer; font-weight:500; text-decoration:underline;">🌓 Design wechseln</span>
    </footer>
  `;
}
