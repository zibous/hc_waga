// frontend/static/js/v2/chart.js
// Chart.js Verbrauchsdiagramm (Wasser, Warmwasser, Gas)

let chartInstance = null;

export function initChart(canvasId, dataArray) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  if (chartInstance) chartInstance.destroy();

  const labels = dataArray.map(item => item.zeit || item.zeitraum);
  const wasserDaten = dataArray.map(item => item.wasser);
  const gasDaten = dataArray.map(item => item.gas);
  const warmwasserDaten = dataArray.map(item => item.warmwasser);

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Wasser (m³)',
          data: wasserDaten,
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.05)',
          borderWidth: 1.8,
          pointRadius: 1.5,
          pointHoverRadius: 4,
          tension: 0.2,
          yAxisID: 'y'
        },
        {
          label: 'Warmwasser (m³)',
          data: warmwasserDaten,
          borderColor: '#f43f5e',
          backgroundColor: 'rgba(244, 63, 94, 0.05)',
          borderWidth: 1.8,
          pointRadius: 1.5,
          pointHoverRadius: 4,
          tension: 0.2,
          yAxisID: 'y'
        },
        {
          label: 'Gas (m³)',
          data: gasDaten,
          borderColor: '#fb923c',
          backgroundColor: 'rgba(251, 146, 60, 0.05)',
          borderWidth: 1.8,
          pointRadius: 1.5,
          pointHoverRadius: 4,
          tension: 0.2,
          yAxisID: 'yGas'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8', autoSkip: true, autoSkipPadding: 20, maxTicksLimit: 12, maxRotation: 0 }
        },
        y: {
          position: 'left',
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8' },
          title: { display: true, text: 'Wasser / Warmwasser m³', color: '#94a3b8' }
        },
        yGas: {
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#94a3b8' },
          title: { display: true, text: 'Gas m³', color: '#94a3b8' }
        }
      }
    }
  });
}

export function updateChartData(newDataArray) {
  if (!chartInstance || !newDataArray || !newDataArray.length) return;

  chartInstance.data.labels = newDataArray.map(item => item.zeit || item.zeitraum);
  chartInstance.data.datasets[0].data = newDataArray.map(item => item.wasser);
  chartInstance.data.datasets[1].data = newDataArray.map(item => item.warmwasser);
  chartInstance.data.datasets[2].data = newDataArray.map(item => item.gas);
  chartInstance.update();
}
