/**
 * UI-Komponenten für das Dashboard.
 * Generiert dynamisches HTML aus API-Daten mit automatischer Browser-Lokalisierung.
 */

// 1. Komponente für deine modernen KPI-Karten (Wasser, Gas etc.)
export function createKpiCard(title, mainValue, unit, subValuesHtml, icon = "💧", colorClass = "") {
    // 🔧 HIER GEFIXT: Automatische Erkennung der Einheit für die richtige Nachkommastelle & Landessprache
    const isCostOrEnergy = (unit === "€" || unit === "kWh");
    const formattedValue = Number(mainValue).toLocaleString(undefined, {
        minimumFractionDigits: isCostOrEnergy ? 2 : 3,
        maximumFractionDigits: isCostOrEnergy ? 2 : 3
    });
    return `
        <div class="card-modern ${colorClass}">
            <div class="card-header">
                <h3>${title}</h3>
                <div class="card-icon">${icon}</div>
            </div>
            <div class="value-display-large">
                ${formattedValue} <small>${unit}</small>
            </div>
            <div class="sub-values-modern">
                ${subValuesHtml}
            </div>
        </div>
    `;
}

// 2. Komponente für das Filter-Formular mit voreingestelltem heutigen Datum (Default)
export function renderFilterForm() {
    const today = new Date().toISOString().split('T')[0];
    return `
        <h3 style="font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 15px;">📅 Analyse-Zeitraum wählen</h3>
        <div class="filter-inputs" style="display: flex; gap: 15px; align-items: center; flex-wrap: wrap;">
            <label style="color: var(--text-muted);">Von: <input type="date" id="filter-start" value="${today}" style="background: var(--bg-dark); border: 1px solid #334155; color: var(--text-main); padding: 8px 12px; border-radius: 8px; font-family: inherit;"></label>
            <label style="color: var(--text-muted);">Bis: <input type="date" id="filter-end" value="${today}" style="background: var(--bg-dark); border: 1px solid #334155; color: var(--text-main); padding: 8px 12px; border-radius: 8px; font-family: inherit;"></label>
            <button id="btn-apply-filter" style="background: var(--color-water); border: none; color: var(--bg-dark); padding: 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer;">Grafik & Kacheln aktualisieren</button>
        </div>
    `;
}

// 3. Komponente für die Wärmepumpen-Ersparnis-Tabelle
export function createHeatpumpTable(comparisonData) {
    if (!comparisonData || comparisonData.length === 0) return '<p class="subtitle">Keine Daten für Wärmepumpen-Vergleich.</p>';

    // 🔧 HIER GEFIXT: Einheitliche Formatierung mit .toLocaleString(undefined, ...) über alle Tabellenzellen!
    let rows = comparisonData.map(d => {
        const gasKwh = d.gas_kwh.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const gasKosten = d.gas_kosten_euro.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const wpStrom = d.wp_strom_kwh.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const wpKosten = d.wp_kosten_euro.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const ersparnis = d.ersparnis_euro.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        return `
            <tr style="border-bottom: 1px solid #334155;">
                <td style="padding: 12px 8px;"><strong>${d.monat}</strong></td>
                <td style="padding: 12px 8px;">${gasKwh} kWh</td>
                <td style="padding: 12px 8px; color: var(--color-gas);">${gasKosten} €</td>
                <td style="padding: 12px 8px; color: var(--color-water);">${wpStrom} kWh</td>
                <td style="padding: 12px 8px;">${wpKosten} €</td>
                <td style="padding: 12px 8px; color: #4ade80;"><strong>+ ${ersparnis} €</strong></td>
            </tr>
        `;
    }).join('');

    return `
        <div class="card-modern" style="margin-top: 30px; overflow-x: auto;">
            <h3 style="margin-bottom: 15px; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted);">🔥 Virtuelle Wärmepumpen-Simulation (JAZ 3.5)</h3>
            <table style="width: 100%; border-collapse: collapse; text-align: left; color: var(--text-main);">
                <thead>
                    <tr style="border-bottom: 2px solid #334155; color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase;">
                        <th style="padding: 8px;">Monat</th>
                        <th style="padding: 8px;">Gas (Wärme)</th>
                        <th style="padding: 8px;">Kosten Gas</th>
                        <th style="padding: 8px;">WP Strom</th>
                        <th style="padding: 8px;">Kosten WP</th>
                        <th style="padding: 8px;">Ersparnis</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
        </div>
    `;
}

// 4. Universelle, kompakte Mini-Karte für Detailwerte und Stati
export function createMiniCard(title, value, label = "", icon = "💡", colorClass = "", updatedAt = "") {
    return `
        <div class="card-modern ${colorClass}" style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 75px; margin-bottom: 0;">
            <div style="display: flex; align-items: flex-start; gap: 12px;">
                <div style="font-size: 22px; opacity: 0.8; display: flex; align-items: center; margin-top: 2px;">${icon}</div>
                <div style="display: flex; flex-direction: column; gap: 2px;">
                    <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; line-height: 1.2; margin: 0;">${title}</h4>
                    ${label ? `<span style="color: var(--text-muted); font-size: 0.7rem; opacity: 0.8; line-height: 1.1;">${label}</span>` : ''}
                    ${updatedAt ? `<span style="color: var(--text-muted); font-size: 0.65rem; opacity: 0.6; display: inline; white-space: nowrap;">${updatedAt}</span>` : ''}
                </div>
            </div>
            <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-main); white-space: nowrap; text-align: right;">
                ${value}
            </div>
        </div>
    `;
}
