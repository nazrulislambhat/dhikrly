'use client';

import { Crown, Sparkles, Check, ArrowRight, ShieldCheck } from 'lucide-react';
import { openProModal } from '@/hooks/usePro';

export interface ProGateCardProps {
  title: string;
  subtitle?: string;
  description?: string;
  highlights?: string[];
  badge?: string;
  quote?: {
    arabic?: string;
    text: string;
    source: string;
  };
  className?: string;
}

export default function ProGateCard({
  title,
  subtitle = 'Dhikrly Pro Sanctuary Feature',
  description,
  highlights = [
    'Unlimited cross-device cloud synchronization',
    'Comprehensive spiritual analytics & habit tracking',
    'Priority access to all current and upcoming Pro features',
    'Sponsors 1 Student of Deen account as Sadaqah Jariyah',
  ],
  badge = 'Dhikrly Pro',
  quote,
  className = '',
}: ProGateCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/[0.08] via-surface/95 to-surface/98 p-6 sm:p-8 shadow-2xl backdrop-blur-xl ${className}`}
    >
      {/* Decorative ambient radial glow */}
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-dhikr-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xl mx-auto space-y-4">
        {/* Pro Crown Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-700 dark:text-amber-300 shadow-xs">
          <Crown className="h-3.5 w-3.5 text-amber-500 fill-current animate-pulse" />
          <span>{badge}</span>
        </div>

        {/* Feature Title */}
        <div className="space-y-1">
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-ink">
            {title}
          </h3>
          <p className="text-xs font-semibold text-amber-700/80 dark:text-amber-400/90 uppercase tracking-wider">
            {subtitle}
          </p>
        </div>

        {/* Description */}
        {description && (
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            {description}
          </p>
        )}

        {/* Highlights Checklist */}
        {highlights.length > 0 && (
          <div className="w-full text-left rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 my-2 space-y-2">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              What Dhikrly Pro Unlocks:
            </span>
            <ul className="space-y-1.5">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-ink/90 font-medium">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 mt-0.5">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Spiritual Quote Reflection */}
        {quote && (
          <div className="w-full rounded-2xl border border-border bg-surface/50 p-3.5 text-center text-xs text-muted italic">
            {quote.arabic && (
              <p className="font-arabic text-sm text-ink not-italic mb-1" dir="rtl">
                {quote.arabic}
              </p>
            )}
            <p className="leading-snug">“{quote.text}”</p>
            <span className="block text-[10px] font-semibold text-primary not-italic mt-1">
              — {quote.source}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={openProModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Crown className="h-4 w-4 fill-current" />
            <span>Unlock Dhikrly Pro</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={openProModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-2xl border border-amber-500/30 bg-surface px-4 py-3 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 transition-all cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Have a Promo Voucher?</span>
          </button>
        </div>

        {/* Zero ads commitment */}
        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Obligatory prayers remain 100% free forever · 0 Ads</span>
        </div>
      </div>
    </div>
  );
}

