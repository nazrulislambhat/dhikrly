'use client';

import type { DayLog } from '@/types/salah';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface NaflPanelProps {
  nafl: DayLog['nafl'];
  dark: boolean;
  onToggle: (key: keyof DayLog['nafl']) => void;
}

const NAFL = [
  { key: 'ishraq' as const, label: 'Ishrāq', ar: 'الإشراق', desc: '15–20 min after sunrise', rakats: '2–4' },
  { key: 'duha' as const, label: 'Ḍuḥā', ar: 'الضحى', desc: 'Mid-morning prayer', rakats: '2–12' },
  { key: 'awwabin' as const, label: 'Awwābīn', ar: 'الأوابين', desc: 'After Maghrib', rakats: '6' },
];

export default function NaflPanel({ nafl, onToggle }: NaflPanelProps) {
  return (
    <div className="z-tile p-4 sm:p-5">
      <h3 className="mb-3 font-display text-base font-semibold text-ink">
        Nafl prayers
      </h3>

      <div className="divide-y divide-hairline">
        {NAFL.map((n) => {
          const checked = Boolean(nafl[n.key]);
          return (
            <button
              key={n.key}
              type="button"
              onClick={() => onToggle(n.key)}
              className={`flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors cursor-pointer first:pt-1 last:pb-1 ${
                checked ? 'bg-cobalt-soft/60 rounded-[10px]' : 'hover:bg-page/60 rounded-[10px]'
              }`}
            >
              <KhatamStar state={checked ? 'prayed' : 'later'} size={18} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className={`text-sm ${checked ? 'font-medium text-ink' : 'text-ink-2'}`}>
                    {n.label}
                  </span>
                  <span className="arabic-ui text-sm text-ink-3" dir="rtl" lang="ar">
                    {n.ar}
                  </span>
                </div>
                <p className="text-xs text-ink-3">{n.desc}</p>
              </div>
              <span className="shrink-0 text-xs tabular-nums text-ink-3">
                {n.rakats}r
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
