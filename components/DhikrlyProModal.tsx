'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coffee,
  Cpu,
  Globe,
  Heart,
  HeartHandshake,
  Server,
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
      aria-labelledby="donations-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 overflow-y-auto backdrop-blur-md bg-black/60 animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[94vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden min-w-0 ${
          dark
            ? 'bg-[#12221d] border-emerald-500/30 text-stone-100 shadow-[0_0_50px_rgba(20,40,30,0.8)]'
            : 'bg-white border-emerald-500/30 text-stone-900 shadow-2xl'
        }`}
      >
        {/* Top Decorative Banner */}
        <div className="relative bg-gradient-to-r from-emerald-950 via-[#133c30] to-emerald-900 px-4 py-5 sm:px-8 sm:py-7 text-white overflow-hidden shrink-0">
          <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />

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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300 shrink-0" />
              <span>We Work On Donations · 100% Free Waqf</span>
            </span>
          </div>

          <h2
            id="donations-modal-title"
            className="font-serif text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-100 break-words pr-8 sm:pr-0"
          >
            We Work On Donations
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-200/90 max-w-xl leading-relaxed break-words">
            Dhikrly is 100% free with no paywalls or ads. We are currently paying out of pocket for all infrastructure. It would be much easier if you donate to keep everything free.
          </p>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 min-w-0">
          {/* Honest Reality Card: Paying Out of Pocket */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 text-xs transition-all min-w-0 space-y-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-amber-950 dark:text-amber-200 text-sm">
                    We Are Paying Out of Pocket for Everything
                  </span>
                  <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                    Community Sustained
                  </span>
                </div>
                <p className="text-xs text-stone-800 dark:text-stone-200 leading-relaxed break-words">
                  Right now, <strong>we are paying out of our own pocket for everything</strong> — cloud server hosting, encrypted database sync, AI speech recognition models for Quran Hifdh recitation checking, and high-bitrate Haramayn audio streams.
                </p>
              </div>
            </div>

            {/* Why your donation matters */}
            <div className="rounded-xl border border-amber-600/20 bg-amber-50/70 dark:bg-black/30 p-3.5 space-y-2 text-stone-800 dark:text-stone-200">
              <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300 text-xs">
                <Heart className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 fill-amber-500/30" />
                <span>It Would Be Easier If You Donate</span>
              </div>
              <p className="text-[11px] leading-relaxed break-words">
                It would be so much easier if you donate. Every voluntary contribution helps cover these ongoing monthly server and compute bills so we don&apos;t have to carry the financial burden all on our own.
              </p>
              <p className="text-[11px] leading-relaxed break-words border-t border-amber-500/20 pt-2 font-medium">
                <strong>Why donate?</strong> Your support directly <strong>prevents us from having to put up a subscription modal</strong>. We want to keep Dhikrly 100% free forever for the entire Ummah. However, if server bills outgrow what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model. Donating today prevents that from happening and keeps every feature free for all believers.
              </p>
            </div>

            {/* Prominent Donation CTA */}
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-[#FFDD00] hover:bg-[#ffe533] px-5 py-2.5 text-xs font-black text-stone-950 shadow-md transition-all active:scale-95 no-underline cursor-pointer"
              >
                <Coffee className="h-4 w-4 text-stone-900 shrink-0" />
                <span>Support via Buy Me a Coffee</span>
              </a>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 text-center sm:text-right">
                One-time or monthly · Zero credit card data stored by us
              </span>
            </div>
          </div>

          {/* Out-of-Pocket Expense Breakdown */}
          <div className="min-w-0 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Where Your Donations Go (Our Out-of-Pocket Bills)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
              <div
                className={`rounded-2xl border p-3 min-w-0 space-y-1 ${
                  dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h5 className="text-xs font-bold text-[var(--app-ink)]">AI Quran Speech GPU Inference</h5>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  Real-time Whisper speech models that listen to your recitation and catch missed ayahs.
                </p>
              </div>

              <div
                className={`rounded-2xl border p-3 min-w-0 space-y-1 ${
                  dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h5 className="text-xs font-bold text-[var(--app-ink)]">High-Availability Cloud Servers</h5>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  Edge servers powering fast prayer time calculations, Hijri calendar sync, and Qibla tracking.
                </p>
              </div>

              <div
                className={`rounded-2xl border p-3 min-w-0 space-y-1 ${
                  dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h5 className="text-xs font-bold text-[var(--app-ink)]">Haramayn Audio Streaming CDN</h5>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  Lossless streaming of Makkah rain, Madinah winds, and high-bitrate reciter audio tracks globally.
                </p>
              </div>

              <div
                className={`rounded-2xl border p-3 min-w-0 space-y-1 ${
                  dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h5 className="text-xs font-bold text-[var(--app-ink)]">Zero Ads Forever Guarantee</h5>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  We refuse to sell your data or place distracting advertisements in your sacred prayer moments.
                </p>
              </div>
            </div>
          </div>

          {/* Sincere Du'a Callout */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs flex items-start gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="space-y-1 flex-1">
              <p className="font-bold text-emerald-950 dark:text-emerald-200">
                Can&apos;t donate financially? Keep us in your du&apos;ā
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                Your sincere du&apos;ā for our team, forgiveness, and steadfastness during Sujud or Tahajjud is priceless. Sharing Dhikrly with your family and friends is also a wonderful form of Sadaqah.
              </p>
            </div>
          </div>

          {/* Unlocked Features Summary */}
          <div className="min-w-0 space-y-2 pt-1 border-t border-[var(--app-line)]">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Currently 100% Free & Unlocked For You ✨
              </h4>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                No Paywall Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
              {PRO_FEATURES.map((feature) => (
                <div
                  key={feature.id}
                  className="flex items-center gap-2 text-xs text-[var(--app-ink)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[11px] font-medium truncate">{feature.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom CTA Bar */}
        <div className="p-4 sm:p-5 border-t border-[var(--app-line)] bg-[var(--app-surface)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 min-w-0">
          <div className="text-center sm:text-left min-w-0">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <p className="text-xs font-bold text-[var(--app-ink)] truncate">
                100% Free · Sustained by Your Donations
              </p>
            </div>
            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
              Zero Subscriptions Today · Help Keep It Free Forever
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <a
              href="https://buymeacoffee.com/nazrulislambhat"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-amber-500/40 bg-[#FFDD00]/25 px-4 py-2.5 text-xs font-bold text-amber-950 dark:bg-amber-400/20 dark:text-amber-200 hover:bg-[#FFDD00]/40 transition-colors no-underline text-center cursor-pointer"
            >
              <Coffee className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>Donate</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition-all text-center cursor-pointer"
            >
              <span>Continue to Worship</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
