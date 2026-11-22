'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  RotateCcw,
  Heart,
  Undo2,
  CheckCircle2,
  Lock,
  Clock,
  ShieldCheck,
  Maximize2,
} from 'lucide-react';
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

  // Dynamic Dark Mode Observer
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
        className={`fixed inset-0 z-50 flex flex-col w-full h-[100dvh] overflow-hidden ${
          isDarkMode
            ? 'dark bg-gradient-to-b from-[#031514] via-[#041D1C] to-[#02100F] text-[#F2F8EE]'
            : 'bg-gradient-to-b from-[#f4faf6] via-white to-[#edf7f2] text-stone-900'
        }`}
      >
        {/* Top Header Bar */}
        <header className="w-full flex items-center justify-between px-3.5 sm:px-8 py-2 sm:py-3.5 border-b border-border/60 dark:border-white/10 bg-surface/85 dark:bg-[#073B3A]/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span
              className={`grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl shrink-0 ${
                lockStatus.isLocked
                  ? 'bg-amber-500/15 dark:bg-[#DDB771]/20 text-amber-600 dark:text-[#E8C88B] border border-amber-500/30 dark:border-[#DDB771]/40'
                  : 'bg-[#0B6E4F]/15 text-[#0B6E4F]'
              }`}
            >
              {lockStatus.isLocked ? (
                <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-[#DDB771] dark:text-[#E8C88B]" aria-hidden="true" />
              ) : (
                <Heart className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-lg font-extrabold tracking-tight text-ink dark:text-[#F8FCF5] truncate">
                  10k Istighfār
                </h2>
                
              </div>
              <p className="text-xs text-muted dark:text-[#A7D1C0] font-medium hidden sm:block truncate">
                {lockStatus.isLocked
                  ? 'Fixed 2-Hour Sanctuary · No In-App Exit Until Complete or 2h Timeout'
                  : 'Full Focus Mode · Prophetic Remembrance & Cleansing of the Heart'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* View Switcher Pills */}
            <div className="flex rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C]/90 p-0.5 sm:p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('counter')}
                aria-pressed={activeTab === 'counter'}
                className={`min-h-8 sm:min-h-9 rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'counter'
                    ? 'bg-[#0B6E4F] text-white shadow-xs font-black'
                    : 'text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE]'
                }`}
              >
                Counter
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('virtues')}
                aria-pressed={activeTab === 'virtues'}
                className={`min-h-8 sm:min-h-9 rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'virtues'
                    ? 'bg-[#0B6E4F] text-white shadow-xs font-black'
                    : 'text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE]'
                }`}
              >
                Virtues &amp; Proofs
              </button>
            </div>

            {/* Close Button OR Locked Indicator */}
            {lockStatus.isLocked ? (
              <div
                data-testid="hardened-locked-indicator"
                className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl border border-amber-500/40 dark:border-[#DDB771]/50 bg-amber-500/10 dark:bg-[#DDB771]/15 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-amber-800 dark:text-[#E8C88B] select-none shadow-xs shrink-0"
              >
                <Lock className="h-3.5 w-3.5 text-[#DDB771] dark:text-[#E8C88B]" />
                <span>Locked (No Exit)</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Full Focus Sanctuary"
                className="grid h-8 w-8 sm:h-10 sm:w-10 place-items-center rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE] hover:border-[#0B6E4F]/50 transition cursor-pointer"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            )}
          </div>
        </header>

        {/* Live Hardened Lock Status Banner */}
        {lockStatus.isLocked && (
          <div
            data-testid="hardened-lock-active-banner"
            className="w-full bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#073B3A] dark:from-[#052928] dark:via-[#073B3A] dark:to-[#052928] dark:border-y dark:border-[#0B6E4F]/30 text-white px-3.5 sm:px-8 py-1.5 sm:py-2 flex items-center justify-between gap-2 text-xs shadow-inner shrink-0"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="flex items-center gap-1 font-mono font-bold text-xs sm:text-sm tracking-wider text-[#DDB771] dark:text-[#E8C88B]">
                <Clock className="h-3.5 w-3.5 text-[#DDB771] dark:text-[#E8C88B]" />
                {formatCountdown(lockStatus.remainingMs)} remaining
              </span>
              <span className="text-emerald-100/60 hidden sm:inline">|</span>
              <span className="text-emerald-100/80 font-medium text-[11px] sm:text-xs hidden md:inline">
                Elapsed: {formatDuration(lockStatus.elapsedMs)} (2h max)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wide uppercase ${
                  lockStatus.isPastMinDuration
                    ? 'bg-[#0B6E4F]/60 text-white border border-[#0B6E4F]'
                    : 'bg-black/35 text-amber-200 border border-amber-300/30'
                }`}
              >
                {lockStatus.isPastMinDuration
                  ? '✓ 1.5h Min Reached'
                  : `Min session: 1.5h (${Math.max(
                      0,
                      Math.ceil((HARDENED_LOCK_MIN_DURATION_MS - lockStatus.elapsedMs) / (60 * 1000)),
                    )}m left)`}
              </span>

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={requestFullscreen}
                  className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-[#DDB771] dark:text-[#E8C88B] underline cursor-pointer hover:text-white"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span className="hidden xs:inline">Restore Full Screen</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Milestone Alert Banner if active */}
        {activeMilestoneNotification && (
          <div className="bg-[#DDB771]/20 border-b border-[#DDB771]/30 dark:bg-[#DDB771]/15 dark:border-[#DDB771]/25 px-4 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-xs shrink-0">
            <div className="flex items-center gap-2 font-bold text-ink dark:text-[#F2F8EE] min-w-0">
              <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] shrink-0" />
              <span className="truncate">
                {activeMilestoneNotification.title} ({activeMilestoneNotification.count.toLocaleString()} completed)
              </span>
              <span className="font-arabic font-normal text-muted dark:text-[#E8C88B] hidden sm:inline shrink-0" dir="rtl">
                {activeMilestoneNotification.titleAr}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveMilestoneNotification(null)}
              className="text-[11px] font-semibold text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE] cursor-pointer ml-3 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Sanctuary Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain w-full max-w-3xl mx-auto px-3 sm:px-8 py-2.5 sm:py-6 space-y-3 sm:space-y-6">
          {/* ── Case 1: Completion Exit Screen ── */}
          {lockStatus.reason === 'completed' ? (
            <div
              data-testid="hardened-completion-screen"
              className="rounded-3xl border border-[#DDB771]/50 bg-gradient-to-b from-[#0B6E4F]/20 via-surface dark:via-[#073B3A] to-[#DDB771]/15 p-6 sm:p-10 text-center space-y-6 shadow-2xl"
            >
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#0B6E4F]/20 text-[#0B6E4F] border-2 border-[#0B6E4F]/40 shadow-lg">
                <CheckCircle2 className="h-9 w-9 text-[#0B6E4F]" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#DDB771]/60 bg-[#DDB771]/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-[#846224] dark:text-[#F3D798]">
                  Māshā’Allāh · 10,000 Completed
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-ink dark:text-[#F8FCF5] tracking-tight">
                  10,000 Astaghfār Accomplished
                </h3>
                <p className="font-arabic text-xl sm:text-2xl font-bold text-[#0B6E4F] pt-2" dir="rtl" lang="ar">
                  أَلْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ
                </p>
                <p className="text-xs italic text-muted dark:text-[#A7D1C0]">
                  “All praise is due to Allah, by Whose grace all good deeds are completed.”
                </p>
              </div>

              {/* Authentic Prophetic Du'a of Forgiveness */}
              <div className="rounded-2xl border border-[#0B6E4F]/30 bg-surface/90 dark:bg-[#041D1C]/90 p-5 space-y-2 text-center max-w-xl mx-auto shadow-xs">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B6E4F] block">
                  Prophetic Du’ā of Pardon &amp; Acceptance
                </span>
                <p className="font-arabic text-2xl font-bold text-ink dark:text-[#F8FCF5] leading-relaxed" dir="rtl" lang="ar" translate="no">
                  اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي
                </p>
                <p className="text-xs font-semibold text-muted dark:text-[#E0EED9] italic">
                  “Allāhumma innaka ‘Afuwwun tuḥibbul-‘afwa fa‘fu ‘annī”
                </p>
                <p className="text-xs text-muted dark:text-[#A7D1C0]">
                  “O Allah, You are Most Forgiving, and You love forgiveness; so forgive me.” (Jami` at-Tirmidhi 3513)
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg mx-auto text-xs">
                <div className="rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] p-3">
                  <span className="text-muted dark:text-[#8DBEA9] block text-[11px]">Total Recitations</span>
                  <span className="font-mono text-base font-extrabold text-ink dark:text-[#F8FCF5]">10,000</span>
                </div>
                <div className="rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] p-3">
                  <span className="text-muted dark:text-[#8DBEA9] block text-[11px]">Session Duration</span>
                  <span className="font-mono text-base font-extrabold text-ink dark:text-[#F8FCF5]">{formatDuration(lockStatus.elapsedMs)}</span>
                </div>
                <div className="rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] p-3 col-span-2 sm:col-span-1">
                  <span className="text-muted dark:text-[#8DBEA9] block text-[11px]">Lock Status</span>
                  <span className="font-bold text-[#0B6E4F]">Lifted &amp; Accepted</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  data-testid="hardened-exit-complete-btn"
                  onClick={handleDismissExit}
                  className="tap-bounce inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-[#DDB771]/60 bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#042625] px-8 text-sm font-extrabold text-white shadow-xl hover:shadow-[0_0_30px_rgba(11,110,79,0.4)] transition cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#DDB771]" />
                  <span>Alḥamdulillāh · Exit Sanctuary</span>
                </button>
              </div>
            </div>
          ) : lockStatus.reason === 'timeout' ? (
            /* ── Case 2: Time Concluded (Incomplete after 2 Hours) Screen ── */
            <div
              data-testid="hardened-timeout-screen"
              className="rounded-3xl border border-amber-500/40 dark:border-[#DDB771]/40 bg-gradient-to-b from-amber-500/10 via-surface dark:via-[#073B3A] to-stone-500/10 dark:to-[#041D1C] p-6 sm:p-10 text-center space-y-6 shadow-2xl"
            >
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-amber-500/20 text-amber-700 dark:text-[#E8C88B] border-2 border-amber-500/40 dark:border-[#DDB771]/50 shadow-lg">
                <Clock className="h-9 w-9 text-amber-600 dark:text-[#E8C88B]" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/50 dark:border-[#DDB771]/50 bg-amber-500/20 dark:bg-[#DDB771]/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-900 dark:text-[#E8C88B]">
                  2-Hour Sanctuary Window Concluded
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-ink dark:text-[#F8FCF5] tracking-tight">
                  The Devotion Window Has Concluded
                </h3>
                <p className="text-xs sm:text-sm text-muted dark:text-[#C3E2D4] max-w-lg mx-auto">
                  Your fixed 2-hour locked sanctuary has come to an end. While the goal of 10,000 was not reached during this sitting, not a single breath of your Istighfār was in vain.
                </p>
              </div>

              {/* Gentle Qur'anic Solace & Motivational Reminder */}
              <div className="rounded-2xl border border-border dark:border-[#0B6E4F]/30 bg-surface/90 dark:bg-[#041D1C]/90 p-5 space-y-3 text-center max-w-xl mx-auto shadow-xs">
                <p className="font-arabic text-2xl font-bold text-ink dark:text-[#F8FCF5] leading-relaxed" dir="rtl" lang="ar" translate="no">
                  فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ
                </p>
                <p className="text-xs font-semibold text-muted dark:text-[#A7D1C0] italic">
                  “So whoever does an atom’s weight of good will see it.” (Surah Az-Zalzalah 99:7)
                </p>
                <p className="text-xs text-ink/90 dark:text-[#E0EED9] leading-relaxed pt-1">
                  In the sight of Allah, every sincere plea sheds spiritual heaviness from the chest and weighs heavy on the scales of eternity. Rest your tongue, renew your intention, and take joy that your <strong className="text-ink dark:text-[#F8FCF5] font-bold">{state.count.toLocaleString()} invocations</strong> are preserved in your book of deeds.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto text-xs">
                <div className="rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] p-3">
                  <span className="text-muted dark:text-[#8DBEA9] block text-[11px]">Completed Invocations</span>
                  <span className="font-mono text-base font-extrabold text-ink dark:text-[#F8FCF5]">
                    {state.count.toLocaleString()} / 10,000 ({pct}%)
                  </span>
                </div>
                <div className="rounded-xl border border-border dark:border-[#0B6E4F]/30 bg-canvas dark:bg-[#041D1C] p-3">
                  <span className="text-muted dark:text-[#8DBEA9] block text-[11px]">Time Devoted</span>
                  <span className="font-mono text-base font-extrabold text-ink dark:text-[#F8FCF5]">2 Hours (120m)</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  data-testid="hardened-exit-timeout-btn"
                  onClick={handleDismissExit}
                  className="tap-bounce inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border dark:border-[#0B6E4F]/30 bg-surface dark:bg-[#073B3A] px-8 text-sm font-bold text-ink dark:text-[#F2F8EE] hover:bg-surface-hover dark:hover:bg-[#0B4E4D] shadow-md transition cursor-pointer active:scale-95"
                >
                  <Heart className="h-4 w-4 text-[#0B6E4F]" />
                  <span>Accept &amp; Return with Bismillāh</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'counter' ? (
            /* ── Case 3: Active Counter View (Locked OR Unlocked) ── */
            <>
              {/* Formula Switcher Pills (Horizontal on mobile, Grid on desktop) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted dark:text-[#A7D1C0]">
                  <span>Select Istighfār Formula:</span>
                  <span className="text-[10px] text-muted/70 sm:hidden">Swipe ↔</span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-3 sm:gap-2">
                  {ISTIGHFAR_FORMULAS.map((formula) => {
                    const isSelected = formula.id === state.selectedFormulaId;
                    return (
                      <button
                        key={formula.id}
                        type="button"
                        onClick={() => setIstighfar10kFormula(formula.id)}
                        aria-pressed={isSelected}
                        className={`shrink-0 sm:shrink min-h-8 sm:min-h-10 rounded-xl sm:rounded-2xl border px-2.5 py-1 sm:p-2.5 text-left transition-all cursor-pointer whitespace-nowrap sm:whitespace-normal ${
                          isSelected
                            ? 'border-[#0B6E4F] bg-[#0B6E4F]/15 shadow-xs'
                            : 'border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/60 hover:bg-surface-hover dark:hover:bg-[#0B4E4D] hover:border-[#0B6E4F]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className={`text-[11px] sm:text-xs font-bold ${isSelected ? 'text-[#0B6E4F]' : 'text-ink dark:text-[#F8FCF5]'}`}>
                            {formula.name}
                          </span>
                          <span
                            className="hidden sm:inline font-arabic text-sm text-ink/90 dark:text-[#E0EED9] shrink-0"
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

              {/* Central Recitation & Focus Display (Compact on mobile) */}
              <div className="rounded-2xl sm:rounded-3xl border border-border dark:border-[#0B6E4F]/30 bg-surface dark:bg-[#073B3A]/85 p-2.5 sm:p-5 text-center space-y-1 sm:space-y-2.5 shadow-md dark:shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
                <p
                  className="font-arabic text-xl sm:text-3xl font-bold leading-snug sm:leading-relaxed text-ink dark:text-[#F8FCF5] select-text"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {activeFormula.ar}
                </p>

                <p className="text-[11px] sm:text-sm font-medium italic text-ink/80 dark:text-[#E0EED9]">
                  “{activeFormula.transliteration}”
                </p>

                <p className="text-[10.5px] sm:text-xs text-ink/90 dark:text-[#F2F8EE]/90 max-w-lg mx-auto leading-relaxed">
                  {activeFormula.en}
                </p>
                <p className="text-[10px] sm:text-xs text-[#0B6E4F] font-medium hidden xs:block">
                  {activeFormula.hadithNote}
                </p>
              </div>

              {/* Giant Tactile Tap Zone (Optimized scale for mobile viewports) */}
              <div className="flex flex-col items-center justify-center py-1 sm:py-3 shrink-0">
                <button
                  type="button"
                  data-testid="istighfar-tap-zone"
                  onClick={() => handleIncrement(stepDelta)}
                  aria-label={`Increment by ${stepDelta}. Current count ${state.count.toLocaleString()} of ${state.target.toLocaleString()}`}
                  className="group relative flex flex-col items-center justify-center h-36 w-36 sm:h-52 sm:w-52 rounded-full border-4 border-[#0B6E4F]/40 bg-gradient-to-b from-[#0B6E4F]/15 via-[#0B6E4F]/5 to-[#0B6E4F]/10 dark:from-[#073B3A] dark:via-[#052928] dark:to-[#031918] hover:border-[#0B6E4F] hover:from-[#0B6E4F]/25 dark:hover:from-[#094847] active:scale-95 transition-all shadow-xl dark:shadow-[0_0_50px_rgba(11,110,79,0.35),inset_0_1px_1px_rgba(255,255,255,0.1)] cursor-pointer select-none"
                >
                  <span className="font-mono text-2xl sm:text-4xl font-black text-ink dark:text-[#F8FCF5] tracking-tight tabular-nums drop-shadow-xs">
                    {state.count.toLocaleString()}
                  </span>
                  <span className="text-[9px] sm:text-xs font-extrabold uppercase tracking-wider text-[#0B6E4F] mt-0.5">
                    of {state.target.toLocaleString()}
                  </span>
                  <span className="text-[9px] sm:text-xs text-muted dark:text-[#A7D1C0] mt-0.5 group-hover:text-ink dark:group-hover:text-white font-semibold">
                    Tap or Space ({stepDelta > 1 ? `+${stepDelta}` : '+1'})
                  </span>

                  {/* Circular Progress Arc Indicator */}
                  <svg
                    className="absolute inset-0 h-full w-full -rotate-90 pointer-events-none"
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                  >
                    <circle
                      className="fill-none stroke-black/5 dark:stroke-white/15 stroke-[3px]"
                      cx="50"
                      cy="50"
                      r="46"
                    />
                    <circle
                      className="fill-none stroke-[#0B6E4F] stroke-[4px] [stroke-linecap:round] transition-all duration-300 dark:drop-shadow-[0_0_8px_rgba(11,110,79,0.5)]"
                      cx="50"
                      cy="50"
                      r="46"
                      style={{
                        strokeDasharray: '289',
                        strokeDashoffset: `${289 - (289 * pct) / 100}`,
                      }}
                    />
                  </svg>
                </button>
              </div>

              {/* Step Multiplier & Increments */}
              <div className="space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between text-[10px] sm:text-xs">
                  <span className="font-semibold text-muted dark:text-[#A7D1C0]">Tap Multiplier:</span>
                  <span className="font-mono font-bold text-[#0B6E4F]">{pct}% Complete</span>
                </div>

                {/* Progress Track */}
                <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#08A045] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-5 gap-1 sm:gap-2 pt-0.5">
                  {[1, 10, 33, 100, 1000].map((step) => (
                    <button
                      key={step}
                      type="button"
                      data-testid={`istighfar-step-${step}`}
                      onClick={() => setStepDelta(step)}
                      className={`min-h-8 sm:min-h-10 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        stepDelta === step
                          ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white font-black shadow-md'
                          : 'border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/60 text-ink dark:text-[#F2F8EE] hover:bg-surface-hover dark:hover:bg-[#0B4E4D] hover:border-[#0B6E4F]/40'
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
                  className="inline-flex min-h-8 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/60 px-3 sm:px-4 text-xs font-semibold text-ink dark:text-[#F2F8EE] hover:bg-surface-hover dark:hover:bg-[#0B4E4D] hover:border-[#0B6E4F]/40 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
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
                      className="inline-flex min-h-9 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#DDB771]/60 bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#042625] px-3 sm:px-4 text-xs font-extrabold text-white shadow-xs hover:shadow-md transition cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#DDB771]" />
                      <span>Lock 2h Mode</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-9 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border border-red-500/30 dark:border-red-400/30 bg-surface dark:bg-[#073B3A]/60 px-2.5 sm:px-4 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-muted dark:text-[#A7D1C0] font-medium">
                    <ShieldCheck className="h-4 w-4 text-[#0B6E4F]" />
                    <span className="text-[11px] sm:text-xs">Locked · Counter protected</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ── Case 4: Virtues & Scriptural Proofs View ── */
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/10 p-5 space-y-1 text-xs">
                <span className="font-bold text-[#0B6E4F] uppercase tracking-wider block text-sm">
                  Prophetic Secrets &amp; Spiritual Benefits
                </span>
                <p className="text-muted dark:text-[#C3E2D4] leading-relaxed">
                  Istighfār is not only for the forgiveness of sins; in the Qur’an and prophetic Sunnah, it is the master key for unburdening hearts, drawing abundant sustenance, and removing grief.
                </p>
              </div>

              <div className="space-y-3">
                {ISTIGHFAR_VIRTUES.map((virtue) => (
                  <article
                    key={virtue.id}
                    className="rounded-2xl border border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/70 p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0B6E4F]">
                        {virtue.source}
                      </span>
                      <span className="rounded-full border border-border dark:border-white/15 bg-canvas dark:bg-[#041D1C] px-2 py-0.5 text-[10px] font-mono uppercase text-muted dark:text-[#A7D1C0]">
                        {virtue.category}
                      </span>
                    </div>

                    {virtue.arabic && (
                      <p
                        className="font-arabic text-base sm:text-lg text-ink dark:text-[#F8FCF5] font-semibold leading-relaxed"
                        dir="rtl"
                        lang="ar"
                        translate="no"
                      >
                        {virtue.arabic}
                      </p>
                    )}

                    <p className="text-xs sm:text-sm text-ink dark:text-[#F2F8EE] leading-relaxed">
                      {virtue.text}
                    </p>

                    <div className="rounded-xl border border-border/80 dark:border-[#0B6E4F]/20 bg-canvas dark:bg-[#041D1C]/80 p-3.5 text-xs text-muted dark:text-[#C3E2D4]">
                      <strong className="text-[#0B6E4F] font-bold">Blessing: </strong>
                      {virtue.benefit}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Hints */}
        <footer className="w-full px-3.5 sm:px-6 py-2 sm:py-3 border-t border-border/50 dark:border-white/10 bg-surface/80 dark:bg-[#073B3A]/90 backdrop-blur-md flex items-center justify-between text-[11px] text-muted dark:text-[#A7D1C0] shrink-0">
          <span className="hidden sm:inline">
            Shortcuts: <kbd className="rounded border border-border dark:border-white/20 bg-canvas dark:bg-[#041D1C] text-ink dark:text-[#F2F8EE] px-1.5 py-0.5 font-mono shadow-2xs">Space</kbd> increment, <kbd className="rounded border border-border dark:border-white/20 bg-canvas dark:bg-[#041D1C] text-ink dark:text-[#F2F8EE] px-1.5 py-0.5 font-mono shadow-2xs">U</kbd> undo
            {!lockStatus.isLocked && <>, <kbd className="rounded border border-border dark:border-white/20 bg-canvas dark:bg-[#041D1C] text-ink dark:text-[#F2F8EE] px-1.5 py-0.5 font-mono shadow-2xs">Esc</kbd> exit full screen</>}
          </span>
          <span className="sm:hidden text-[10px] text-muted truncate">
            Tap zone to count · Multipliers below
          </span>
          <span className="font-semibold text-[#0B6E4F] text-[10px] sm:text-[11px] shrink-0 ml-2">Dhikrly Halal Khidmah · Offline First</span>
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
