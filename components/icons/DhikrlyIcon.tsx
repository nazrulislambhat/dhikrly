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
  | 'kahf';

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
      className={cx('relative grid h-10 w-10 place-items-center rounded-[12px]', STATE_STYLE[state])}
    >
      <DhikrlyIcon name={name} size={22} />
      {state === 'done' && (
        <span className="absolute -right-1 -bottom-1 grid h-[18px] w-[18px] place-items-center rounded-full border-2 border-bg bg-tint">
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
