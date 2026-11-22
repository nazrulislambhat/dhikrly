'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Clock, Heart, AlertTriangle, X } from 'lucide-react';

interface HardenedLockWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  dark?: boolean;
  currentCount?: number;
  target?: number;
}

export default function HardenedLockWarningModal({
  isOpen,
  onClose,
  onConfirm,
  dark,
  currentCount = 0,
  target = 10_000,
}: HardenedLockWarningModalProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof dark === 'boolean') return dark;
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkDark = () => {
      setIsDarkMode(
        typeof dark === 'boolean'
          ? dark
          : document.documentElement.classList.contains('dark'),
      );
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [dark]);

  if (!isOpen) return null;

  const handleStart = () => {
    if (!acknowledged) return;
    onConfirm();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hardened-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
    >
      <div
        className={`relative w-full max-w-lg max-h-[min(90dvh,42rem)] flex flex-col rounded-3xl border border-[#DDB771]/40 ${
          isDarkMode
            ? 'dark bg-gradient-to-b from-[#073B3A] via-[#052928] to-[#041D1C] text-[#F2F8EE] shadow-[0_25px_60px_rgba(0,0,0,0.7)]'
            : 'bg-gradient-to-b from-white via-[#f8faf8] to-[#edf7f2] text-stone-900 shadow-2xl'
        } overflow-hidden transition-all my-auto`}
      >
        {/* Header with Sanctuary Shield Emblem (Pinned, Never Scrolled Out or Cut Off) */}
        <div className="shrink-0 flex items-center justify-between gap-3 p-3.5 sm:p-5 border-b border-border/40 dark:border-white/10">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-2xl bg-[#0B6E4F]/20 text-[#0B6E4F] border border-[#0B6E4F]/30 shrink-0 shadow-xs">
              <Lock className="h-5 w-5 text-[#DDB771] dark:text-[#E8C88B]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 dark:border-[#DDB771]/50 bg-amber-500/10 dark:bg-[#DDB771]/20 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-[#E8C88B]">
                <AlertTriangle className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                <span>Solemn Focus Commitment</span>
              </span>
              <h2
                id="hardened-warning-title"
                className="text-sm sm:text-lg font-extrabold tracking-tight mt-0.5 text-ink dark:text-[#F8FCF5] truncate"
              >
                Hardened 10K Astaghfār Mode
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="cancel-hardened-lock-x-btn"
            onClick={onClose}
            aria-label="Cancel and return"
            className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE] hover:border-[#0B6E4F]/50 transition cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Explanatory Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 text-xs text-muted leading-relaxed">
          <div className="rounded-2xl border border-amber-500/30 dark:border-[#DDB771]/40 bg-amber-500/10 dark:bg-[#DDB771]/15 p-3 sm:p-3.5 space-y-1">
            <h3 className="font-bold text-amber-900 dark:text-[#E8C88B] text-xs flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-[#E8C88B] shrink-0" />
              <span>Device Locked · No In-App Exit Option</span>
            </h3>
            <p className="text-amber-950/90 dark:text-[#F2F8EE]/90 leading-relaxed text-[11px] sm:text-xs">
              Once initiated, Dhikrly locks into full-screen distraction-free mode. There is{' '}
              <strong className="text-amber-900 dark:text-[#E8C88B] font-bold">no exit, cancel, or back button</strong>. The lock only lifts when you reach{' '}
              <strong className="text-amber-900 dark:text-[#E8C88B] font-bold">10,000 Astaghfār</strong> or when the <strong className="text-amber-900 dark:text-[#E8C88B] font-bold">2-hour window</strong> elapses.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl border border-border/80 dark:border-[#0B6E4F]/30 bg-surface/80 dark:bg-[#073B3A]/70 p-2.5 sm:p-3 space-y-1">
              <span className="font-bold text-ink dark:text-[#F8FCF5] flex items-center gap-1 text-[11px]">
                <Clock className="h-3 w-3 text-[#0B6E4F]" />
                Fixed 2-Hour Duration
              </span>
              <p className="text-[10.5px] sm:text-[11px] text-muted dark:text-[#A7D1C0] leading-relaxed">
                Session duration is fixed at exactly 2 hours (120 mins). Minimum recommended devotion length is 1.5 hours (90 mins).
              </p>
            </div>

            <div className="rounded-xl border border-border/80 dark:border-[#0B6E4F]/30 bg-surface/80 dark:bg-[#073B3A]/70 p-2.5 sm:p-3 space-y-1">
              <span className="font-bold text-ink dark:text-[#F8FCF5] flex items-center gap-1 text-[11px]">
                <Heart className="h-3 w-3 text-[#0B6E4F]" />
                Only Escape Hatch
              </span>
              <p className="text-[10.5px] sm:text-[11px] text-muted dark:text-[#A7D1C0] leading-relaxed">
                Modeled after focus and proctoring environments. The only escape is clearing your browser/PWA cache or uninstalling Dhikrly.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/10 p-2.5 sm:p-3 text-[11px] space-y-1">
            <strong className="text-[#0B6E4F] font-bold block text-xs">Spiritual Niyyah (Intention):</strong>
            <p className="italic text-muted dark:text-[#C3E2D4] text-[10.5px] sm:text-[11px]">
              “Enter with a sincere heart, turning completely to Allah alone, seeking pardon for every past slip and divine relief for every distress.”
            </p>
            <p className="font-semibold text-muted dark:text-[#A7D1C0] text-[10px] pt-0.5">
              Current progress: <span className="font-mono text-ink dark:text-[#F8FCF5] font-bold">{currentCount.toLocaleString()}</span> / {target.toLocaleString()} Astaghfār
            </p>
          </div>

          {/* User Explicit Acknowledgment Checkbox (Touch target >= 44px) */}
          <label
            htmlFor="hardened-lock-ack-checkbox"
            className="flex min-h-11 items-center gap-2.5 sm:gap-3 rounded-2xl border border-border dark:border-[#0B6E4F]/30 bg-surface dark:bg-[#073B3A]/80 p-2.5 sm:p-3 cursor-pointer transition select-none hover:border-[#0B6E4F]/60 shadow-xs"
          >
            <input
              id="hardened-lock-ack-checkbox"
              type="checkbox"
              data-testid="hardened-lock-ack-checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="h-5 w-5 rounded-md border-border text-[#0B6E4F] focus:ring-[#0B6E4F] cursor-pointer accent-[#0B6E4F] shrink-0"
            />
            <span className="text-[11px] sm:text-xs font-bold text-ink dark:text-[#F8FCF5] leading-snug">
              I understand that I cannot exit this mode for 2 hours or until I complete 10,000 Astaghfār.
            </span>
          </label>
        </div>

        {/* Action Buttons (Pinned to Bottom, Never Cut Off) */}
        <div className="shrink-0 border-t border-border/40 dark:border-white/10 p-3 sm:p-4 bg-surface/50 dark:bg-[#041D1C]/60 flex flex-col-reverse sm:flex-row items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            data-testid="cancel-hardened-lock-btn"
            onClick={onClose}
            className="w-full sm:w-auto inline-flex min-h-10 sm:min-h-11 items-center justify-center rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] px-4 text-xs font-bold text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE] transition cursor-pointer"
          >
            Cancel · Not Ready Yet
          </button>

          <button
            type="button"
            data-testid="confirm-hardened-lock-btn"
            onClick={handleStart}
            disabled={!acknowledged}
            className="w-full sm:w-auto inline-flex min-h-10 sm:min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DDB771]/60 bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#042625] px-5 sm:px-6 text-xs font-extrabold text-white shadow-lg hover:shadow-[0_0_25px_rgba(11,110,79,0.4)] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer active:scale-95"
          >
            <Lock className="h-4 w-4 text-[#DDB771]" aria-hidden="true" />
            <span>Bismillāh · Lock Screen &amp; Begin</span>
          </button>
        </div>
      </div>
    </div>
  );
}
