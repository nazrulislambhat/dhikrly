import { cx } from './cx';

/**
 * The Dhikrly mark: the D is the sun. It rises as a half sun at dawn, stands up
 * as the D at midday and sets again at dusk, while the sky behind it changes.
 * The animation lives in app/swiss/components.css (.dl-mark) and is off under
 * reduced motion, where it is the plain D on the day sky.
 *
 * The geometry is shared with the media kit (scripts/brand/build-brand.mjs).
 */
export function DhikrlyMark({
  size = 28,
  still = false,
  label,
  className,
}: {
  size?: number;
  /** Show the plain D without the day going round. */
  still?: boolean;
  /** Accessible name. Leave out when the mark sits beside the word Dhikrly. */
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-still={still || undefined}
      className={cx('dl-mark', className)}
    >
      <rect className="dl-sky" width="100" height="100" fill="var(--logo-day)" />
      <g className="dl-stars" opacity="0" fill="var(--logo-sun-day)">
        <circle cx="20" cy="22" r="1" />
        <circle cx="78" cy="18" r="1.2" />
        <circle cx="66" cy="34" r=".8" />
        <circle cx="28" cy="40" r=".8" />
        <circle cx="86" cy="46" r="1" />
      </g>
      <path className="dl-sun" d="M35 20A30 30 0 0 1 35 80Z" fill="var(--logo-sun-day)" />
      <rect className="dl-ground" y="65" width="100" height="35" fill="var(--logo-day)" transform="translate(0 40)" />
      <line
        className="dl-horizon"
        x1="12"
        y1="65"
        x2="88"
        y2="65"
        stroke="var(--logo-sun-day)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0"
      />
    </svg>
  );
}

/**
 * The wordmark: the mark stands in for the D, followed by "hikrly". Screen readers
 * hear "Dhikrly" once.
 */
export function DhikrlyLogo({
  size = 24,
  still = false,
  className,
}: {
  /** Font size of "hikrly" in px; the mark scales with it. */
  size?: number;
  still?: boolean;
  className?: string;
}) {
  const mark = Math.round(size * 1.12);
  return (
    <span
      role="img"
      aria-label="Dhikrly"
      className={cx('inline-flex items-center font-extrabold leading-none tracking-[-0.03em]', className)}
      style={{ fontSize: size, gap: Math.max(2, Math.round(size * 0.1)) }}
    >
      <DhikrlyMark size={mark} still={still} />
      <span aria-hidden="true" className="-translate-y-[0.02em]">
        hikrly
      </span>
    </span>
  );
}
