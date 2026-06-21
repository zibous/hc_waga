// frontend/static/js/v3/icons.js

/**
 * Liefert ein mathematisch präzises Apple-Health/Lucide SVG-Icon zurück
 * @param {string} name - Name des Icons (z.B. 'energy', 'house')
 * @param {number} size - Quadratische Größe in Pixeln (Standard 16)
 * @param {string} color - CSS-Farbe (Standard "currentColor")
 * @param {string} className - Optionale CSS-Klasse für Tailwind/CSS (Standard "")
 * @param {number} opacity - Deckkraft von 0.0 bis 1.0 (Standard 1.0)
 * @param {number} marginRight - Abstand nach rechts in Pixeln (Standard 0)
 */
export function getAppleIcon(name, size = 16, color = 'currentColor', className = '', opacity = 1.0, marginRight = 0) {
  const finalStyle = `width:${size}px; height:${size}px; stroke:${color}; stroke-width:2; fill:none; stroke-linecap:round; stroke-linejoin:round; display:inline-block; vertical-align:text-bottom; flex-shrink:0; opacity:${opacity}; margin-right:${marginRight}px;`;
  const cls = className ? `class="${className}"` : '';

  const svgLibrary = {
    // --- BRAND LOGO ---
    logo: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M7 10h4M13 14h4M7 14l3-3M14 13l3-3M3 9h18M3 15h18"/></svg>`,

    // --- BASIS ICONS ---
    energy: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    trend: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="m18.7 8-5.1 5.2-2.8-2.7L7 14.3"/></svg>`,
    sync: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38"/></svg>`,
    calendar: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
    sun: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    moon: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg>`,
    radar: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v20M2 12h20"/></svg>`,
    bar: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6M3 20h18"/></svg>`,
    signal: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.59 16.11a6 6 0 0 1 6.82 0M12 20h.01"/></svg>`,
    power: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    curpower: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    week: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`,
    clock: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    co2: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242M12 12v9m-4-4h8"/></svg>`,
    tree: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="m12 2 8 13H4L12 2zM12 15v6M9 21h6"/></svg>`,
    voltage: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>`,
    ampere: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    efficiency: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M2 20h20M21 6l-7 7-4-4-6 6M21 6h-4M21 6v4"/></svg>`,
    reactive_power: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="m3 3 18 18M21 3v6M3 21h6"/></svg>`,
    symmetry: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M5 19l14-14"/></svg>`,
    car: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="15" cy="17" r="2"/></svg>`,

    // --- ENERGIE- & GEBÄUDE-ICONS ---
    house: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    drop: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    flame: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14 0-5.5 3.5-7.5 0 0 .5 4 2 5s2.17 2.97 2.17 4.73A5.5 5.5 0 0 1 12 16.5a5.5 5.5 0 0 1-3.5-2z"/></svg>`,
    gas: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    coin: `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,

    // 💧🔥 HINTERGRUND-MOTIV (Gasflamme + Puls + Wassertropfen)
    bgGasWasser: `<svg ${cls} style="${finalStyle}" viewBox="0 0 800 200">
      <!-- Gasflamme links -->
      <path d="M 170 120 C 170 90, 190 60, 205 40 C 210 55, 220 70, 225 80 C 235 65, 245 50, 245 30 C 255 55, 260 85, 245 115 C 235 130, 215 140, 205 140 C 185 140, 170 130, 170 120 Z" fill="currentColor" fill-opacity="0.15" stroke-width="4" />
      <path d="M 190 120 C 190 105, 200 90, 205 80 C 210 90, 220 105, 220 120 C 220 130, 210 135, 205 135 C 200 135, 190 130, 190 120 Z" fill="currentColor" stroke-width="3" />
      <!-- Verbindungslinie & Puls startet nach der Flamme -->
      <path d="M 50 100 L 150 100 M 260 100 L 290 100 L 305 100 L 315 50 L 330 160 L 345 20 L 360 130 L 370 100 L 410 100" stroke-width="5" />
      <!-- Puls läuft rechts weiter -->
      <path d="M 410 100 L 460 100 L 470 60 L 485 150 L 500 30 L 515 120 L 525 100 L 580 100" stroke-width="5" />
      <!-- Wassertropfen rechts -->
      <path d="M 620 115 C 620 135, 638 150, 660 150 C 682 150, 700 135, 700 115 C 700 95, 660 40, 660 40 C 660 40, 620 95, 620 115 Z" fill="currentColor" fill-opacity="0.15" stroke-width="5" />
      <!-- Kleiner Glanzpunkt im Tropfen -->
      <path d="M 640 110 C 640 100, 650 90, 655 85" stroke-width="3" />
      <path d="M 700 100 L 750 100" stroke-width="5" />
    </svg>`
  };



  return svgLibrary[name] || `<svg ${cls} style="${finalStyle}" viewBox="0 0 24 24"></svg>`;
}
