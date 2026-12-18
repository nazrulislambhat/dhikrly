'use client';

import { BookOpen, CheckCircle2, Clock3, Flame, Heart } from '@/components/icons/glyphs';
import type { Accent } from '@/types';

interface StatCardProps {
  label: string;
  value: string | number;
  dark: boolean;
  accent: Accent;
}

export default function StatCard({ label, value, dark, accent }: StatCardProps) {
  const getIcon = () => {
    const l = label.toLowerCase();
    if (l.includes('total')) return <BookOpen className="h-4 w-4" />;
    if (l.includes('done')) return <CheckCircle2 className="h-4 w-4" />;
    if (l.includes('pending')) return <Clock3 className="h-4 w-4" />;
    if (l.includes('streak')) return <Flame className="h-4 w-4" />;
    return <Heart className="h-4 w-4" />;
  };

  const getAccentStyles = () => {
    switch (accent) {
      case 'green':
        return {
          icon: dark
            ? 'text-tint bg-tint-soft border border-tint/30'
            : 'text-tint bg-fill border border-tint/20',
          val: 'text-tint',
        };
      case 'gold':
      case 'amber':
        return {
          icon: dark
            ? 'text-tint bg-tint-soft border border-tint/30'
            : 'text-tint bg-tint-soft border border-tint/25',
          val: 'text-tint',
        };
      case 'purple':
        return {
          icon: dark
            ? 'text-tint bg-tint/20 border border-tint/30'
            : 'text-ink bg-tint-soft border border-tint/20',
          val: dark ? 'text-tint' : 'text-tint',
        };
      default:
        return {
          icon: dark
            ? 'text-ink-3 bg-white/5 border border-white/10'
            : 'text-ink bg-alt border border-line',
          val: dark ? 'text-ink-3' : 'text-ink',
        };
    }
  };

  const styles = getAccentStyles();

  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-line bg-alt/90 backdrop-blur-md p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-tint/40 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`grid h-8 w-8 place-items-center rounded-xl transition-transform group-hover:scale-105 ${styles.icon}`}
          aria-hidden="true"
        >
          {getIcon()}
        </span>
        <span
          suppressHydrationWarning
          className={`font-sans text-2xl font-extrabold tracking-tight tabular-nums ${styles.val}`}
        >
          {value}
        </span>
      </div>
      <div
        className={`mt-2 text-[10px] font-extrabold ${
          dark ? 'text-ink-3' : 'text-ink-2'
        }`}
      >
        {label}
      </div>
    </div>
  );
}
