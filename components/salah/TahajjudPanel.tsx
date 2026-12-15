'use client';

import type { DayLog, PrayerTimesResult } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';
import { CheckOutlineIcon } from '@/components/parchinkari/Icons';

interface TahajjudPanelProps {
  tahajjud: DayLog['tahajjud'];
  times: PrayerTimesResult | null;
  timezone: string;
  dark: boolean;
  onUpdate: (patch: Partial<DayLog['tahajjud']>) => void;
}

export default function TahajjudPanel({ tahajjud, times, timezone, onUpdate }: TahajjudPanelProps) {
  return (
    <div className="pk-frame bg-bg-raised p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-medium text-ink">
            Tahajjud
          </h3>
          {times && (
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
              Last third begins: {formatTime(times.lastThirdOfNight, timezone)}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-pressed={tahajjud.prayed}
          aria-label="Toggle Tahajjud prayed"
          onClick={() => onUpdate({ prayed: !tahajjud.prayed })}
          className={`grid h-10 w-10 place-items-center border transition-colors ${
            tahajjud.prayed
              ? 'border-carnelian bg-carnelian text-on-accent'
              : 'border-line-strong bg-bg text-ink-3 hover:border-line-strong'
          }`}
        >
          {tahajjud.prayed && <CheckOutlineIcon className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {tahajjud.prayed ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              Rakats
            </label>
            <input
              type="number"
              min={2}
              max={20}
              step={2}
              value={tahajjud.rakats || ''}
              onChange={(e) => onUpdate({ rakats: Number(e.target.value) })}
              placeholder="e.g. 8"
              className="pk-field__input w-full font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              Duration (min)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              step={5}
              value={tahajjud.durationMinutes || ''}
              onChange={(e) => onUpdate({ durationMinutes: Number(e.target.value) })}
              placeholder="e.g. 30"
              className="pk-field__input w-full font-mono text-sm"
            />
          </div>
        </div>
      ) : (
        <p className="text-xs text-ink-3">
          Tap the box above to log Tahajjud for tonight
        </p>
      )}
    </div>
  );
}
