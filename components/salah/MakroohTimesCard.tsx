'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import type { PrayerTimesResult } from '@/types/salah';
import { getMakroohIntervals, checkMakroohStatus } from '@/lib/makroohTimes';
import { formatTime } from '@/lib/prayerTimes';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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
    <div className={`z-tile p-4 sm:p-5 ${isMakrooh ? 'border-garnet/50 bg-garnet-soft' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <KhatamStar state={isMakrooh ? 'missed' : 'qibla'} size={22} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-semibold ${isMakrooh ? 'text-garnet' : 'text-mint-ink'}`}>
                {isMakrooh ? 'Forbidden window' : 'Permissible to pray'}
              </span>
              <span className="text-ink-3">· Ṣaḥīḥ Muslim 831</span>
              {asrMethod === 'Hanafi' && (
                <span className="z-chip text-[11px] py-0.5 px-2">Ḥanafī</span>
              )}
            </div>
            <p className="mt-0.5 font-display text-sm sm:text-base font-semibold text-ink truncate">
              {isMakrooh && activeInterval
                ? `${activeInterval.name} (${minutesRemaining} min remaining)`
                : 'Voluntary prayers are permissible right now'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="z-pill z-pill-ghost h-9 text-xs shrink-0"
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide windows' : '3 forbidden times'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3 pt-3 border-t border-hairline">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {intervals.map((int) => {
              const isActive = activeInterval?.id === int.id;
              return (
                <div
                  key={int.id}
                  className={`rounded-[14px] border p-3.5 ${
                    isActive
                      ? 'border-garnet bg-garnet-soft'
                      : 'border-hairline bg-page'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-ink">{int.name}</span>
                    {isActive && (
                      <span className="text-[11px] font-semibold text-garnet">Now</span>
                    )}
                  </div>
                  <p className="arabic-ui text-xs text-ink-3 mb-1" dir="rtl" lang="ar">
                    {int.nameAr}
                  </p>
                  <p className="text-xs font-semibold tabular-nums text-garnet">
                    {formatTime(int.start, timezone)} — {formatTime(int.end, timezone)}
                  </p>
                  <p className="mt-1 text-xs text-ink-2 leading-snug">
                    {int.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-2.5 rounded-[14px] bg-saffron-soft border border-saffron/30 p-3 text-xs text-ink">
            <Info className="h-4 w-4 shrink-0 text-ink mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              The Prophet ﷺ forbade voluntary prayers during three windows: while the sun is rising, at solar zenith before noon, and while the sun sets (Ṣaḥīḥ Muslim 831).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
