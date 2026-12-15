'use client';

import type { PrayerName, PrayerStatus } from '@/types/salah';

export type FlowerPetalState = 'prayed' | 'next' | 'later';

export interface PrayerFlowerItem {
  name: PrayerName;
  label: string;
  timeLabel: string;
  state: FlowerPetalState;
  status?: PrayerStatus;
}

interface PrayerFlowerProps {
  prayers: PrayerFlowerItem[];
  onTogglePrayer?: (prayer: PrayerName) => void;
  variant?: 'app' | 'landing';
}

const ANGLES = [0, 72, 144, 216, 288] as const;
const LEAF_ANGLES = [36, 108, 180, 252, 324] as const;
const PETAL_PATH =
  'M125.0,125.0 C82.5,95.0 87.5,25.0 125.0,10.0 C162.5,25.0 167.5,95.0 125.0,125.0 Z';

function buildSummaryLabel(prayers: PrayerFlowerItem[]): string {
  const prayed = prayers.filter((p) => p.state === 'prayed').map((p) => p.label);
  const next = prayers.find((p) => p.state === 'next');
  const parts: string[] = [];
  if (prayed.length === 5) {
    parts.push('All five prayers prayed');
  } else if (prayed.length > 0) {
    parts.push(`${prayed.join(', ')} prayed`);
  }
  if (next) {
    parts.push(`${next.label} next`);
  }
  return parts.length > 0 ? `Today’s prayers: ${parts.join(', ')}` : 'Today’s prayers';
}

function getRadialPosition(angleDeg: number, radiusPct: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    left: `${50 + Math.cos(rad) * radiusPct}%`,
    top: `${50 + Math.sin(rad) * radiusPct}%`,
  };
}

export function PrayerFlower({
  prayers,
  onTogglePrayer,
  variant = 'app',
}: PrayerFlowerProps) {
  const ordered = ANGLES.map((angle, idx) => ({
    angle,
    item: prayers[idx],
  })).filter((entry): entry is { angle: (typeof ANGLES)[number]; item: PrayerFlowerItem } =>
    Boolean(entry.item),
  );

  const ariaLabel = buildSummaryLabel(ordered.map((e) => e.item));

  const wrapperSizeClass =
    variant === 'landing'
      ? 'w-[280px] h-[280px] sm:w-[390px] sm:h-[380px]'
      : 'w-[280px] h-[270px] sm:w-[370px] sm:h-[340px]';

  const svgSizeClass =
    variant === 'landing'
      ? 'w-[180px] h-[180px] sm:w-[300px] sm:h-[300px]'
      : 'w-[176px] h-[176px] sm:w-[250px] sm:h-[250px]';

  return (
    <div className={`relative mx-auto flex items-center justify-center ${wrapperSizeClass}`}>
      <svg
        viewBox="0 0 250 250"
        className={`${svgSizeClass} overflow-visible select-none`}
        role="img"
        aria-label={ariaLabel}
      >
        {/* Malachite leaves between petals */}
        {LEAF_ANGLES.map((angle) => (
          <ellipse
            key={angle}
            cx="125"
            cy="20"
            rx="12.5"
            ry="30"
            style={{ fill: 'var(--malachite)' }}
            transform={`rotate(${angle} 125 125)`}
          />
        ))}

        {/* Five prayer petals clockwise from top */}
        {ordered.map(({ angle, item }) => {
          const fill =
            item.state === 'prayed'
              ? 'var(--carnelian)'
              : item.state === 'next'
                ? 'var(--lapis-tint)'
                : 'var(--bg-page)';
          const stroke = item.state === 'next' ? 'var(--lapis)' : 'var(--frame)';
          const strokeWidth = item.state === 'next' ? 3 : 1.6;
          const titleState =
            item.state === 'prayed'
              ? ', prayed'
              : item.state === 'next'
                ? ', next'
                : '';

          return (
            <g
              key={item.name}
              onClick={onTogglePrayer ? () => onTogglePrayer(item.name) : undefined}
              className={onTogglePrayer ? 'cursor-pointer' : undefined}
            >
              <path
                d={PETAL_PATH}
                style={{ fill, stroke }}
                strokeWidth={strokeWidth}
                transform={`rotate(${angle} 125 125)`}
              >
                <title>{`${item.label}, ${item.timeLabel}${titleState}`}</title>
              </path>
              {item.state === 'prayed' && (
                <path
                  d="M125.0,100.0 L125.0,25.0"
                  style={{ stroke: 'var(--carnelian-deep)' }}
                  strokeWidth={1.2}
                  transform={`rotate(${angle} 125 125)`}
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })}

        {/* Jasper center */}
        <circle
          cx="125"
          cy="125"
          r="17.5"
          style={{ fill: 'var(--jasper)', stroke: 'var(--frame)' }}
          strokeWidth={1.4}
        />
      </svg>

      {/* Accessible petal labels outside each petal (also tappable >= 44px) */}
      {ordered.map(({ angle, item }) => {
        const pos = getRadialPosition(angle, variant === 'landing' ? 42 : 42.5);
        const isNext = item.state === 'next';
        const isPrayed = item.state === 'prayed';
        const commonClass =
          'absolute -translate-x-1/2 -translate-y-1/2 min-h-[var(--tap-min)] min-w-[var(--tap-min)] px-1.5 py-1 text-center bg-transparent border-0';

        const content = (
          <>
            <b
              className={`block pk-display text-[19px] sm:text-[22px] font-bold leading-none ${
                isNext ? 'text-lapis' : isPrayed ? 'text-carnelian' : 'text-ink'
              }`}
            >
              {item.label}
            </b>
            <span
              suppressHydrationWarning
              className={`block mt-1 text-[13px] leading-[1.25] whitespace-nowrap ${
                isNext ? 'text-lapis font-medium' : 'text-ink-subtle'
              }`}
            >
              {item.timeLabel}
            </span>
          </>
        );

        if (onTogglePrayer) {
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onTogglePrayer(item.name)}
              aria-pressed={isPrayed}
              aria-label={`Mark ${item.label} (${item.state === 'prayed' ? 'prayed' : item.state === 'next' ? 'next' : 'later'})`}
              className={`${commonClass} cursor-pointer`}
              style={pos}
            >
              {content}
            </button>
          );
        }

        return (
          <div key={item.name} className={commonClass} style={pos}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
