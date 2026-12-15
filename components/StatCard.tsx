'use client';

import type { Accent } from '@/types';
import { InlayFlower } from '@/components/parchinkari/Ornaments';

interface StatCardProps {
  label: string;
  value: string | number;
  dark: boolean;
  accent: Accent;
}

export default function StatCard({ label, value, dark, accent }: StatCardProps) {
  const toneClass =
    accent === 'green'
      ? 'text-malachite'
      : accent === 'gold' || accent === 'amber'
        ? 'text-lapis'
        : accent === 'purple'
          ? 'text-carnelian'
          : 'text-ink';

  const flowerTone =
    accent === 'purple' || accent === 'amber' ? 'carnelian' : 'lapis';

  return (
    <div
      data-theme={dark ? 'onyx' : 'marble'}
      className="border-[1.5px] border-vein bg-bg-raised p-[var(--space-4)] text-ink"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-ink-subtle">{label}</span>
        <InlayFlower tone={flowerTone} size={16} />
      </div>
      <div
        suppressHydrationWarning
        className={`mt-2 pk-display text-[28px] leading-[1.1] font-semibold ${toneClass}`}
      >
        {value}
      </div>
    </div>
  );
}
