/**
 * ESM-Modul zur Initialisierung und Aktualisierung des Chart.js-Diagramms.
 */
let chartInstance = null;

export function initChart(canvasId, dataset) {
    const ctx = document.getElementById(canvasId).getContext('2d');

    // Labels (Zeitstempel) und Datenreihen extrahieren
    const labels = dataset.map(item => item.zeit.substring(11, 16)); // Nur HH:MM extrahieren
    const waterData = dataset.map(item => item.wasser);
    const gasData = dataset.map(item => item.gas);
    const warmwaterData = dataset.map(item => item.warmwasser);

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                { label: 'Wasser (m³)', data: waterData, borderColor: '#38bdf8', tension: 0.3, borderWidth: 2 },
                { label: 'Gas (kWh)', data: gasData, borderColor: '#fb923c', tension: 0.3, borderWidth: 2 },
                { label: 'Warmwasser (m³)', data: warmwaterData, borderColor: '#f43f5e', tension: 0.3, borderWidth: 2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc', font: { family: 'Inter' } } }
            }
        }
    });
}

/**
 * 🔧 NEU: Aktualisiert die bestehende Chart-Instanz flüssig mit neuen Werten.
 */
export function updateChartData(newDataset) {
    if (!chartInstance) return;

    // Neue Arrays für die Achsen extrahieren
    const labels = newDataset.map(item => item.zeit.substring(11, 16));
    const waterData = newDataset.map(item => item.wasser);
    const gasData = newDataset.map(item => item.gas);
    const warmwaterData = newDataset.map(item => item.warmwasser);

    // Labels aktualisieren
    chartInstance.data.labels = labels;

    // 🔧 HIER EXAKT KORRIGIERT: Jedes Dataset (0 = Wasser, 1 = Gas, 2 = Warmwasser) wird einzeln befüllt
    chartInstance.data.datasets[0].data = waterData;
    chartInstance.data.datasets[1].data = gasData;
    chartInstance.data.datasets[2].data = warmwaterData;

    // Diagramm flüssig und ohne Flackern neu zeichnen
    chartInstance.update('none');
}
