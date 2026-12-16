'use client';

import { useEffect } from 'react';
import {
  Coffee,
  Cpu,
  Globe,
  Heart,
  HeartHandshake,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { PRO_FEATURES } from '@/lib/proStorage';

interface DhikrlyProModalProps {
  dark: boolean;
  onClose: () => void;
  defaultPlan?: string;
  initialSessionId?: string;
}

export default function DhikrlyProModal({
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-black/50"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-[22px] border border-hairline bg-tile text-ink shadow-dialog overflow-hidden min-w-0">
        {/* Patterned Zellige Header Band */}
        <div className="relative z-pattern-cobalt px-5 py-5 sm:px-7 sm:py-6 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-full bg-cobalt-deep/85 text-white hover:bg-cobalt-deep transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="rounded-[18px] bg-tile border border-cobalt-deep/30 p-4 sm:p-5 max-w-lg">
            <span className="z-eyebrow text-cobalt block mb-1">100% Free Waqf</span>
            <h2
              id="donations-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-ink"
            >
              We Work On Donations
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">
              The core of Dhikrly is free and stays free. Support helps cover sync servers, audio storage, and upkeep.
            </p>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 min-w-0">
          {/* Honest Reality Card */}
          <div className="rounded-[18px] border border-saffron/40 bg-saffron-soft p-4 sm:p-5 text-xs min-w-0 space-y-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-saffron text-on-saffron">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink text-sm">
                    We Are Paying Out of Pocket for Everything
                  </span>
                  <span className="rounded-full bg-saffron px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-saffron">
                    Community Sustained
                  </span>
                </div>
                <p className="text-xs text-ink-2 leading-relaxed break-words">
                  Right now, <strong>we are paying out of our own pocket for everything</strong> — cloud server hosting, encrypted database sync, AI speech recognition models for Quran Hifdh recitation checking, and high-bitrate Haramayn audio streams.
                </p>
              </div>
            </div>

            <div className="rounded-[14px] border border-hairline bg-tile p-3.5 space-y-2 text-ink">
              <div className="flex items-center gap-1.5 font-bold text-cobalt text-xs">
                <Heart className="h-3.5 w-3.5" />
                <span>It Would Be Easier If You Donate</span>
              </div>
              <p className="text-[11px] leading-relaxed text-ink-2 break-words">
                It would be so much easier if you donate. Every voluntary contribution helps cover these ongoing monthly server and compute bills so we don&apos;t have to carry the financial burden all on our own.
              </p>
              <p className="text-[11px] leading-relaxed text-ink-2 break-words border-t border-hairline pt-2 font-medium">
                <strong>Why donate?</strong> Your support directly <strong>prevents us from having to put up a subscription modal</strong>. We want to keep Dhikrly 100% free forever for the entire Ummah. However, if server bills outgrow what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model. Donating today prevents that from happening and keeps every feature free for all believers.
              </p>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-saffron hover:brightness-95 px-5 py-2.5 text-xs font-bold text-on-saffron transition-all no-underline cursor-pointer"
              >
                <Coffee className="h-4 w-4 shrink-0" />
                <span>Support via Buy Me a Coffee</span>
              </a>
              <span className="text-[11px] text-ink-2 text-center sm:text-right">
                One-time or monthly · Zero credit card data stored by us
              </span>
            </div>
          </div>

          {/* Out-of-Pocket Expense Breakdown */}
          <div className="min-w-0 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-3 flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-cobalt" />
              <span>Where Your Donations Go (Our Out-of-Pocket Bills)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
              <div className="rounded-[16px] border border-hairline bg-tile-alt p-3 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-cobalt shrink-0" />
                  <h5 className="text-xs font-bold text-ink">AI Quran Speech GPU Inference</h5>
                </div>
                <p className="text-[11px] text-ink-2 leading-relaxed">
                  Real-time Whisper speech models that listen to your recitation and catch missed ayahs.
                </p>
              </div>

              <div className="rounded-[16px] border border-hairline bg-tile-alt p-3 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-cobalt shrink-0" />
                  <h5 className="text-xs font-bold text-ink">High-Availability Cloud Servers</h5>
                </div>
                <p className="text-[11px] text-ink-2 leading-relaxed">
                  Edge servers powering fast prayer time calculations, Hijri calendar sync, and Qibla tracking.
                </p>
              </div>

              <div className="rounded-[16px] border border-hairline bg-tile-alt p-3 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-cobalt shrink-0" />
                  <h5 className="text-xs font-bold text-ink">Haramayn Audio Streaming CDN</h5>
                </div>
                <p className="text-[11px] text-ink-2 leading-relaxed">
                  Lossless streaming of Makkah rain, Madinah winds, and high-bitrate reciter audio tracks globally.
                </p>
              </div>

              <div className="rounded-[16px] border border-hairline bg-tile-alt p-3 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-cobalt shrink-0" />
                  <h5 className="text-xs font-bold text-ink">Zero Ads Forever Guarantee</h5>
                </div>
                <p className="text-[11px] text-ink-2 leading-relaxed">
                  We refuse to sell your data or place distracting advertisements in your sacred prayer moments.
                </p>
              </div>
            </div>
          </div>

          {/* Sincere Du'a Callout */}
          <div className="rounded-[16px] border border-cobalt/30 bg-cobalt-soft p-3.5 text-xs flex items-start gap-3">
            <KhatamStar state="prayed" size={20} className="shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <p className="font-bold text-ink">
                Can&apos;t donate financially? Keep us in your du&apos;ā
              </p>
              <p className="text-[11px] text-ink-2 leading-relaxed">
                Your sincere du&apos;ā for our team, forgiveness, and steadfastness during Sujud or Tahajjud is priceless. Sharing Dhikrly with your family and friends is also a wonderful form of Sadaqah.
              </p>
            </div>
          </div>

          {/* Unlocked Features Summary */}
          <div className="min-w-0 space-y-2 pt-2 border-t border-hairline">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-3">
                Currently 100% Free &amp; Unlocked For You
              </h4>
              <span className="text-[11px] text-mint-ink font-bold">
                No Paywall Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
              {PRO_FEATURES.map((feature) => (
                <div
                  key={feature.id}
                  className="flex items-center gap-2 text-xs text-ink"
                >
                  <KhatamStar state="qibla" size={12} className="shrink-0" />
                  <span className="text-[11px] font-medium truncate">{feature.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom CTA Bar */}
        <div className="p-4 sm:p-5 border-t border-hairline bg-tile flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 min-w-0">
          <div className="text-center sm:text-left min-w-0">
            <p className="text-xs font-bold text-ink truncate">
              100% Free · Sustained by Your Donations
            </p>
            <p className="text-[10px] text-ink-2 mt-0.5">
              Zero Subscriptions Today · Help Keep It Free Forever
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <a
              href="https://buymeacoffee.com/nazrulislambhat"
              target="_blank"
              rel="noopener noreferrer"
              className="z-pill bg-saffron text-on-saffron h-10 px-4 text-xs font-semibold no-underline"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Donate</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="z-pill z-pill-primary h-10 px-5 text-xs"
            >
              <span>Continue to Worship</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
