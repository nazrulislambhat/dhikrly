'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coffee,
  Crown,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PRO_FEATURES } from '@/lib/proStorage';

interface DhikrlyProModalProps {
  dark: boolean;
  onClose: () => void;
  defaultPlan?: string;
  initialSessionId?: string;
}

export default function DhikrlyProModal({
  dark,
  onClose,
}: DhikrlyProModalProps) {
  // Close with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 overflow-y-auto backdrop-blur-md bg-black/60 animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[94vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden min-w-0 ${
          dark
            ? 'bg-[#12221d] border-emerald-500/30 text-stone-100 shadow-[0_0_50px_rgba(20,40,30,0.8)]'
            : 'bg-white border-emerald-500/30 text-stone-900 shadow-2xl'
        }`}
      >
        {/* Top Decorative Banner with Islamic Arch Effect */}
        <div className="relative bg-gradient-to-r from-emerald-900 via-[#133c30] to-emerald-950 px-4 py-5 sm:px-8 sm:py-8 text-white overflow-hidden shrink-0">
          <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-teal-400/20 blur-2xl pointer-events-none" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 mb-2 pr-8 sm:pr-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/20 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-300 shrink-0" />
              <span>100% Free Waqf · Open for the Ummah</span>
            </span>
          </div>

          <h2 id="pro-modal-title" className="font-serif text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-100 break-words pr-8 sm:pr-0">
            Everything is 100% Free Forever
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-200/90 max-w-xl leading-relaxed break-words">
            No subscriptions. No credit cards. No paywalls. All companion worship features, AI Quran coaching, and Haramayn soundscapes are fully unlocked for every Muslim worldwide.
          </p>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 min-w-0">
          {/* Halal Khidmah Covenant Banner */}
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs transition-all min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-emerald-950 dark:text-emerald-200 text-sm">
                    Zero Ads · Zero Subscriptions · Zero Tracking
                  </span>
                  <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Active for All Users
                  </span>
                </div>
                <p className="text-[11px] text-[var(--app-muted)] leading-relaxed break-words">
                  Dhikrly is built strictly for the sake of Allah as continuous charity (Sadaqah Jariyah). Every single feature — from prayer times and Quran memorization to cloud sync and studio audio — is completely accessible to every seeker of knowledge without financial barrier.
                </p>
              </div>
            </div>
          </div>

          {/* Unlocked Features Grid */}
          <div className="min-w-0 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Permanently Unlocked Companion Features ✨
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
              {PRO_FEATURES.map((feature) => (
                <div
                  key={feature.id}
                  className={`flex items-start gap-2.5 rounded-2xl border p-3 min-w-0 ${
                    dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-bold text-[var(--app-ink)] break-words">{feature.title}</h5>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight mt-0.5 break-words">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Voluntary Support / Dua */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
              <HeartHandshake className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Support Server Hosting & Du'a</span>
            </div>
            <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
              If Dhikrly benefits your spiritual journey, your sincere du’ā is our greatest reward. If you wish to voluntarily assist with server hosting costs and research, you can support us on Buy Me a Coffee.
            </p>
            <div className="pt-1">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#FFDD00]/25 px-3.5 py-1.5 text-xs font-bold text-amber-950 dark:bg-amber-400/20 dark:text-amber-200 hover:bg-[#FFDD00]/40 transition-colors shadow-xs no-underline"
              >
                <Coffee className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>Voluntary Support via Buy Me a Coffee</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom CTA Bar */}
        <div className="p-4 sm:p-5 border-t border-[var(--app-line)] bg-[var(--app-surface)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 min-w-0">
          <div className="text-center sm:text-left min-w-0">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <p className="text-xs font-bold text-[var(--app-ink)] truncate">
                All Features Unlocked For Everyone
              </p>
            </div>
            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
              100% Free · No Payment Gateway · Zero Ads Forever
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Link
              href="/insights"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--app-line)] px-4 py-2.5 text-xs font-bold text-[var(--app-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors no-underline text-center"
            >
              <span>Open Insights</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition-all text-center cursor-pointer"
            >
              <span>Start Dhikr & Worship</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
