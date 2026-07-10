// frontend/static/js/v2/chart.js
// Chart.js Verbrauchsdiagramm (Wasser, Warmwasser, Gas) mit nativen SVG-Buttons und dynamischer Trendlinie

let chartInstance = null;

// Mathematisch präzise Lucide-SVG Pfade als Path2D Definitionen für das Canvas
const SVG_PATHS = {
  line: 'M19 12 L14 17 L10 13 L5 18',
  bar: 'M18 20 L18 10 M12 20 L12 4 M6 20 L6 14'
};

// Hilfsfunktion: Berechnet eine lineare Regression (Trendlinie) für ein Daten-Array
function calculateTrendLine(data) {
  const n = data.length;
  if (n === 0) return [];

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += data[i];
    sumXY += i * data[i];
    sumXX += i * i;
  }

  // Steigung (m) und Achsenabschnitt (c) der Geraden y = mx + c
  const denominator = (n * sumXX - sumX * sumX);
  const m = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
  const c = (sumY - m * sumX) / n;

  // Generiere Trendpunkte für jeden Index
  const trendPoints = [];
  for (let i = 0; i < n; i++) {
    trendPoints.push(Number((m * i + c).toFixed(2)));
  }
  return trendPoints;
}

// Hilfsfunktion: Aktualisiert die Styling-Eigenschaften der Datasets beim Wechsel
function applyTypeStyles(chart, type) {
  const bgOpacity = type === 'bar' ? 0.4 : 0.05;
  const barRadius = type === 'bar' ? { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 } : 0;
  const pointRad = type === 'line' ? 1.5 : 0;
  const isBar = type === 'bar';

  chart.data.datasets.forEach(dataset => {
    // Die Trendlinie ignorieren, sie bleibt immer eine feine gestrichelte Linie
    if (dataset.id === 'trend') return;

    if (dataset.id === 'kaltwasser') {
      dataset.backgroundColor = `rgba(56, 189, 248, ${bgOpacity})`;
      // Im Bar-Modus: Kaltwasser bekommt unten abgerundete Ecken (unterster im Stack)
      dataset.borderRadius = isBar ? { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 } : 0;
    } else if (dataset.id === 'warmwasser') {
      dataset.backgroundColor = `rgba(244, 63, 94, ${bgOpacity})`;
      // Im Bar-Modus: Warmwasser bekommt oben abgerundete Ecken (oberster im Stack)
      dataset.borderRadius = isBar ? { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 } : 0;
    } else if (dataset.id === 'gas') {
      dataset.backgroundColor = `rgba(251, 146, 60, ${bgOpacity})`;
      dataset.borderRadius = barRadius;
    }
    dataset.pointRadius = pointRad;
  });

  // Stacking nur im Bar-Modus für Wasser-Stack aktivieren
  const yScale = chart.options.scales.y;
  if (yScale) {
    yScale.stacked = isBar;
  }
  const xScale = chart.options.scales.x;
  if (xScale) {
    xScale.stacked = isBar;
  }
}

/**
 * Initialisiert das Verbrauchsdiagramm
 * @param {string} canvasId - Die ID des HTML Canvas-Elements
 * @param {Array} dataArray - Die Verbrauchsdaten
 * @param {string} chartType - Typ des Diagramms: 'line' oder 'bar' (Standard: 'line')
 */
export function initChart(canvasId, dataArray, chartType = 'line') {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  if (chartInstance) chartInstance.destroy();

  const validTypes = ['line', 'bar'];
  let currentType = validTypes.includes(chartType) ? chartType : 'line';

  const labels = dataArray.map(item => item.zeit || item.zeitraum);
  const wasserDaten = dataArray.map(item => item.wasser);
  const gasDaten = dataArray.map(item => item.gas);
  const warmwasserDaten = dataArray.map(item => item.warmwasser);
  const kaltwasserDaten = dataArray.map(item => (item.wasser || 0) - (item.warmwasser || 0));

  // Basis-Datasets aufbauen
  // Im Bar-Modus: Kaltwasser + Warmwasser gestapelt (statt Gesamt-Wasser)
  const datasets = [
    {
      id: 'kaltwasser',
      label: 'Kaltwasser (m³)',
      data: kaltwasserDaten,
      borderColor: '#38bdf8',
      borderWidth: 1.8,
      yAxisID: 'y',
      stack: 'wasser'
    },
    {
      id: 'warmwasser',
      label: 'Warmwasser (m³)',
      data: warmwasserDaten,
      borderColor: '#f43f5e',
      borderWidth: 1.8,
      yAxisID: 'y',
      stack: 'wasser'
    },
    {
      id: 'gas',
      label: 'Gas (m³)',
      data: gasDaten,
      borderColor: '#fb923c',
      borderWidth: 1.8,
      yAxisID: 'yGas',
      stack: 'gas'
    }
  ];

  // Trendlinie hinzufügen, wenn der Zeitraum >= 20 Tage/Einträge umfasst
  if (dataArray.length >= 20) {
    // Gesamttrend: Wasser (= Kalt + Warm) + Gas
    const gesamtVerbrauch = dataArray.map(item => (item.wasser || 0) + (item.gas || 0));
    const trendDaten = calculateTrendLine(gesamtVerbrauch);

    datasets.push({
      id: 'trend',
      label: 'Trend (Gesamt)',
      data: trendDaten,
      type: 'line', // Bleibt immer eine Linie, auch im Bar-Modus
      borderColor: '#a855f7', // Violett für den Trend
      borderWidth: 1.5,
      borderDash: [5, 5], // Gefixt: Gestrichelter Linienstil
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
      yAxisID: 'y' // Nutzt die linke Y-Achse als Skala
    });
  }

  // Das offizielle HTML5-Canvas Plugin für flimmerfreie Vektor-Icons und Klickzonen
  const inlineSwitcherPlugin = {
    id: 'inlineSwitcher',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;

      const { right, top } = chartArea;
      ctx.save();

      const iconSize = 22;
      const lineX = right - 55;
      const lineY = top + 5;
      ctx.translate(lineX, lineY);

      const linePath = new Path2D(SVG_PATHS.line);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = currentType === 'line' ? '#38bdf8' : '#64748b';
      ctx.stroke(linePath);

      ctx.translate(-lineX, -lineY);

      const barX = right - 25;
      const barY = top + 5;
      ctx.translate(barX, barY);

      const barPath = new Path2D(SVG_PATHS.bar);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = currentType === 'bar' ? '#38bdf8' : '#64748b';
      ctx.stroke(barPath);

      ctx.translate(-barX, -barY);

      chart._switcherButtons = {
        line: { x: lineX, y: lineY, w: iconSize, h: iconSize },
        bar: { x: barX, y: barY, w: iconSize, h: iconSize }
      };

      ctx.restore();
    }
  };

  chartInstance = new Chart(ctx, {
    type: currentType,
    plugins: [inlineSwitcherPlugin],
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick(e, elements, chart) {
        if (!chart._switcherButtons) return;

        const x = e.native.offsetX;
        const y = e.native.offsetY;
        const btn = chart._switcherButtons;

        if (x >= btn.line.x && x <= btn.line.x + btn.line.w && y >= btn.line.y && y <= btn.line.y + btn.line.h) {
          if (currentType !== 'line') {
            currentType = 'line';
            chart.config.type = 'line';
            applyTypeStyles(chart, 'line');
            chart.update();
          }
        }
        else if (x >= btn.bar.x && x <= btn.bar.x + btn.bar.w && y >= btn.bar.y && y <= btn.bar.y + btn.bar.h) {
          if (currentType !== 'bar') {
            currentType = 'bar';
            chart.config.type = 'bar';
            applyTypeStyles(chart, 'bar');
            chart.update();
          }
        }
      },
      onHover(e, elements, chart) {
        if (!chart._switcherButtons) return;

        const x = e.native.offsetX;
        const y = e.native.offsetY;
        const btn = chart._switcherButtons;

        const overLine = (x >= btn.line.x && x <= btn.line.x + btn.line.w && y >= btn.line.y && y <= btn.line.y + btn.line.h);
        const overBar = (x >= btn.bar.x && x <= btn.bar.x + btn.bar.w && y >= btn.bar.y && y <= btn.bar.y + btn.bar.h);

        if (e.native && e.native.target) {
          e.native.target.style.cursor = (overLine || overBar) ? 'pointer' : 'default';
        }
      },
      scales: {
        x: {
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8', autoSkip: true, autoSkipPadding: 20, maxTicksLimit: 12, maxRotation: 0 }
        },
        y: {
          position: 'left',
          stacked: false,
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8' },
          title: { display: true, text: 'Kaltwasser / Warmwasser m³', color: '#94a3b8' }
        },
        yGas: {
          position: 'right',
          stacked: false,
          grid: { drawOnChartArea: false },
          ticks: { color: '#94a3b8' },
          title: { display: true, text: 'Gas m³', color: '#94a3b8' }
        }
      }
    }
  });

  applyTypeStyles(chartInstance, currentType);
  chartInstance.update();
}

/**
 * Schaltet den Diagrammtyp im laufenden Betrieb dynamisch um
 */
export function toggleChartType(newType) {
  if (!chartInstance) return;
  const validTypes = ['line', 'bar'];
  const finalType = validTypes.includes(newType) ? newType : 'line';

  chartInstance.config.type = finalType;
  applyTypeStyles(chartInstance, finalType);
  chartInstance.update();
}

/**
 * Aktualisiert die Daten des bestehenden Diagramms und berechnet den Trend neu
 * @param {Array} newDataArray - Die neuen Verbrauchsdaten
 */
export function updateChartData(newDataArray) {
  if (!chartInstance || !newDataArray || !newDataArray.length) return;

  // Kaltwasser = Wasser - Warmwasser, Warmwasser, Gas
  chartInstance.data.labels = newDataArray.map(item => item.zeit || item.zeitraum);
  chartInstance.data.datasets[0].data = newDataArray.map(item => (item.wasser || 0) - (item.warmwasser || 0));
  chartInstance.data.datasets[1].data = newDataArray.map(item => item.warmwasser);
  chartInstance.data.datasets[2].data = newDataArray.map(item => item.gas);

  // Suchen, ob bereits ein Trend-Dataset existiert
  const trendIndex = chartInstance.data.datasets.findIndex(ds => ds.id === 'trend');

  if (newDataArray.length >=20) {
    // Gesamttrend: Wasser (= Kalt + Warm) + Gas
    const gesamtVerbrauch = newDataArray.map(item => (item.wasser || 0) + (item.gas || 0));
    const neueTrendDaten = calculateTrendLine(gesamtVerbrauch);

    if (trendIndex !== -1) {
      // Bestehenden Trend aktualisieren
      chartInstance.data.datasets[trendIndex].data = neueTrendDaten;
    } else {
      // Trend dynamisch hinzufügen, falls vorher keiner da war
      chartInstance.data.datasets.push({
        id: 'trend',
        label: 'Trend (Gesamt)',
        data: neueTrendDaten,
        type: 'line',
        borderColor: '#a855f7',
        borderWidth: 1.5,
        borderDash: [5, 5], // Gefixt
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false,
        yAxisID: 'y'
      });
    }
  } else if (trendIndex !== -1) {
    // Trendlinie entfernen, falls die neuen Daten unter 30 Einträge fallen
    chartInstance.data.datasets.splice(trendIndex, 1);
  }

  chartInstance.update();
}


// ─── KOSTEN-CHART ─────────────────────────────────────────────────────────────

let costChartInstance = null;

/**
 * Initialisiert oder aktualisiert das Kostendiagramm (Stacked Bar)
 * @param {string} canvasId - Die ID des HTML Canvas-Elements
 * @param {Array} dataArray - Die Verlaufsdaten (mit kosten_wasser, kosten_gas)
 */
export function initCostChart(canvasId, dataArray) {
  const ctx = document.getElementById(canvasId);
  if (!ctx || !dataArray || !dataArray.length) return;

  const labels = dataArray.map(item => item.zeit || item.zeitraum);
  const kostenWasser = dataArray.map(item => Number((item.kosten_wasser || 0).toFixed(4)));
  const kostenGas = dataArray.map(item => Number((item.kosten_gas || 0).toFixed(4)));

  const datasets = [
    {
      label: 'Wasser (€)',
      data: kostenWasser,
      backgroundColor: 'rgba(56, 189, 248, 0.7)',
      borderColor: '#38bdf8',
      borderWidth: 1,
      borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 },
      borderSkipped: false
    },
    {
      label: 'Gas (€)',
      data: kostenGas,
      backgroundColor: 'rgba(251, 146, 60, 0.7)',
      borderColor: '#fb923c',
      borderWidth: 1,
      borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
      borderSkipped: false
    }
  ];

  if (costChartInstance) {
    costChartInstance.data.labels = labels;
    costChartInstance.data.datasets[0].data = kostenWasser;
    costChartInstance.data.datasets[1].data = kostenGas;
    costChartInstance.update();
    return;
  }

  costChartInstance = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          stacked: true,
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8', autoSkip: true, autoSkipPadding: 20, maxTicksLimit: 12, maxRotation: 0 }
        },
        y: {
          stacked: true,
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8' },
          title: { display: true, text: 'Kosten (€)', color: '#94a3b8' }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            afterBody: (items) => {
              const total = items.reduce((sum, item) => sum + item.parsed.y, 0);
              return `Gesamt: ${total.toFixed(3)} €`;
            }
          }
        }
      }
    }
  });
}
