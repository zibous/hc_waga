// frontend/static/js/v2/tiles.js
// Kompakte Card-Komponenten

/**
 * SVG-Sparkline
 */
export function Sparkline(values, color = 'var(--color-water)', width = 80, height = 24) {
  if (!values || values.length < 2) return '';
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = width / (values.length - 1);

  const points = values.map((v, i) =>
    `${(i * step).toFixed(1)},${(height - 2 - ((v - min) / range) * (height - 4)).toFixed(1)}`
  ).join(' ');

  return `<svg width="${width}" height="${height}" style="display:block;flex-shrink:0;"><polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/**
 * Kompakte Info-Card mit Hero-Wert und Detail-Zeilen
 */
export function Card(title, hero, heroSub, rows = [], badge = '', badgeColor = '', sparkHtml = '') {
  let rowsHtml = rows.map(r =>
    `<div class="cd-row"><span class="cd-lbl">${r.label}</span><span class="cd-val" style="${r.color ? 'color:' + r.color : ''}">${r.value}</span></div>`
  ).join('');

  const badgeHtml = badge
    ? `<span class="cd-badge" style="background:${badgeColor || 'var(--text-muted)'}20;color:${badgeColor || 'var(--text-muted)'}">${badge}</span>`
    : '';

  return `<div class="cd">
    <div class="cd-hdr"><span class="cd-title">${title}</span>${badgeHtml}</div>
    <div class="cd-hero-row">
      <div class="cd-hero">${hero}</div>
      ${sparkHtml ? '<div class="cd-spark">' + sparkHtml + '</div>' : ''}
    </div>
    ${heroSub ? '<div class="cd-sub">' + heroSub + '</div>' : ''}
    ${rowsHtml ? '<div class="cd-rows">' + rowsHtml + '</div>' : ''}
  </div>`;
}

/**
 * Grid-Container für Cards
 */
export function CardGrid(cards) {
  return cards;
}
