import type { ReactNode } from 'react';
import { cx } from '@/components/ui/cx';

/**
 * Dhikrly's own icon set. Drawn on a 24px grid with a 1.75 stroke and round joins.
 * Each prayer has its own sky, so a list of prayers reads as the day itself.
 */
export type DhikrlyIconName =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha'
  | 'night'
  | 'mat'
  | 'book'
  | 'beads'
  | 'hands'
  | 'wake'
  | 'sleep'
  | 'compass'
  | 'today'
  | 'more'
  | 'search'
  | 'salawat'
  | 'kahf'
  | 'masjid'
  | 'qada'
  | 'fast'
  | 'tadabbur'
  | 'library'
  | 'names'
  | 'duas'
  | 'crescent'
  | 'kaaba'
  | 'zakat'
  | 'halal'
  | 'insights'
  | 'ambient'
  | 'settings'
  | 'log'
  | 'qibla'
  | 'bengaluru'
  | 'bell'
  | 'contrast'
  | 'archive'
  | 'key'
  | 'leaf';

const PATHS: Record<DhikrlyIconName, ReactNode> = {
  // Dawn: light on the horizon, the sun not yet up.
  fajr: (
    <>
      <path d="M3 18.5h18" />
      <path d="M6.5 18.5a5.5 5.5 0 0 1 11 0" strokeDasharray="2 2.2" />
      <path d="M12 9.5v-2M7.2 11.2l-1.3-1.3M16.8 11.2l1.3-1.3" />
    </>
  ),
  // Sunrise: the sun's edge over the horizon, rising.
  sunrise: (
    <>
      <path d="M3 18.5h18" />
      <path d="M7 18.5a5 5 0 0 1 10 0" />
      <path d="M12 4v5M9.5 6.5 12 4l2.5 2.5" />
    </>
  ),
  // Dhuhr: the sun at its height.
  dhuhr: (
    <>
      <circle cx="12" cy="10" r="3.6" />
      <path d="M12 3v1.5M12 15.5V17M5 10h1.5M17.5 10H19M7 5l1 1M16 14l1 1M17 5l-1 1M8 14l-1 1" />
      <path d="M4 20.5h16" />
    </>
  ),
  // Asr: the sun past its height, a long shadow on the ground.
  asr: (
    <>
      <circle cx="15.5" cy="8.5" r="3.2" />
      <path d="M15.5 3v1M20.5 8.5h1M19 5l.7-.7M19 12l.7.7" />
      <path d="M3 19.5h18M6 19.5v-5M6 14.5l6 5" />
    </>
  ),
  // Maghrib: the sun going down behind the horizon.
  maghrib: (
    <>
      <path d="M3 17.5h18" />
      <path d="M7 17.5a5 5 0 0 1 10 0" />
      <path d="M12 4v5M9.5 6.5 12 9l2.5-2.5" />
      <path d="M6 21h12" />
    </>
  ),
  // Isha: the crescent and one star.
  isha: (
    <>
      <path d="M15.5 4.5a7.5 7.5 0 1 0 4 13.8A6 6 0 0 1 15.5 4.5z" />
      <path d="M18.5 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
    </>
  ),
  // The last third of the night: a thin crescent among stars.
  night: (
    <>
      <path d="M13 5a7 7 0 1 0 6 11 5.5 5.5 0 0 1-6-11z" />
      <path d="M19 4.5v2M18 5.5h2M5 4v2M4 5h2" />
    </>
  ),
  // Prayer mat with a mihrab arch.
  mat: (
    <>
      <path d="M6 21V9a6 6 0 0 1 12 0v12z" />
      <path d="M9.5 21v-6.5a2.5 2.5 0 0 1 5 0V21M4.5 21h15" />
    </>
  ),
  // An open muṣḥaf on a stand.
  book: (
    <>
      <path d="M3 6.5c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0V18c-3-1.5-6-1.5-9 0-3-1.5-6-1.5-9 0z" />
      <path d="M12 6.5V18M6 21l6-3 6 3" />
    </>
  ),
  // Prayer beads: a ring of eight with a tassel.
  beads: (
    <>
      {[0, 45, 90, 135, 225, 270, 315].map((a) => (
        <circle
          key={a}
          cx={(12 + 6.5 * Math.sin((a * Math.PI) / 180)).toFixed(2)}
          cy={(10.5 - 6.5 * Math.cos((a * Math.PI) / 180)).toFixed(2)}
          r="1.45"
        />
      ))}
      <path d="M12 17v4.5M10.5 21.5h3" />
    </>
  ),
  // Hands raised in duʿāʾ.
  hands: (
    <>
      <path d="M8.5 20.5c-2-1.5-3.5-4-3.5-7V7.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V13c0 2.5-.5 5-2.5 7.5" />
      <path d="M15.5 20.5c2-1.5 3.5-4 3.5-7V7.5a1.5 1.5 0 0 0-3 0V12" />
      <path d="M16 12V5.5a1.5 1.5 0 0 0-3 0V13c0 2.5.5 5 2.5 7.5" />
    </>
  ),
  // Waking: an eye opening at first light.
  wake: (
    <>
      <path d="M3 13c2.5-3.5 5.5-5 9-5s6.5 1.5 9 5" />
      <path d="M8.5 11.5a3.5 3.5 0 0 0 7 0" />
      <path d="M12 3v2M5.5 5.5l1.2 1.2M18.5 5.5l-1.2 1.2" />
    </>
  ),
  // Before sleep: a crescent over a pillow.
  sleep: (
    <>
      <path d="M14 3.5a5.5 5.5 0 1 0 5 8.5 4.5 4.5 0 0 1-5-8.5z" />
      <path d="M3 20.5h18M4.5 20.5v-3a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 6.5l2.3 5.5-2.3 5.5-2.3-5.5z" />
    </>
  ),
  today: (
    <>
      <circle cx="12" cy="13" r="4" />
      <path d="M12 4v2M5 13H3M21 13h-2M6.3 7.3l1.4 1.4M17.7 7.3l-1.4 1.4M3 20h18" />
    </>
  ),
  more: (
    <>
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r="1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.3-4.3" />
    </>
  ),
  // Ṣalawāt: a dome with a crescent finial.
  salawat: (
    <>
      <path d="M5 20.5V14a7 7 0 0 1 14 0v6.5M3.5 20.5h17" />
      <path d="M12 7V4.5M11 3.2a1.3 1.3 0 1 0 2 0" />
    </>
  ),
  // Al-Kahf: the cave mouth.
  kahf: (
    <>
      <path d="M2.5 20.5h19" />
      <path d="M4 20.5C4 12 7.5 6 12 6s8 6 8 14.5" />
      <path d="M9 20.5v-4.5a3 3 0 0 1 6 0v4.5" />
    </>
  ),
  // Masjid: a dome and minaret over a doorway.
  masjid: (
    <>
      <path d="M3 20.5h18" />
      <path d="M6 20.5v-7h11v7" />
      <path d="M6 13.5a5.5 5.5 0 0 1 11 0" />
      <path d="M11.5 8V6.2" />
      <path d="M10 20.5v-3a1.5 1.5 0 0 1 3 0v3" />
      <path d="M19.5 20.5V9.5l.75-1.5.75 1.5v11" />
    </>
  ),
  // Qaḍāʾ: a tally being worked down.
  qada: (
    <>
      <path d="M5 5v14M9 5v14M13 5v14M17 5v14" />
      <path d="M3 15.5 20 9" />
    </>
  ),
  // Fasting: a date and the thin crescent that ends the day.
  fast: (
    <>
      <path d="M16.5 3.5a7.5 7.5 0 1 0 4 11.6A6 6 0 0 1 16.5 3.5Z" />
      <ellipse cx="9" cy="16" rx="2.2" ry="3.4" transform="rotate(-35 9 16)" />
    </>
  ),
  // Tadabbur: an open book with a mark of reflection over it.
  tadabbur: (
    <>
      <path d="M3 7.5c3-1.3 6-1.1 9 .8 3-1.9 6-2.1 9-.8V19c-3-1.3-6-1.1-9 .8-3-1.9-6-2.1-9-.8V7.5Z" />
      <path d="M12 8.3v11.5" />
      <path d="M12 2.5v2M9 3.4l.8 1.4M15 3.4l-.8 1.4" />
    </>
  ),
  // Library: three spines on a shelf, one leaning.
  library: (
    <>
      <path d="M3 20.5h18" />
      <path d="M5 20.5V6h3v14.5M9.5 20.5V4h3v16.5" />
      <path d="m14.5 7.2 2.9-.8 3.6 13.4-2.9.8z" />
    </>
  ),
  // 99 Names: a ring of beads around a point of light.
  names: (
    <>
      <circle cx="12" cy="12" r="8" strokeDasharray="0.1 3.1" strokeWidth="2.6" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  // Duʿāʾ: a page with written lines and a folded corner.
  duas: (
    <>
      <path d="M6 3.5h8.5L18 7v13.5H6z" />
      <path d="M14.5 3.5V7H18" />
      <path d="M9 11h6M9 14h6M9 17h3.5" />
    </>
  ),
  // Ramaḍān: crescent and a hanging lantern.
  crescent: (
    <>
      <path d="M13 3.5a8.5 8.5 0 1 0 7.5 12.4A6.8 6.8 0 0 1 13 3.5Z" />
      <path d="M18 3v3M16.5 6h3l.5 1.5-.5 3h-3l-.5-3z" />
    </>
  ),
  // Ḥajj and ʿUmrah: the Kaʿbah with its band.
  kaaba: (
    <>
      <path d="M4 8.5 12 5l8 3.5v10L12 21l-8-2.5z" />
      <path d="M4 8.5 12 12l8-3.5M12 12v9" />
      <path d="M4 11.5 12 15l8-3.5" />
    </>
  ),
  // Zakāt: coins stacked, one given away.
  zakat: (
    <>
      <ellipse cx="9" cy="17" rx="5" ry="2" />
      <path d="M4 17v-3c0-1.1 2.2-2 5-2s5 .9 5 2v3" />
      <path d="M4 14c0 1.1 2.2 2 5 2s5-.9 5-2" />
      <circle cx="17.5" cy="7.5" r="3" />
      <path d="M17.5 13.5v-3" />
    </>
  ),
  // Halal scanner: a barcode inside scan corners.
  halal: (
    <>
      <path d="M3 8V4.5h3.5M17.5 4.5H21V8M21 16v3.5h-3.5M6.5 19.5H3V16" />
      <path d="M7.5 8v8M10 8v8M12.5 8v8M16.5 8v8M14.5 8v5" />
    </>
  ),
  // Insights: weekly bars with the latest one taller.
  insights: (
    <>
      <path d="M3 20.5h18" />
      <path d="M6 20.5v-5M10 20.5v-8M14 20.5v-6M18 20.5V7" />
    </>
  ),
  // Ambient: sound rising and falling.
  ambient: (
    <>
      <path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2M21 12h.01" />
    </>
  ),
  // Settings: three sliders.
  settings: (
    <>
      <path d="M4 7h8M16 7h4M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="14" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  // Prayer log: a calendar page with days marked.
  log: (
    <>
      <rect x="4" y="5" width="16" height="15.5" rx="2.5" />
      <path d="M4 9.5h16M8.5 3v4M15.5 3v4" />
      <path d="m8.5 14.2 1.8 1.8 3.4-3.6" />
    </>
  ),
  // Qibla: a needle pointing to a small Kaʿbah.
  // Bengaluru: a domed civic hall with a colonnade, after the city's Vidhana Soudha.
  bengaluru: (
    <>
      <path d="M2.5 20.5h19" />
      <path d="M4.5 20.5v-6.5h15v6.5" />
      <path d="M3.5 14h17" />
      <path d="M8 20.5v-3.5M12 20.5v-3.5M16 20.5v-3.5" />
      <path d="M9.25 14v-2.25h5.5V14" />
      <path d="M9.75 11.75a2.25 2.25 0 0 1 4.5 0" />
      <path d="M12 9.5V7.25" />
      <path d="M5.25 14a1.25 1.25 0 0 1 2.5 0M16.25 14a1.25 1.25 0 0 1 2.5 0" />
    </>
  ),
  qibla: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 12 3.5-6" />
      <rect x="14.4" y="3.3" width="3" height="3" rx=".5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  // Reminders: a bell with its clapper.
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  // Appearance: a circle half light, half dark.
  contrast: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor" stroke="none" />
    </>
  ),
  // Data: a box of kept things.
  archive: (
    <>
      <rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2" />
      <path d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9" />
      <path d="M10 13h4" />
    </>
  ),
  // Account: a key.
  key: (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h8.5M17.5 12v3M20.5 12v2.5" />
    </>
  ),
  // About: a single leaf.
  leaf: (
    <>
      <path d="M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14Z" />
      <path d="M5 19 13 11" />
    </>
  ),
};

export function DhikrlyIcon({ name, size = 24, strokeWidth = 1.75, className }: { name: DhikrlyIconName; size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cx('flex-none', className)}
    >
      {PATHS[name]}
    </svg>
  );
}

export type IconState = 'done' | 'next' | 'later' | 'missed';

const STATE_LABEL: Record<IconState, string> = { done: 'Done', next: 'Next', later: 'Not yet', missed: 'Missed' };
const STATE_STYLE: Record<IconState, string> = {
  done: 'bg-tint text-on-tint',
  next: 'bg-tint-soft text-tint shadow-[inset_0_0_0_2px_var(--tint)]',
  later: 'bg-alt text-ink-2',
  missed: 'bg-danger-soft text-danger',
};

/**
 * An icon in a rounded square whose fill says the state: solid tint when done,
 * ringed when next, grey when later, red when missed. Used in place of radio circles.
 */
export function StateIcon({ name, state, label }: { name: DhikrlyIconName; state: IconState; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label ?? STATE_LABEL[state]}
      data-state={state}
      className={cx('state-tile relative grid h-10 w-10 shrink-0 place-items-center rounded-[12px]', STATE_STYLE[state])}
    >
      <DhikrlyIcon name={name} size={22} />
      {state === 'done' && (
        <span className="state-badge absolute -right-1 -bottom-1 grid h-[18px] w-[18px] place-items-center rounded-full border-2 border-bg bg-tint">
          <svg width="9" height="8" viewBox="0 0 12 10" aria-hidden="true">
            <path d="M1.5 5.2l3 3 6-6.5" fill="none" stroke="var(--on-tint)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </span>
  );
}

export const PRAYER_ICON: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', DhikrlyIconName> = {
  fajr: 'fajr',
  dhuhr: 'dhuhr',
  asr: 'asr',
  maghrib: 'maghrib',
  isha: 'isha',
};

/** Icon for each tool, keyed by its route section. Used on the More page and in search. */
export const TOOL_ICON: Record<string, DhikrlyIconName> = {
  today: 'today',
  salah: 'mat',
  'salah-log': 'log',
  qibla: 'qibla',
  qada: 'qada',
  masjids: 'masjid',
  sunnah: 'fast',
  quran: 'book',
  tadabbur: 'tadabbur',
  books: 'library',
  adhkar: 'beads',
  'adhkar-library': 'duas',
  tasbeeh: 'beads',
  names: 'names',
  ramadan: 'crescent',
  umrah: 'kaaba',
  zakat: 'zakat',
  halal: 'halal',
  insights: 'insights',
  ambient: 'ambient',
  settings: 'settings',
};

/** A tool's icon on a quiet tile, the same size as a StateIcon. */
export function ToolIcon({ name, className }: { name: DhikrlyIconName; className?: string }) {
  return (
    <span aria-hidden="true" className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-alt text-ink', className)}>
      <DhikrlyIcon name={name} size={22} />
    </span>
  );
}
