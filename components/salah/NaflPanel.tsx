'use client';

import type { DayLog } from '@/types/salah';
import { CheckOutlineIcon } from '@/components/parchinkari/Icons';

interface NaflPanelProps {
  nafl: DayLog['nafl'];
  dark: boolean;
  onToggle: (key: keyof DayLog['nafl']) => void;
}

const NAFL = [
  { key: 'ishraq'  as const, label: 'Ishraq',          ar: 'الإشراق',  desc: '~15–20 min after sunrise', rakats: '2–4' },
  { key: 'duha'    as const, label: 'Duha (Chasht)',   ar: 'الضحى',    desc: 'Mid-morning prayer',        rakats: '2–12' },
  { key: 'awwabin' as const, label: 'Awwābīn',         ar: 'الأوابين', desc: 'After Maghrib',             rakats: '6' },
];

export default function NaflPanel({ nafl, onToggle }: NaflPanelProps) {
  return (
    <div className="pk-frame bg-bg-raised p-4">
      <h3 className="mb-3 font-display text-base font-medium text-ink">
        Nafl Prayers
      </h3>

      <div className="space-y-2">
        {NAFL.map((n) => (
          <button
            key={n.key}
            type="button"
            onClick={() => onToggle(n.key)}
            className={`flex min-h-[48px] w-full items-center gap-3 border px-3 py-3 text-left transition-colors ${
              nafl[n.key]
                ? 'border-carnelian bg-carnelian-wash'
                : 'border-line bg-bg hover:border-line-strong'
            }`}
          >
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center border transition-colors ${
                nafl[n.key]
                  ? 'border-carnelian bg-carnelian text-on-accent'
                  : 'border-line-strong bg-bg-raised'
              }`}
            >
              {nafl[n.key] && <CheckOutlineIcon className="h-3 w-3" aria-hidden="true" />}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className={`text-[13px] font-medium ${nafl[n.key] ? 'text-carnelian' : 'text-ink'}`}>
                  {n.label}
                </span>
                <span className="font-arabic text-sm text-ink-3" dir="rtl" lang="ar">
                  {n.ar}
                </span>
              </div>
              <p className="text-[11px] text-ink-3">{n.desc}</p>
            </div>

            <span className="shrink-0 font-mono text-[10px] text-ink-3">
              {n.rakats}r
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
