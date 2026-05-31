// In deiner static/js/chart.js
let chartInstance = null;

export function initChart(canvasId, dataArray) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    if (chartInstance) {
        chartInstance.destroy();
    }

    const labels = dataArray.map(item => item.zeit || item.zeitraum);
    const wasserDaten = dataArray.map(item => item.wasser);
    const gasDaten = dataArray.map(item => item.gas);
    const warmwasserDaten = dataArray.map(item => item.warmwasser); // 👈 Daten sind da

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Wasser Gesamt (m³)',
                    data: wasserDaten,
                    borderColor: '#38bdf8',
                    backgroundColor: 'rgba(56, 189, 248, 0.03)',
                    borderWidth: 1.8,       // 🔧 HIER GEFIXT: Schön feine Linie statt dicker Balken
                    pointRadius: 1.5,       // 🔧 NEU: Winzige Datenpunkte, damit es im Jahr nicht knubbelig aussieht
                    pointHoverRadius: 4,    // Vergrößert den Punkt leicht, wenn man mit der Maus drüberfährt
                    tension: 0.2,
                    yAxisID: 'y'
                },
                {
                    label: 'Warmwasser (m³)',
                    data: warmwasserDaten,
                    borderColor: '#f43f5e',
                    backgroundColor: 'rgba(244, 63, 94, 0.03)',
                    borderWidth: 1.8,       // 🔧 HIER GEFIXT: Feinere Warmwasser-Linie
                    pointRadius: 1.5,       // 🔧 NEU: Winzige Punkte
                    pointHoverRadius: 4,
                    tension: 0.2,
                    yAxisID: 'y'
                },
                {
                    label: 'Gas (m³)',
                    data: gasDaten,
                    borderColor: '#fb923c',
                    backgroundColor: 'rgba(251, 146, 60, 0.03)',
                    borderWidth: 1.8,       // 🔧 HIER GEFIXT: Feinere Gas-Linie
                    pointRadius: 1.5,       // 🔧 NEU: Winzige Punkte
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
                    type: 'category',
                    grid: { color: '#334155' },
                    ticks: {
                        color: '#94a3b8',
                        autoSkip: true,         // 🔧 ESSENZIELL: Überspringt überflüssige Labels
                        autoSkipPadding: 20,    // Mindestabstand in Pixeln zwischen den Texten
                        maxTicksLimit: 12,      // 🔧 NEU: Erzwingt maximal 12 Beschriftungen (z.B. 1 pro Monat)
                        maxRotation: 0,         // Hält die Schrift immer schön gerade lesbar
                        minRotation: 0
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    grid: { color: '#334155' },
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Wasser / Warmwasser m³', color: '#94a3b8' }
                },
                yGas: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Gas m³', color: '#94a3b8' }
                }
            }
        }
    });
}

// 🔧 HIER GEFIXT: Auch beim Update des Zeitraums alle drei Datasets live überschreiben
export function updateChartData(newDataArray) {
    if (!chartInstance || !newDataArray || newDataArray.length === 0) return;

    chartInstance.data.labels = newDataArray.map(item => item.zeit || item.zeitraum);

    // Index 0 = Wasser Gesamt, Index 1 = Warmwasser, Index 2 = Gas
    chartInstance.data.datasets[0].data = newDataArray.map(item => item.wasser);
    chartInstance.data.datasets[1].data = newDataArray.map(item => item.warmwasser);
    chartInstance.data.datasets[2].data = newDataArray.map(item => item.gas);

    chartInstance.update();
}
