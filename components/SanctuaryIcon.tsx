/**
 * Sanctuary icon set — Dhikrly's own glyphs, drawn from Islamic architecture
 * and objects (mihrab, Kaʿbah, rub el hizb, misbaḥa, mushaf on a rehal)
 * instead of generic UI icons.
 *
 * 24 px grid · 1.7 stroke (1.9 at ≤20 px) · round caps and joins.
 * Stroke paths use `currentColor`, so icons inherit text colour.
 */

export type SanctuaryGlyph =
  | 'today'
  | 'salah'
  | 'adhkar'
  | 'tasbih'
  | 'quran'
  | 'qibla'
  | 'masjid'
  | 'halal'
  | 'sunnah'
  | 'menu'
  | 'settings'
  | 'search'
  | 'close'
  | 'back'
  | 'chevron'
  | 'check'
  | 'sunrise'
  | 'moon'
  | 'reset'
  | 'play'
  | 'pin'
  | 'scan'
  | 'plus'
  | 'lamp'
  | 'palette'
  | 'sync'
  | 'download'
  | 'offline'
  | 'unsure'
  | 'notok'
  | 'names'
  | 'dua'
  | 'library'
  | 'ramadan'
  | 'zakat'
  | 'umrah'
  | 'insights'
  | 'qada';

/** Circle as a path segment, so a glyph's filled parts fit one `<path>`. */
export function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

function beadRing(): string {
  let d = '';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    d += circlePath(
      Number((12 + 5.2 * Math.cos(a)).toFixed(2)),
      Number((9.6 + 5.2 * Math.sin(a)).toFixed(2)),
      1.25,
    );
  }
  return d;
}

const CRESCENT = 'M14.5 4.2a7.8 7.8 0 1 0 5.3 11.2 6.2 6.2 0 0 1-5.3-11.2Z';
const OCTAGON = 'M8.4 3h7.2L21 8.4v7.2L15.6 21H8.4L3 15.6V8.4Z';

export const SANCTUARY_GLYPHS: Record<SanctuaryGlyph, { stroke?: string; fill?: string }> = {
  today: { stroke: 'M4 20V10.2L12 4l8 6.2V20Z M9.6 20v-4.4a2.4 2.4 0 0 1 4.8 0V20' },
  salah: { stroke: 'M4 20.5h16 M6.5 20.5v-9a5.5 5.5 0 0 1 11 0v9 M12 3v3 M10 20.5v-4.5a2 2 0 0 1 4 0v4.5' },
  adhkar: { stroke: CRESCENT, fill: circlePath(18.6, 5.4, 1.1) + circlePath(20.4, 8.8, 0.9) },
  tasbih: { stroke: 'M12 15v2.6 M10.4 21 12 17.6l1.6 3.4', fill: beadRing() },
  quran: {
    stroke:
      'M3.5 5.5c3-.9 5.8-.4 8.5 1.6 2.7-2 5.5-2.5 8.5-1.6v8.6c-3-.9-5.8-.4-8.5 1.6-2.7-2-5.5-2.5-8.5-1.6Z M12 7.1v8.6 M7.5 20.5l9-4.6 M16.5 20.5l-9-4.6',
  },
  qibla: { stroke: 'M5 8 12 4.5 19 8v8.5L12 20l-7-3.5Z M5 8l7 3.5L19 8 M12 11.5V20 M5 10.7l7 3.5 7-3.5' },
  masjid: {
    stroke: 'M3 20.5h18 M5 20.5V15h10v5.5 M5 15a5 5 0 0 1 10 0 M10 10V8.4 M18.5 20.5V9.5 M17.2 9.5h2.6 M18.5 9.5V6',
  },
  halal: { stroke: `${OCTAGON} M8.4 12.2l2.5 2.5 4.7-5` },
  sunnah: { stroke: 'M7 7h10v10H7Z M12 4.9 19.1 12 12 19.1 4.9 12Z', fill: circlePath(12, 12, 1.4) },
  menu: { stroke: 'M4 7h16 M4 12h10 M4 17h16', fill: 'M18 10.2 19.8 12 18 13.8 16.2 12Z' },
  settings: { stroke: 'M4 7h16 M4 17h16', fill: 'M9 4.8 11.2 7 9 9.2 6.8 7Z M15 14.8 17.2 17 15 19.2 12.8 17Z' },
  search: { stroke: 'M8.6 4h4.8l3.4 3.4v4.8l-3.4 3.4H8.6l-3.4-3.4V7.4Z M15.6 15.6 20 20' },
  close: { stroke: 'M6 6l12 12M18 6 6 18' },
  back: { stroke: 'M15 5l-7 7 7 7' },
  chevron: { stroke: 'M9 6l6 6-6 6' },
  check: { stroke: 'M5 12.5l4.5 4.5L19 7' },
  sunrise: { stroke: 'M3 18h18 M6.5 18a5.5 5.5 0 0 1 11 0 M12 7v2.5 M5.4 10.9 7 12.5 M18.6 10.9 17 12.5' },
  moon: { stroke: CRESCENT },
  reset: { stroke: 'M5 12a7 7 0 1 0 2.1-5 M5 4.5V8h3.5' },
  play: { fill: 'M8 5.5v13L18.5 12Z' },
  pin: { stroke: 'M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z', fill: circlePath(12, 10, 2) },
  scan: {
    stroke:
      'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8 M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8 M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16 M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16 M7.5 8.5v7 M10.5 8.5v7 M13.5 8.5v7 M16.5 8.5v7',
  },
  plus: { stroke: 'M12 5v14 M5 12h14' },
  lamp: {
    stroke: 'M10 3.5h4 M12 2v1.5 M8.5 7h7l-1.2 9.5H9.7Z M8.5 7l1.5-3.5 M15.5 7 14 3.5 M10.5 20.5h3 M9.7 16.5l.8 4 M14.3 16.5l-.8 4',
    fill: circlePath(12, 11.5, 1.3),
  },
  palette: {
    stroke:
      'M12 3.5a8.5 8.5 0 1 0 0 17c1.1 0 1.8-.8 1.8-1.8 0-1.4-1.3-1.6-1.3-2.9 0-1 .8-1.8 1.8-1.8h2.3a3.9 3.9 0 0 0 3.9-3.9c0-3.7-3.8-6.6-8.5-6.6Z',
    fill: circlePath(8, 10, 1.2) + circlePath(11.5, 7.2, 1.2) + circlePath(15.5, 8.8, 1.2),
  },
  sync: { stroke: 'M5 10a7 7 0 0 1 12.5-3.5 M19 14a7 7 0 0 1-12.5 3.5 M17.5 3v3.5H14 M6.5 21v-3.5H10' },
  download: { stroke: 'M12 4v11 M7.5 10.5 12 15l4.5-4.5 M5 19.5h14' },
  offline: {
    stroke: 'M4 9.5a12 12 0 0 1 4.3-2.9 M20 9.5a12 12 0 0 0-6.6-3.3 M7 13a7.5 7.5 0 0 1 3-1.8 M17 13a7.5 7.5 0 0 0-1.6-1.1 M3.5 3.5l17 17',
    fill: circlePath(12, 17.5, 1.4),
  },
  unsure: { stroke: `${OCTAGON} M12 7.5v5.5`, fill: circlePath(12, 16.3, 1.1) },
  notok: { stroke: `${OCTAGON} M9 9l6 6 M15 9l-6 6` },
  names: {
    stroke: `${circlePath(12, 12, 8.5)} M9.2 9.2h5.6v5.6H9.2Z M12 8l4 4-4 4-4-4Z`,
  },
  dua: {
    stroke:
      'M7.5 20.5v-4.2L4.6 11a1.4 1.4 0 0 1 2.4-1.4l2.2 3.1V5.2a1.3 1.3 0 0 1 2.6 0v8 M16.5 20.5v-4.2l2.9-5.3a1.4 1.4 0 0 0-2.4-1.4l-2.2 3.1V5.2a1.3 1.3 0 0 0-2.6 0',
  },
  library: { stroke: 'M4 20.5h16 M5.5 20.5V6 M9.5 20.5V4 M5.5 9h4 M13 20.5l2.6-14.2 3.6.7-2.6 13.5' },
  ramadan: {
    stroke: 'M13 4.5a7.5 7.5 0 1 0 6 11.2 6 6 0 0 1-6-11.2Z',
    fill: 'M18.2 4.2l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z',
  },
  zakat: {
    stroke: 'M12 4v16 M8 20.5h8 M5 8h14 M5 8l-2.5 6a2.5 2.5 0 0 0 5 0Z M19 8l-2.5 6a2.5 2.5 0 0 0 5 0Z',
    fill: circlePath(12, 4, 1.3),
  },
  umrah: { stroke: 'M9.5 7.5h5v5.5h-5Z M9.5 9.3h5 M3.5 13.5a8.5 3.8 0 1 0 17 0a8.5 3.8 0 1 0-17 0' },
  insights: {
    stroke:
      'M3.5 20.5h17 M5.5 20.5v-6a1.6 1.6 0 0 1 3.2 0v6 M10.4 20.5V9a1.6 1.6 0 0 1 3.2 0v11.5 M15.3 20.5v-8.5a1.6 1.6 0 0 1 3.2 0v8.5',
  },
  qada: { stroke: 'M5 6h14v14H5Z M5 10h14 M9 3.5v4 M15 3.5v4 M9.5 15l2 2 3.5-3.8' },
};

export interface SanctuaryIconProps {
  glyph: SanctuaryGlyph;
  /** Rendered size in px (square). Default 24. */
  size?: number;
  className?: string;
  /** Accessible name. Omit for decorative icons (they are then aria-hidden). */
  title?: string;
}

export default function SanctuaryIcon({ glyph, size = 24, className, title }: SanctuaryIconProps) {
  const { stroke, fill } = SANCTUARY_GLYPHS[glyph];
  const strokeWidth = size <= 20 ? 1.9 : 1.7;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {stroke ? (
        <path
          d={stroke}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {fill ? <path d={fill} fill="currentColor" /> : null}
    </svg>
  );
}
