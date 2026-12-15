'use client';

import type { DayLog } from '@/types/salah';
import { SUNNAH_DEF } from '@/types/salah';
import { CheckOutlineIcon } from '@/components/parchinkari/Icons';

interface SunnahPanelProps {
  sunnah: DayLog['sunnah'];
  dark: boolean;
  onToggle: (key: keyof DayLog['sunnah']) => void;
}

export default function SunnahPanel({ sunnah, onToggle }: SunnahPanelProps) {
  const done = Object.values(sunnah).filter(Boolean).length;
  const total = SUNNAH_DEF.length;

  return (
    <div className="pk-frame bg-bg-raised p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-base font-medium text-ink">
          Sunnah Prayers
        </h3>
        <span className={`pk-badge font-mono ${done === total ? 'pk-badge--malachite' : ''}`}>
          {done}/{total}
        </span>
      </div>

      <div className="space-y-2">
        {SUNNAH_DEF.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => onToggle(s.key)}
            className={`flex min-h-[44px] w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors ${
              sunnah[s.key]
                ? 'border-carnelian bg-carnelian-wash'
                : 'border-line bg-bg hover:border-line-strong'
            }`}
          >
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center border transition-colors ${
                sunnah[s.key]
                  ? 'border-carnelian bg-carnelian text-on-accent'
                  : 'border-line-strong bg-bg-raised'
              }`}
            >
              {sunnah[s.key] && <CheckOutlineIcon className="h-3 w-3" aria-hidden="true" />}
            </span>

            <span className={`flex-1 text-[13px] ${sunnah[s.key] ? 'font-medium text-carnelian' : 'text-ink-2'}`}>
              {s.label}
            </span>

            <span className="shrink-0 font-mono text-[10px] text-ink-3">
              {s.rakats}r
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
