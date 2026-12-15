'use client';

import React, { useEffect, useState } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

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
      return (
        document.documentElement.classList.contains('dark') ||
        document.documentElement.dataset.theme === 'onyx'
      );
    }
    return false;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkDark = () => {
      setIsDarkMode(
        typeof dark === 'boolean'
          ? dark
          : document.documentElement.classList.contains('dark') ||
              document.documentElement.dataset.theme === 'onyx',
      );
    };
    queueMicrotask(checkDark);
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[rgba(29,28,26,0.68)] overflow-y-auto"
      data-theme={isDarkMode ? 'onyx' : 'marble'}
    >
      <div
        className={`pk-frame pk-frame--raised relative w-full max-w-lg max-h-[min(90dvh,42rem)] flex flex-col p-0 bg-bg-raised text-ink ${
          isDarkMode ? 'dark' : ''
        } overflow-hidden my-auto`}
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-[var(--space-5)] py-[var(--space-4)] border-b border-vein bg-bg-panel">
          <div className="min-w-0">
            <span className="pk-badge pk-badge--prayed mb-1.5">
              Solemn Focus Commitment
            </span>
            <h2
              id="hardened-warning-title"
              className="pk-display text-[24px] sm:text-[26px] font-bold text-ink truncate m-0"
            >
              Hardened 10K Astaghfār Mode
            </h2>
          </div>

          <button
            type="button"
            data-testid="cancel-hardened-lock-x-btn"
            onClick={onClose}
            aria-label="Cancel and return"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer shrink-0"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-[var(--space-5)] space-y-4 text-[14px] text-ink-muted leading-relaxed">
          <div className="border-[1.5px] border-carnelian bg-bg-panel p-4 space-y-1.5">
            <h3 className="font-semibold text-carnelian text-[14px] m-0">
              Device Locked · No In-App Exit Option
            </h3>
            <p className="text-ink-muted leading-relaxed text-[13px] m-0">
              Once initiated, Dhikrly locks into full-screen distraction-free mode. There is{' '}
              <strong className="text-ink font-semibold">no exit, cancel, or back button</strong>. The lock only lifts when you reach{' '}
              <strong className="text-ink font-semibold">10,000 Astaghfār</strong> or when the{' '}
              <strong className="text-ink font-semibold">2-hour window</strong> elapses.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-vein bg-bg-panel p-3.5 space-y-1">
              <span className="font-semibold text-ink block text-[13px]">
                Fixed 2-Hour Duration
              </span>
              <p className="text-[13px] text-ink-subtle leading-relaxed m-0">
                Session duration is fixed at 2 hours (120 min). Minimum recommended length is 1.5 hours.
              </p>
            </div>

            <div className="border border-vein bg-bg-panel p-3.5 space-y-1">
              <span className="font-semibold text-ink block text-[13px]">
                Only Escape Hatch
              </span>
              <p className="text-[13px] text-ink-subtle leading-relaxed m-0">
                The only exit before completion is clearing browser or PWA site storage.
              </p>
            </div>
          </div>

          <div className="border-t border-b border-vein py-3 space-y-1">
            <strong className="text-ink font-semibold block text-[13px]">
              Spiritual Niyyah (Intention)
            </strong>
            <p className="font-display italic text-[17px] text-ink-muted m-0">
              “Enter with a sincere heart, turning completely to Allah alone, seeking pardon for every past slip and divine relief for every distress.”
            </p>
            <p className="text-[13px] text-ink-subtle m-0 pt-1">
              Current progress:{' '}
              <span className="font-semibold text-lapis">{currentCount.toLocaleString()}</span> /{' '}
              {target.toLocaleString()} Astaghfār
            </p>
          </div>

          <label
            htmlFor="hardened-lock-ack-checkbox"
            className="flex min-h-[var(--tap-min)] items-center gap-3 border-[1.5px] border-frame bg-bg-panel p-3 cursor-pointer select-none"
          >
            <input
              id="hardened-lock-ack-checkbox"
              type="checkbox"
              data-testid="hardened-lock-ack-checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="h-5 w-5 accent-[var(--lapis)] cursor-pointer shrink-0"
            />
            <span className="text-[13px] font-semibold text-ink leading-snug">
              I understand that I cannot exit this mode for 2 hours or until I complete 10,000 Astaghfār.
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-vein px-[var(--space-5)] py-[var(--space-4)] bg-bg-panel flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            data-testid="cancel-hardened-lock-btn"
            onClick={onClose}
            className="pk-btn pk-btn--outline w-full sm:w-auto"
          >
            Cancel · Not ready yet
          </button>

          <button
            type="button"
            data-testid="confirm-hardened-lock-btn"
            onClick={handleStart}
            disabled={!acknowledged}
            className="pk-btn pk-btn--primary w-full sm:w-auto"
          >
            Bismillāh · Lock Screen &amp; Begin
          </button>
        </div>
      </div>
    </div>
  );
}
