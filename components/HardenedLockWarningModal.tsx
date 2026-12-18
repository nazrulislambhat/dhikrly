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
      data-theme={isDarkMode ? 'night' : 'glaze'}
      className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 sheet-scrim bg-black/75 backdrop-blur-sm overflow-y-auto ${
        isDarkMode ? 'dark' : ''
      }`}
    >
      <div
        className="relative w-full max-w-lg max-h-[min(90dvh,42rem)] flex flex-col sheet-panel rounded-t-[24px] sm:rounded-[var(--radius-card)] bg-bg text-ink shadow-dialog overflow-hidden my-auto"
      >
        {/* Header with Sanctuary Shield Emblem */}
        <div className="shrink-0 flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-hairline">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt border border-cobalt/30 shrink-0">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-saffron px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-on-saffron">
                <AlertTriangle className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                <span>Solemn Focus Commitment</span>
              </span>
              <h2
                id="hardened-warning-title"
                className="font-display text-sm sm:text-lg font-bold tracking-tight mt-0.5 text-ink truncate"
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
            className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-ink hover:border-cobalt transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Explanatory Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 text-xs text-ink-2 leading-relaxed">
          <div className="rounded-[16px] border border-saffron/45 bg-saffron-soft p-3.5 space-y-1 text-on-saffron">
            <h3 className="font-bold text-xs flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Device Locked · No In-App Exit Option</span>
            </h3>
            <p className="leading-relaxed text-[11px] sm:text-xs text-on-saffron/90">
              Once initiated, Dhikrly locks into full-screen distraction-free mode. There is{' '}
              <strong className="font-bold">no exit, cancel, or back button</strong>. The lock only lifts when you reach{' '}
              <strong className="font-bold">10,000 Astaghfār</strong> or when the <strong className="font-bold">2-hour window</strong> elapses.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-[14px] border border-hairline bg-page p-3 space-y-1">
              <span className="font-bold text-ink flex items-center gap-1.5 text-[11px]">
                <Clock className="h-3.5 w-3.5 text-cobalt" />
                Fixed 2-Hour Duration
              </span>
              <p className="text-[11px] text-ink-2 leading-relaxed">
                Session duration is fixed at exactly 2 hours (120 mins). Minimum recommended devotion length is 1.5 hours (90 mins).
              </p>
            </div>

            <div className="rounded-[14px] border border-hairline bg-page p-3 space-y-1">
              <span className="font-bold text-ink flex items-center gap-1.5 text-[11px]">
                <Heart className="h-3.5 w-3.5 text-cobalt" />
                Only Escape Hatch
              </span>
              <p className="text-[11px] text-ink-2 leading-relaxed">
                Modeled after focus and proctoring environments. The only escape is clearing your browser/PWA cache or uninstalling Dhikrly.
              </p>
            </div>
          </div>

          <div className="rounded-[14px] border border-cobalt/25 bg-cobalt-soft p-3 text-[11px] space-y-1">
            <strong className="text-cobalt font-bold block text-xs">Spiritual Niyyah (Intention):</strong>
            <p className="italic text-ink-2 text-[11px]">
              “Enter with a sincere heart, turning completely to Allah alone, seeking pardon for every past slip and divine relief for every distress.”
            </p>
            <p className="font-semibold text-ink-2 text-[10px] pt-0.5">
              Current progress: <span className="font-mono text-ink font-bold tabular-nums">{currentCount.toLocaleString()}</span> / {target.toLocaleString()} Astaghfār
            </p>
          </div>

          {/* User Explicit Acknowledgment Checkbox (Touch target >= 44px) */}
          <label
            htmlFor="hardened-lock-ack-checkbox"
            className="flex min-h-11 items-center gap-3 rounded-[16px] border border-hairline bg-page p-3 cursor-pointer transition-colors select-none hover:border-cobalt"
          >
            <input
              id="hardened-lock-ack-checkbox"
              type="checkbox"
              data-testid="hardened-lock-ack-checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="h-5 w-5 rounded border-hairline text-cobalt focus:ring-cobalt cursor-pointer accent-cobalt shrink-0"
            />
            <span className="text-[11px] sm:text-xs font-bold text-ink leading-snug">
              I understand that I cannot exit this mode for 2 hours or until I complete 10,000 Astaghfār.
            </span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="shrink-0 border-t border-hairline p-3.5 sm:p-4 bg-tile flex flex-col-reverse sm:flex-row items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            data-testid="cancel-hardened-lock-btn"
            onClick={onClose}
            className="w-full sm:w-auto z-pill z-pill-ghost min-h-11 px-4 text-xs justify-center"
          >
            Cancel · Not Ready Yet
          </button>

          <button
            type="button"
            data-testid="confirm-hardened-lock-btn"
            onClick={handleStart}
            disabled={!acknowledged}
            className="w-full sm:w-auto z-pill z-pill-primary min-h-11 px-6 text-xs justify-center disabled:opacity-40 disabled:pointer-events-none"
          >
            <Lock className="h-4 w-4 text-saffron" aria-hidden="true" />
            <span>Bismillāh · Lock Screen &amp; Begin</span>
          </button>
        </div>
      </div>
    </div>
  );
}
