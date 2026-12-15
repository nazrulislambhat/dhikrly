'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloseOutlineIcon,
  CheckOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import {
  HARDENED_LOCK_MIN_DURATION_MS,
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_VIRTUES,
  checkHardenedLock,
  dismissHardenedLockExit,
  incrementIstighfar10k,
  loadIstighfar10kState,
  resetIstighfar10k,
  setIstighfar10kFormula,
  startHardenedLock,
  subscribeHardenedLock,
  subscribeIstighfar10k,
  undoIstighfar10k,
  type HardenedLockStatus,
  type Istighfar10kState,
  type IstighfarMilestone,
} from '@/lib/istighfar10k';
import { playCheck, playComplete } from '@/lib/sounds';
import HardenedLockWarningModal from './HardenedLockWarningModal';

interface Istighfar10kModalProps {
  isOpen: boolean;
  onClose: () => void;
  dark?: boolean;
  soundEnabled?: boolean;
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / (60 * 1000)));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export default function Istighfar10kModal({
  isOpen,
  onClose,
  dark,
  soundEnabled = true,
}: Istighfar10kModalProps) {
  const [state, setState] = useState<Istighfar10kState>(() => loadIstighfar10kState());
  const [activeTab, setActiveTab] = useState<'counter' | 'virtues'>('counter');
  const [stepDelta, setStepDelta] = useState<number>(1);
  const [activeMilestoneNotification, setActiveMilestoneNotification] = useState<IstighfarMilestone | null>(null);

  // Dynamic Dark Mode Observer (syncs with .dark and data-theme="onyx")
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof dark === 'boolean') return dark;
    if (typeof document !== 'undefined') {
      return (
        document.documentElement.classList.contains('dark') ||
        document.documentElement.getAttribute('data-theme') === 'onyx'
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
              document.documentElement.getAttribute('data-theme') === 'onyx',
      );
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [dark]);

  // Hardened Lock State
  const [lockStatus, setLockStatus] = useState<HardenedLockStatus>(() => checkHardenedLock());
  const [warningOpen, setWarningOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  // Track wake lock sentinel and last audio play time for smooth 60fps/120fps rapid tapping
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const lastSoundTimeRef = useRef<number>(0);

  // Synchronize 10k state
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setState(loadIstighfar10kState());
        setLockStatus(checkHardenedLock());
      }
    });

    const unsubState = subscribeIstighfar10k((next) => {
      setState((prev) => (prev.count !== next.count || prev.lastUpdated !== next.lastUpdated ? next : prev));
    });

    const unsubLock = subscribeHardenedLock((status) => {
      setLockStatus(status);
    });

    return () => {
      active = false;
      unsubState();
      unsubLock();
    };
  }, [isOpen]);

  // Request & maintain Screen Wake Lock during active hardened lock
  useEffect(() => {
    if (!isOpen || !lockStatus.isLocked) {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return;
    }

    let isSubscribed = true;

    const acquireWakeLock = async () => {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && navigator.wakeLock?.request) {
        try {
          const sentinel = await navigator.wakeLock.request('screen');
          if (isSubscribed) {
            wakeLockRef.current = sentinel;
          } else {
            sentinel.release().catch(() => {});
          }
        } catch {
          // Ignore wake lock denial
        }
      }
    };

    acquireWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !wakeLockRef.current && isSubscribed) {
        acquireWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isSubscribed = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isOpen, lockStatus.isLocked]);

  // Track fullscreen status
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', checkFs);
    return () => document.removeEventListener('fullscreenchange', checkFs);
  }, []);

  // Request fullscreen when entering lock mode
  const requestFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (document.documentElement && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // ignore fullscreen denial
    }
  }, []);

  // Navigation trapping & countdown ticker when locked
  useEffect(() => {
    if (!isOpen || !lockStatus.isLocked) return;

    // Trap tab close / reload
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You have an active 2-hour 10K Astaghfār locked session in progress.';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Trap browser back button
    window.history.pushState({ hardenedLock: true }, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState({ hardenedLock: true }, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);

    // 1-second interval ticker for countdown & automatic timeout/completion check
    const interval = setInterval(() => {
      const updated = checkHardenedLock();
      setLockStatus(updated);
    }, 1000);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      clearInterval(interval);
    };
  }, [isOpen, lockStatus.isLocked]);

  const activeFormula = useMemo(() => {
    return (
      ISTIGHFAR_FORMULAS.find((f) => f.id === state.selectedFormulaId) ||
      ISTIGHFAR_FORMULAS[0]
    );
  }, [state.selectedFormulaId]);

  const pct = Math.min(100, Math.round((state.count / state.target) * 100));

  const handleIncrement = useCallback(
    (delta: number) => {
      const { reachedMilestone, justCompleted, state: nextState } = incrementIstighfar10k(delta);
      setState(nextState);
      const updatedLock = checkHardenedLock(nextState.count);
      setLockStatus(updatedLock);

      const now = performance.now();
      const shouldPlaySound =
        soundEnabled && (now - lastSoundTimeRef.current > 70 || justCompleted || reachedMilestone || updatedLock.reason === 'completed');
      if (shouldPlaySound) {
        lastSoundTimeRef.current = now;
        if (justCompleted || reachedMilestone || updatedLock.reason === 'completed') {
          playComplete();
        } else {
          playCheck();
        }
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator && (now - lastSoundTimeRef.current < 100)) {
        try {
          navigator.vibrate(delta > 10 ? [15, 30, 15] : 10);
        } catch {
          // ignore
        }
      }
      if (reachedMilestone) {
        setActiveMilestoneNotification(reachedMilestone);
      }
    },
    [soundEnabled],
  );

  const handleUndo = useCallback(() => {
    const next = undoIstighfar10k();
    setState(next);
    if (soundEnabled) playCheck();
  }, [soundEnabled]);

  const handleReset = useCallback(() => {
    if (lockStatus.isLocked) return;
    if (window.confirm('Reset your 10,000 Istighfār counter back to 0?')) {
      const next = resetIstighfar10k();
      setState(next);
      setActiveMilestoneNotification(null);
    }
  }, [lockStatus.isLocked]);

  // Start hardened lock session after user confirms warning modal
  const handleConfirmLock = useCallback(async () => {
    setWarningOpen(false);
    startHardenedLock(state.count);
    const updated = checkHardenedLock(state.count);
    setLockStatus(updated);
    await requestFullscreen();
  }, [state.count, requestFullscreen]);

  // Dismiss lock end-state screen and exit
  const handleDismissExit = useCallback(() => {
    dismissHardenedLockExit();
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setLockStatus(checkHardenedLock());
    onClose();
  }, [onClose]);

  // Keyboard shortcut handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Secret internal testing bypass shortcut: Cmd+Option+B (Mac) or Ctrl+Alt+B (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.altKey && (e.key === 'b' || e.key === 'B' || e.code === 'KeyB')) {
        e.preventDefault();
        dismissHardenedLockExit();
        if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        if (wakeLockRef.current) {
          wakeLockRef.current.release().catch(() => {});
          wakeLockRef.current = null;
        }
        setLockStatus(checkHardenedLock());
        onClose();
        return;
      }

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        // Only increment if not on end-state screen
        if (lockStatus.reason !== 'completed' && lockStatus.reason !== 'timeout') {
          handleIncrement(stepDelta);
        }
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        if (lockStatus.reason !== 'completed' && lockStatus.reason !== 'timeout') {
          handleUndo();
        }
      } else if (e.key === 'Escape') {
        // STRICT LOCK: Never allow Escape key to close modal during locked session!
        if (lockStatus.isLocked) {
          e.preventDefault();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stepDelta, handleIncrement, handleUndo, onClose, lockStatus.isLocked, lockStatus.reason]);

  if (!isOpen) return null;

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="10,000 Istighfār Sanctuary"
        data-theme={isDarkMode ? 'onyx' : 'marble'}
        className={`fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-bg text-ink ${
          isDarkMode ? 'dark' : ''
        }`}
      >
        {/* Top Header Bar */}
        <header className="flex w-full shrink-0 items-center justify-between border-b border-line bg-bg-raised px-3.5 py-2.5 sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <InlayFlower
              size={26}
              stroke={lockStatus.isLocked ? 'var(--carnelian)' : 'var(--lapis)'}
              center="var(--jasper)"
              className="shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="truncate font-display text-base font-medium tracking-tight text-ink sm:text-xl">
                  10k Istighfār
                </h2>
              </div>
              <p className="hidden truncate text-xs text-ink-3 sm:block">
                {lockStatus.isLocked
                  ? 'Fixed 2-Hour Sanctuary · No In-App Exit Until Complete or 2h Timeout'
                  : 'Full Focus Mode · Prophetic Remembrance & Cleansing of the Heart'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* View Switcher Tabs */}
            <div className="flex border border-line bg-bg text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('counter')}
                aria-pressed={activeTab === 'counter'}
                className={`min-h-[40px] border-r border-line px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'counter'
                    ? 'bg-carnelian-wash text-carnelian'
                    : 'text-ink-3 hover:text-ink'
                }`}
              >
                Counter
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('virtues')}
                aria-pressed={activeTab === 'virtues'}
                className={`min-h-[40px] px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'virtues'
                    ? 'bg-carnelian-wash text-carnelian'
                    : 'text-ink-3 hover:text-ink'
                }`}
              >
                Virtues &amp; Proofs
              </button>
            </div>

            {/* Close Button OR Locked Indicator */}
            {lockStatus.isLocked ? (
              <div
                data-testid="hardened-locked-indicator"
                className="inline-flex min-h-[40px] shrink-0 select-none items-center border border-carnelian bg-carnelian-wash px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-carnelian"
              >
                <span>Locked (No Exit)</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Full Focus Sanctuary"
                className="grid h-10 w-10 place-items-center border border-line bg-bg text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
              >
                <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* Live Hardened Lock Status Banner */}
        {lockStatus.isLocked && (
          <div
            data-testid="hardened-lock-active-banner"
            className="flex w-full shrink-0 items-center justify-between gap-2 border-b border-carnelian bg-bg-sunken px-3.5 py-2 text-xs sm:px-8"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="font-mono text-xs font-medium tracking-wider text-carnelian sm:text-sm">
                {formatCountdown(lockStatus.remainingMs)} remaining
              </span>
              <span className="hidden text-ink-4 sm:inline">|</span>
              <span className="hidden font-mono text-[11px] text-ink-3 md:inline">
                Elapsed: {formatDuration(lockStatus.elapsedMs)} (2h max)
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                  lockStatus.isPastMinDuration
                    ? 'border-malachite bg-malachite-wash text-malachite'
                    : 'border-line-strong bg-bg text-ink-2'
                }`}
              >
                {lockStatus.isPastMinDuration
                  ? '1.5h Min Reached'
                  : `Min session: 1.5h (${Math.max(
                      0,
                      Math.ceil((HARDENED_LOCK_MIN_DURATION_MS - lockStatus.elapsedMs) / (60 * 1000)),
                    )}m left)`}
              </span>

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={requestFullscreen}
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-lapis underline hover:text-ink"
                >
                  <span className="hidden xs:inline">Restore Full Screen</span>
                  <span className="xs:hidden">Full Screen</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Milestone Alert Banner if active */}
        {activeMilestoneNotification && (
          <div className="flex shrink-0 items-center justify-between border-b border-malachite/40 bg-malachite-wash px-4 py-2 text-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-ink">
              <CheckOutlineIcon className="h-4 w-4 shrink-0 text-malachite" aria-hidden="true" />
              <span className="truncate font-medium">
                {activeMilestoneNotification.title} ({activeMilestoneNotification.count.toLocaleString()} completed)
              </span>
              <span
                className="hidden shrink-0 font-arabic text-sm text-ink-2 sm:inline"
                dir="rtl"
                lang="ar"
              >
                {activeMilestoneNotification.titleAr}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveMilestoneNotification(null)}
              className="ml-3 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Sanctuary Body */}
        <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 overflow-y-auto overscroll-contain px-3.5 py-4 sm:space-y-6 sm:px-8 sm:py-6">
          {/* ── Case 1: Completion Exit Screen ── */}
          {lockStatus.reason === 'completed' ? (
            <div
              data-testid="hardened-completion-screen"
              className="pk-frame pk-frame--raised space-y-6 bg-bg-raised p-6 text-center sm:p-10"
            >
              <div className="mx-auto grid h-14 w-14 place-items-center border border-malachite bg-malachite-wash text-malachite">
                <CheckOutlineIcon className="h-7 w-7" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <span className="pk-badge pk-badge--malachite">
                  Māshā’Allāh · 10,000 Completed
                </span>
                <h3 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                  10,000 Astaghfār Accomplished
                </h3>
                <p
                  className="pt-2 font-arabic text-2xl leading-[2] text-lapis"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  أَلْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ
                </p>
                <p className="font-display text-sm italic text-ink-3">
                  “All praise is due to Allah, by Whose grace all good deeds are completed.”
                </p>
              </div>

              <VineDivider variant="card" />

              {/* Authentic Prophetic Du'a of Forgiveness */}
              <div className="mx-auto max-w-xl space-y-2.5 border border-line bg-bg p-5 text-center">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  Prophetic Du’ā of Pardon &amp; Acceptance
                </span>
                <p
                  className="font-arabic text-2xl leading-[2.1] text-ink"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي
                </p>
                <p className="text-xs italic text-ink-3">
                  “Allāhumma innaka ‘Afuwwun tuḥibbul-‘afwa fa‘fu ‘annī”
                </p>
                <p className="font-display text-base italic text-ink-2">
                  “O Allah, You are Most Forgiving, and You love forgiveness; so forgive me.” (Jami` at-Tirmidhi 3513)
                </p>
              </div>

              <div className="mx-auto grid max-w-lg grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <div className="border border-line bg-bg p-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Total Recitations
                  </span>
                  <span className="mt-1 block font-display text-xl font-medium tabular-nums text-ink">
                    10,000
                  </span>
                </div>
                <div className="border border-line bg-bg p-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Session Duration
                  </span>
                  <span className="mt-1 block font-display text-xl font-medium tabular-nums text-ink">
                    {formatDuration(lockStatus.elapsedMs)}
                  </span>
                </div>
                <div className="col-span-2 border border-line bg-bg p-3 sm:col-span-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Lock Status
                  </span>
                  <span className="mt-1 block text-sm font-medium text-malachite">
                    Lifted &amp; Accepted
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  data-testid="hardened-exit-complete-btn"
                  onClick={handleDismissExit}
                  className="pk-btn pk-btn--primary min-h-[44px] px-8 text-sm"
                >
                  <span>Alḥamdulillāh · Exit Sanctuary</span>
                </button>
              </div>
            </div>
          ) : lockStatus.reason === 'timeout' ? (
            /* ── Case 2: Time Concluded (Incomplete after 2 Hours) Screen ── */
            <div
              data-testid="hardened-timeout-screen"
              className="pk-frame pk-frame--raised space-y-6 bg-bg-raised p-6 text-center sm:p-10"
            >
              <InlayFlower
                size={34}
                stroke="var(--carnelian)"
                center="var(--jasper)"
                className="mx-auto"
              />

              <div className="space-y-2">
                <span className="pk-badge pk-badge--carnelian">
                  2-Hour Sanctuary Window Concluded
                </span>
                <h3 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                  The Devotion Window Has Concluded
                </h3>
                <p className="mx-auto max-w-lg text-xs leading-relaxed text-ink-3 sm:text-sm">
                  Your fixed 2-hour locked sanctuary has come to an end. While the goal of 10,000 was not reached during this sitting, not a single breath of your Istighfār was in vain.
                </p>
              </div>

              <VineDivider variant="card" />

              {/* Gentle Qur'anic Solace & Motivational Reminder */}
              <div className="mx-auto max-w-xl space-y-3 border border-line bg-bg p-5 text-center">
                <p
                  className="font-arabic text-2xl leading-[2.1] text-ink"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ
                </p>
                <p className="font-display text-base italic text-ink-2">
                  “So whoever does an atom’s weight of good will see it.” (Surah Az-Zalzalah 99:7)
                </p>
                <p className="pt-1 text-xs leading-relaxed text-ink-3">
                  In the sight of Allah, every sincere plea sheds spiritual heaviness from the chest and weighs heavy on the scales of eternity. Rest your tongue, renew your intention, and take joy that your <strong className="font-medium text-ink">{state.count.toLocaleString()} invocations</strong> are preserved in your book of deeds.
                </p>
              </div>

              <div className="mx-auto grid max-w-md grid-cols-2 gap-3 text-xs">
                <div className="border border-line bg-bg p-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Completed Invocations
                  </span>
                  <span className="mt-1 block font-display text-lg font-medium tabular-nums text-ink">
                    {state.count.toLocaleString()} / 10,000 ({pct}%)
                  </span>
                </div>
                <div className="border border-line bg-bg p-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Time Devoted
                  </span>
                  <span className="mt-1 block font-display text-lg font-medium tabular-nums text-ink">
                    2 Hours (120m)
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  data-testid="hardened-exit-timeout-btn"
                  onClick={handleDismissExit}
                  className="pk-btn pk-btn--primary min-h-[44px] px-8 text-sm"
                >
                  <span>Accept &amp; Return with Bismillāh</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'counter' ? (
            /* ── Case 3: Active Counter View (Locked OR Unlocked) ── */
            <>
              {/* Formula Switcher Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  <span>Select Istighfār Formula</span>
                  <span className="sm:hidden">Swipe</span>
                </div>
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:gap-2">
                  {ISTIGHFAR_FORMULAS.map((formula) => {
                    const isSelected = formula.id === state.selectedFormulaId;
                    return (
                      <button
                        key={formula.id}
                        type="button"
                        onClick={() => setIstighfar10kFormula(formula.id)}
                        aria-pressed={isSelected}
                        className={`min-h-[44px] shrink-0 whitespace-nowrap border px-3 py-2 text-left transition-colors sm:shrink sm:whitespace-normal ${
                          isSelected
                            ? 'border-carnelian bg-carnelian-wash text-carnelian'
                            : 'border-line bg-bg-raised text-ink hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium">{formula.name}</span>
                          <span
                            className="hidden shrink-0 font-arabic text-sm text-ink-2 sm:inline"
                            dir="rtl"
                            lang="ar"
                          >
                            {formula.ar.length > 20 ? `${formula.ar.slice(0, 20)}…` : formula.ar}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Central Recitation & Focus Display */}
              <div className="pk-frame bg-bg-raised p-4 text-center sm:p-6">
                <VineDivider variant="card" className="mb-3" />
                <p
                  className="font-arabic text-xl leading-[2.1] text-ink select-text sm:text-3xl"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {activeFormula.ar}
                </p>

                <p className="mt-2 text-xs italic text-ink-3 sm:text-sm">
                  “{activeFormula.transliteration}”
                </p>

                <p className="mx-auto mt-1.5 max-w-lg font-display text-sm italic text-ink-2 sm:text-base">
                  {activeFormula.en}
                </p>
                <p className="mt-2 hidden font-mono text-[10px] uppercase tracking-[0.12em] text-lapis xs:block">
                  {activeFormula.hadithNote}
                </p>
                <VineDivider variant="card" className="mt-3" />
              </div>

              {/* Tactile Tap Zone */}
              <div className="flex shrink-0 flex-col items-center justify-center py-1 sm:py-2">
                <button
                  type="button"
                  data-testid="istighfar-tap-zone"
                  onClick={() => handleIncrement(stepDelta)}
                  aria-label={`Increment by ${stepDelta}. Current count ${state.count.toLocaleString()} of ${state.target.toLocaleString()}`}
                  className="pk-frame pk-frame--raised group relative flex min-h-[156px] w-full max-w-sm select-none flex-col items-center justify-center border border-line-strong bg-bg-raised px-6 py-5 transition-colors hover:border-lapis active:bg-bg-sunken sm:min-h-[188px]"
                >
                  <span className="font-display text-4xl font-medium tracking-tight tabular-nums text-ink sm:text-5xl">
                    {state.count.toLocaleString()}
                  </span>
                  <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-lapis">
                    of {state.target.toLocaleString()}
                  </span>
                  <span className="mt-2.5 border border-lapis bg-lapis-wash px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                    Tap or Space ({stepDelta > 1 ? `+${stepDelta}` : '+1'})
                  </span>
                </button>
              </div>

              {/* Step Multiplier & Progress Track */}
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
                  <span className="text-ink-3">Tap Multiplier</span>
                  <span className="text-lapis">{pct}% Complete</span>
                </div>

                {/* Progress Track */}
                <div className="h-1.5 w-full overflow-hidden border border-line bg-bg-sunken">
                  <div
                    className={`h-full transition-all duration-300 ${
                      pct === 100 ? 'bg-malachite' : 'bg-lapis'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-5 gap-1.5 pt-1 sm:gap-2">
                  {[1, 10, 33, 100, 1000].map((step) => (
                    <button
                      key={step}
                      type="button"
                      data-testid={`istighfar-step-${step}`}
                      onClick={() => setStepDelta(step)}
                      className={`min-h-[44px] border font-mono text-xs transition-colors sm:text-sm ${
                        stepDelta === step
                          ? 'border-lapis bg-lapis text-on-accent'
                          : 'border-line bg-bg-raised text-ink hover:border-line-strong'
                      }`}
                    >
                      +{step}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Controls: Undo & Hardened Mode Activation / Reset */}
              <div className="flex flex-row items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  data-testid="istighfar-undo-btn"
                  onClick={handleUndo}
                  disabled={state.history.length === 0}
                  className="pk-btn min-h-[44px] px-4 text-xs disabled:pointer-events-none disabled:opacity-40"
                >
                  <span>
                    Undo ({state.history[state.history.length - 1] ? `-${state.history[state.history.length - 1]}` : '0'})
                  </span>
                </button>

                {/* If NOT locked, give option to activate Hardened Lock OR reset */}
                {!lockStatus.isLocked ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="modal-trigger-hardened-lock-btn"
                      onClick={() => setWarningOpen(true)}
                      className="pk-btn pk-btn--primary min-h-[44px] px-4 text-xs"
                    >
                      <span>Lock 2h Mode</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[44px] border border-line bg-bg-raised px-3.5 text-xs font-medium text-carnelian transition-colors hover:border-carnelian"
                    >
                      Reset
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-malachite">
                    Locked · Counter protected
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ── Case 4: Virtues & Scriptural Proofs View ── */
            <div className="space-y-4">
              <div className="border border-line bg-bg-raised p-5 text-xs">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  Prophetic Secrets &amp; Spiritual Benefits
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                  Istighfār is not only for the forgiveness of sins; in the Qur’an and prophetic Sunnah, it is the master key for unburdening hearts, drawing abundant sustenance, and removing grief.
                </p>
              </div>

              <div className="space-y-3">
                {ISTIGHFAR_VIRTUES.map((virtue) => (
                  <article
                    key={virtue.id}
                    className="space-y-3 border border-line bg-bg-raised p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-lapis">
                        {virtue.source}
                      </span>
                      <span className="pk-badge uppercase">{virtue.category}</span>
                    </div>

                    {virtue.arabic && (
                      <p
                        className="font-arabic text-base leading-[1.9] text-ink sm:text-lg"
                        dir="rtl"
                        lang="ar"
                        translate="no"
                      >
                        {virtue.arabic}
                      </p>
                    )}

                    <p className="text-xs leading-relaxed text-ink sm:text-sm">
                      {virtue.text}
                    </p>

                    <div className="border-t border-line pt-3 text-xs text-ink-3">
                      <strong className="font-medium text-ink">Blessing: </strong>
                      {virtue.benefit}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Hints */}
        <footer className="flex w-full shrink-0 items-center justify-between border-t border-line bg-bg-raised px-3.5 py-2.5 text-[11px] text-ink-3 sm:px-6">
          <span className="hidden sm:inline">
            Shortcuts:{' '}
            <kbd className="border border-line bg-bg px-1.5 py-0.5 font-mono text-[10px] text-ink">
              Space
            </kbd>{' '}
            increment,{' '}
            <kbd className="border border-line bg-bg px-1.5 py-0.5 font-mono text-[10px] text-ink">
              U
            </kbd>{' '}
            undo
            {!lockStatus.isLocked && (
              <>
                ,{' '}
                <kbd className="border border-line bg-bg px-1.5 py-0.5 font-mono text-[10px] text-ink">
                  Esc
                </kbd>{' '}
                exit full screen
              </>
            )}
          </span>
          <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] sm:hidden">
            Tap zone to count
          </span>
          <span className="ml-2 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
            Offline First · Local Sanctuary
          </span>
        </footer>
      </div>

      {/* Pre-Session Warning Modal */}
      <HardenedLockWarningModal
        isOpen={warningOpen}
        onClose={() => setWarningOpen(false)}
        onConfirm={handleConfirmLock}
        dark={isDarkMode}
        currentCount={state.count}
        target={state.target}
      />
    </>
  );
}
