'use client';

import type { PrayerName, PrayerTimesResult } from '@/types/salah';
import { getCurrentAndNextPrayer, formatTime } from '@/lib/prayerTimes';
import {
  DIAL_PRAYERS,
  PRAYER_LABELS,
  arcPath,
  formatCountdown,
  pointOnDial,
  timeToAngle,
} from '@/lib/prayerDial';

interface PrayerDialProps {
  times: PrayerTimesResult;
  now: Date;
  /** Prayers already logged today — drawn as filled markers. */
  logged?: Partial<Record<PrayerName, boolean>>;
  size?: number;
  timezone?: string;
}

const C = 120; // viewBox centre (0–240)
const R = 100; // ring radius
const PAD_X = 52; // room for labels left and right of the ring
const PAD_Y = 34; // room above and below
const VB_W = 240 + PAD_X * 2;
const VB_H = 240 + PAD_Y * 2;

/**
 * 24-hour prayer dial: midnight at top, noon at bottom. The bright arc runs from
 * the current prayer to now; the gold ring marks the next prayer.
 */
export default function PrayerDial({ times, now, logged = {}, size = 200, timezone }: PrayerDialProps) {
  const { current, next, nextTime } = getCurrentAndNextPrayer(times, now);
  const nowAngle = timeToAngle(now);
  const fromAngle = current ? timeToAngle(times[current]) : timeToAngle(times.isha) - 360;
  const progress = arcPath(((fromAngle % 360) + 360) % 360, nowAngle, R, C);
  const nowPoint = pointOnDial(nowAngle, R, C);
  const sunrise = pointOnDial(timeToAngle(times.sunrise), R, C);
  const label = PRAYER_LABELS[next];
  // Push every other label of a tight cluster further out so neighbours never touch.
  const staggered = new Set<string>();
  DIAL_PRAYERS.reduce<{ angle: number; far: boolean } | null>((prev, name) => {
    const angle = timeToAngle(times[name]);
    const far = prev !== null && angle - prev.angle < 34 && !prev.far;
    if (far) staggered.add(name);
    return { angle, far };
  }, null);

  return (
    <div className="relative mx-auto" style={{ width: (size * VB_W) / 240, height: (size * VB_H) / 240 }}>
      <svg
        width="100%"
        height="100%"
        viewBox={`${-PAD_X} ${-PAD_Y} ${VB_W} ${VB_H}`}
        role="img"
        aria-label={`24-hour prayer dial. Next is ${label.en} at ${formatTime(nextTime, timezone)}.`}
      >
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--app-deep-raised)" strokeWidth={12} />
        {progress ? (
          <path d={progress} fill="none" stroke="#6FCF9F" strokeWidth={12} strokeLinecap="round" />
        ) : null}
        <circle cx={sunrise.x} cy={sunrise.y} r={4} fill="var(--app-gold)">
          <title>Sunrise</title>
        </circle>
        {DIAL_PRAYERS.map((name) => {
          const angle = timeToAngle(times[name]);
          const p = pointOnDial(angle, R, C);
          // Labels sit just outside the ring and grow away from it, so prayers that
          // fall close together (Asr, Maghrib, Isha) never overlap each other.
          const t = pointOnDial(angle, R + (staggered.has(name) ? 31 : 16), C);
          const anchor = t.x < C - 6 ? 'end' : t.x > C + 6 ? 'start' : 'middle';
          const dy = t.y > C + 60 ? 10 : t.y < C - 60 ? 0 : 4;
          const isNext = name === next;
          const done = Boolean(logged[name]);
          return (
            <g key={name}>
              {isNext ? (
                <circle cx={p.x} cy={p.y} r={8} fill="var(--app-deep)" stroke="var(--app-gold)" strokeWidth={3} />
              ) : (
                <circle cx={p.x} cy={p.y} r={done ? 6 : 5} fill={done ? 'var(--app-deep-muted)' : '#3D6B61'} />
              )}
              <text
                x={t.x}
                y={t.y + dy}
                textAnchor={anchor}
                fontSize={11}
                fontWeight={600}
                fill={isNext ? 'var(--app-gold)' : 'var(--app-deep-muted)'}
                fontFamily="var(--font-ui)"
              >
                {PRAYER_LABELS[name].en}
              </text>
            </g>
          );
        })}
        <circle cx={nowPoint.x} cy={nowPoint.y} r={5} fill="#FFFFFF" />
      </svg>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-deep-fg">
        <div lang="ar" dir="rtl" className="font-arabic text-[22px] leading-6 text-gold">
          {label.ar}
        </div>
        <div className="font-display text-[30px] font-bold leading-9 tracking-tight tabular-nums" aria-live="off">
          {formatCountdown(nextTime.getTime() - now.getTime())}
        </div>
        <div className="text-[11px] text-deep-muted">until {formatTime(nextTime, timezone)}</div>
      </div>
    </div>
  );
}
