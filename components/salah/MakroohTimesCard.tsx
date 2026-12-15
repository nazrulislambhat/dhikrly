'use client';

import { useState } from 'react';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import type { PrayerTimesResult } from '@/types/salah';
import { getMakroohIntervals, checkMakroohStatus } from '@/lib/makroohTimes';
import { formatTime } from '@/lib/prayerTimes';

interface MakroohTimesCardProps {
  times: PrayerTimesResult;
  timezone: string;
  dark: boolean;
  now?: Date;
  asrMethod?: 'Standard' | 'Hanafi';
}

export default function MakroohTimesCard({
  times,
  timezone,
  now = new Date(),
  asrMethod = 'Standard',
}: MakroohTimesCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { isMakrooh, activeInterval, minutesRemaining } = checkMakroohStatus(times, now, asrMethod);
  const intervals = getMakroohIntervals(times, asrMethod);

  return (
    <div className="pk-frame min-w-0 max-w-full overflow-hidden bg-bg-raised p-4 text-ink sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Status indicator */}
        <div className="flex min-w-0 items-center gap-3">
          <InlayFlower
            size={24}
            stroke={isMakrooh ? 'var(--carnelian)' : 'var(--malachite)'}
            center="var(--jasper)"
            className="shrink-0"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
                  isMakrooh ? 'text-carnelian' : 'text-malachite'
                }`}
              >
                {isMakrooh ? 'Makrooh Window Active' : 'Permissible Time to Pray'}
              </span>
              <span className="font-mono text-[10px] text-ink-3">· Sahih Muslim 831</span>
              {asrMethod === 'Hanafi' && (
                <span className="pk-badge pk-badge--malachite">Ḥanafī</span>
              )}
            </div>
            <p className="mt-0.5 truncate font-display text-base font-medium text-ink">
              {isMakrooh && activeInterval
                ? `${activeInterval.name} (${minutesRemaining}m remaining)`
                : 'All voluntary & nafl prayers permissible right now'}
            </p>
          </div>
        </div>

        {/* Toggle details button */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="pk-btn min-h-[40px] shrink-0 whitespace-nowrap px-3.5 text-xs"
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide Times' : '3 Makrooh Times'}</span>
        </button>
      </div>

      {/* Expanded list of the 3 Makrooh intervals */}
      {expanded && (
        <div className="mt-4 space-y-3 border-t border-line pt-3">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {intervals.map((int) => {
              const isActive = activeInterval?.id === int.id;
              return (
                <div
                  key={int.id}
                  className={`border p-3 transition-colors ${
                    isActive
                      ? 'border-carnelian bg-carnelian-wash'
                      : 'border-line bg-bg'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-ink">{int.name}</span>
                    {isActive && (
                      <span className="pk-badge pk-badge--carnelian">ACTIVE NOW</span>
                    )}
                  </div>
                  <p className="mb-1.5 font-arabic text-xs text-ink-3" dir="rtl" lang="ar">
                    {int.nameAr}
                  </p>
                  <p className="font-mono text-xs font-medium tabular-nums text-carnelian">
                    {formatTime(int.start, timezone)} — {formatTime(int.end, timezone)}
                  </p>
                  <p className="mt-1 text-[11px] leading-tight text-ink-3">
                    {int.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border border-line bg-bg p-3 text-[11px] leading-relaxed text-ink-3">
            <strong className="font-medium text-ink">Fiqh Rule: </strong>
            The Prophet ﷺ forbade praying voluntary (nafl) prayers during these three times: while the sun is rising until it rises, at midday when the sun is at its zenith until it moves past the meridian, and while the sun is setting until it has set (Sahih Muslim 831). In the Ḥanafī school, the sunset prohibited duration begins ~10 minutes prior to Maghrib, whereas in standard calculation it is ~20 minutes.
          </div>
        </div>
      )}
    </div>
  );
}
