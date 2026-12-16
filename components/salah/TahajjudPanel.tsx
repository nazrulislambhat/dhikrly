'use client';

import type { DayLog, PrayerTimesResult } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface TahajjudPanelProps {
  tahajjud: DayLog['tahajjud'];
  times: PrayerTimesResult | null;
  timezone: string;
  dark: boolean;
  onUpdate: (patch: Partial<DayLog['tahajjud']>) => void;
}

export default function TahajjudPanel({ tahajjud, times, timezone, onUpdate }: TahajjudPanelProps) {
  return (
    <div className="z-tile p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">Tahajjud</h3>
          {times && (
            <p className="mt-0.5 text-xs text-ink-3">
              Last third begins {formatTime(times.lastThirdOfNight, timezone)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onUpdate({ prayed: !tahajjud.prayed })}
          aria-pressed={tahajjud.prayed}
          aria-label={tahajjud.prayed ? 'Tahajjud logged' : 'Log Tahajjud'}
          className="grid h-9 w-9 place-items-center rounded-[12px] border border-hairline bg-page hover:bg-cobalt-soft transition-colors cursor-pointer"
        >
          <KhatamStar state={tahajjud.prayed ? 'prayed' : 'later'} size={20} />
        </button>
      </div>

      {tahajjud.prayed ? (
        <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-hairline">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-3">
              Rak‘āt
            </label>
            <input
              type="number"
              min={2}
              max={20}
              step={2}
              value={tahajjud.rakats || ''}
              onChange={(e) => onUpdate({ rakats: Number(e.target.value) })}
              placeholder="e.g. 8"
              className="w-full rounded-[12px] border border-hairline bg-page px-3 py-2 text-sm text-ink outline-none focus:border-cobalt"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-3">
              Minutes
            </label>
            <input
              type="number"
              min={5}
              max={180}
              step={5}
              value={tahajjud.durationMinutes || ''}
              onChange={(e) => onUpdate({ durationMinutes: Number(e.target.value) })}
              placeholder="e.g. 30"
              className="w-full rounded-[12px] border border-hairline bg-page px-3 py-2 text-sm text-ink outline-none focus:border-cobalt"
            />
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-ink-3">
          Tap the star to record Tahajjud for tonight.
        </p>
      )}
    </div>
  );
}
