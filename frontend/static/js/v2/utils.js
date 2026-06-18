// frontend/static/js/v2/utils.js
// Chart-Daten-Label-Formatierung

/**
 * Formatiert Zeitraum-Labels aus der API für die Chart-Anzeige
 */
export function formatChartLabels(verlauf, isSingleDay) {
  return verlauf.map(v => {
    let label = v.zeitraum;

    if (label && label.includes(' ')) {
      try {
        const [datum, zeit] = label.split(' ');
        const dt = datum.split('-');
        if (isSingleDay) {
          label = zeit.substring(0, 5);
        } else {
          label = `${dt[2]}.${dt[1]}.${dt[0].slice(-2)} ${zeit.substring(0, 5)}`;
        }
      } catch { /* keep original */ }
    } else if (label && label.includes('-W')) {
      try { label = 'KW ' + parseInt(label.split('W')[1], 10); } catch { /* keep */ }
    } else if (label && label.includes('-')) {
      try {
        const dt = label.split('-');
        if (dt.length === 3) label = `${dt[2]}.${dt[1]}.${dt[0].slice(-2)}`;
        else if (dt.length === 2) label = `${dt[1]}.${dt[0].slice(-2)}`;
      } catch { /* keep */ }
    }

    return { ...v, zeit: label };
  });
}
