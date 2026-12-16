'use client';

import type { DayLog } from '@/types/salah';
import { SUNNAH_DEF } from '@/types/salah';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface SunnahPanelProps {
  sunnah: DayLog['sunnah'];
  dark: boolean;
  onToggle: (key: keyof DayLog['sunnah']) => void;
}

export default function SunnahPanel({ sunnah, onToggle }: SunnahPanelProps) {
  const done = Object.values(sunnah).filter(Boolean).length;
  const total = SUNNAH_DEF.length;

  return (
    <div className="z-tile p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-ink">
          Sunnah prayers
        </h3>
        <span className={`text-xs font-medium tabular-nums ${done === total ? 'text-mint-ink' : 'text-ink-3'}`}>
          {done} of {total}
        </span>
      </div>

      <div className="divide-y divide-hairline">
        {SUNNAH_DEF.map((s) => {
          const checked = Boolean(sunnah[s.key]);
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onToggle(s.key)}
              className={`flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors cursor-pointer first:pt-1 last:pb-1 ${
                checked ? 'bg-cobalt-soft/60 rounded-[10px]' : 'hover:bg-page/60 rounded-[10px]'
              }`}
            >
              <KhatamStar state={checked ? 'prayed' : 'later'} size={18} />
              <span className={`flex-1 text-sm ${checked ? 'font-medium text-ink' : 'text-ink-2'}`}>
                {s.label}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-ink-3">
                {s.rakats}r
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
