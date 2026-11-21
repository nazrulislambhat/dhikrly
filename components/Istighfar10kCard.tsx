'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Heart,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Undo2,
  Maximize2,
  CheckCircle2,
  CloudCheck,
  Lock,
} from 'lucide-react';
import {
  DEFAULT_ISTIGHFAR_10K_STATE,
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_MILESTONES,
  ISTIGHFAR_VIRTUES,
  checkHardenedLock,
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
import { playBeadClick, playCheck, playComplete } from '@/lib/sounds';
import { useAuth } from '@/hooks/useAuth';
import Istighfar10kModal from './Istighfar10kModal';
import HardenedLockWarningModal from './HardenedLockWarningModal';

interface Istighfar10kCardProps {
  dark?: boolean;
  soundEnabled?: boolean;
  className?: string;
}

export default function Istighfar10kCard({
  dark = false,
  soundEnabled = true,
  className = '',
}: Istighfar10kCardProps) {
  const { user } = useAuth();
  const [state, setState] = useState<Istighfar10kState>(DEFAULT_ISTIGHFAR_10K_STATE);
  const [modalOpen, setModalOpen] = useState(false);
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [lockStatus, setLockStatus] = useState<HardenedLockStatus>(() => checkHardenedLock());
  const [showVirtues, setShowVirtues] = useState(false);
  const [step, setStep] = useState<number>(1);
  const [recentMilestone, setRecentMilestone] = useState<IstighfarMilestone | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setState(loadIstighfar10kState());
        setLockStatus(checkHardenedLock());
      }
    });
    const unsubState = subscribeIstighfar10k((next) => {
      setState(next);
      setLockStatus(checkHardenedLock(next.count));
    });
    const unsubLock = subscribeHardenedLock((status) => {
      setLockStatus(status);
    });
    return () => {
      active = false;
      unsubState();
      unsubLock();
    };
  }, []);

  const activeFormula = useMemo(() => {
    return (
      ISTIGHFAR_FORMULAS.find((f) => f.id === state.selectedFormulaId) ||
      ISTIGHFAR_FORMULAS[0]
    );
  }, [state.selectedFormulaId]);

  const pct = Math.min(100, Math.round((state.count / state.target) * 100));

  const currentMilestone = useMemo(() => {
    const passed = ISTIGHFAR_MILESTONES.filter((m) => state.count >= m.count);
    return passed.length > 0 ? passed[passed.length - 1] : null;
  }, [state.count]);

  const handleIncrement = useCallback(
    (delta: number) => {
      const { reachedMilestone, justCompleted, state: nextState } = incrementIstighfar10k(delta);
      setState(nextState);
      if (soundEnabled) {
        if (justCompleted || reachedMilestone) {
          playComplete();
        } else if (delta === 1) {
          playBeadClick();
        } else {
          playCheck();
        }
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(delta > 10 ? [15, 30, 15] : 15);
        } catch {
          // ignore
        }
      }
      if (reachedMilestone) {
        setRecentMilestone(reachedMilestone);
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
    if (window.confirm('Reset your 10,000 Istighfār counter back to 0?')) {
      const next = resetIstighfar10k();
      setState(next);
      setRecentMilestone(null);
    }
  }, []);

  // 10 sacred milestone pips representing each 1,000 progress mark towards 10,000
  const milestonePips = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / 10;
      const x = 100 + 82 * Math.cos(angle);
      const y = 100 + 82 * Math.sin(angle);
      const mark = (i + 1) * 1000;
      const isReached = state.count >= mark;
      return { index: i, mark, x, y, isReached };
    });
  }, [state.count]);

  return (
    <>
      <section
        id="istighfar-10k"
        data-testid="istighfar-10k-card"
        aria-label="10,000 Istighfār Sanctuary & Virtues"
        className={`rounded-3xl border border-primary/20 bg-gradient-to-br ${
          dark
            ? 'dark from-[#073B3A]/60 via-[#052928] to-[#041D1C] text-[#F2F8EE] shadow-xl'
            : 'from-white via-[#f4faf6] to-[#edf7f2] text-stone-900 shadow-md'
        } p-5 sm:p-7 space-y-5 transition-all ${className}`}
      >
        {/* Card Header & Milestone Capsule */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary shrink-0 shadow-xs">
              <Heart className="h-5 w-5 fill-primary/20" aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase text-primary">
                  10,000 Goal
                </span>
                {currentMilestone && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#DDB771]/40 bg-[#DDB771]/15 px-2.5 py-0.5 text-[10px] font-bold text-ink">
                    <CheckCircle2 className="h-3 w-3 text-[#08A045]" />
                    <span>{currentMilestone.title}</span>
                  </span>
                )}
                {state.completedRounds > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                    🏆 {state.completedRounds}× Completed
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mt-1 text-ink">
                10,000 Istighfār Sanctuary
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
            <button
              type="button"
              data-testid="start-hardened-lock-btn"
              onClick={() => {
                if (lockStatus.isLocked || lockStatus.reason === 'completed' || lockStatus.reason === 'timeout') {
                  setModalOpen(true);
                } else {
                  setWarningModalOpen(true);
                }
              }}
              className="tap-bounce inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#DDB771]/60 bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#042625] dark:from-[#0B6E4F] dark:via-[#08A045] dark:to-[#0B6E4F] px-3.5 text-xs font-extrabold text-white hover:shadow-[0_0_20px_rgba(11,110,79,0.3)] transition-all cursor-pointer shadow-xs whitespace-nowrap active:scale-95"
            >
              <Lock className="h-3.5 w-3.5 text-[#DDB771]" aria-hidden="true" />
              <span>
                {lockStatus.isLocked
                  ? 'Resume 2h Lock'
                  : lockStatus.reason === 'completed' || lockStatus.reason === 'timeout'
                    ? 'View Lock Result'
                    : '2-Hour Lock Mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="tap-bounce inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary-light px-3.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full Focus Mode</span>
            </button>
          </div>
        </div>

        {/* Hardened Lock Active Notification Alert Banner */}
        {lockStatus.isLocked && (
          <div
            data-testid="card-hardened-lock-active-alert"
            onClick={() => setModalOpen(true)}
            className="rounded-2xl border border-[#DDB771]/60 bg-gradient-to-r from-[#073B3A] via-[#0B6E4F] to-[#042625] dark:from-[#052928] dark:via-[#073B3A] dark:to-[#052928] text-white p-3.5 flex items-center justify-between text-xs cursor-pointer shadow-lg hover:shadow-[0_0_20px_rgba(11,110,79,0.3)] transition"
          >
            <div className="flex items-center gap-2.5 font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-black/30 border border-[#DDB771]/40">
                <Lock className="h-4 w-4 text-[#DDB771]" />
              </span>
              <div>
                <p className="font-extrabold text-sm text-[#DDB771]">
                  2-Hour Hardened Lock Session Active
                </p>
                <p className="text-[11px] text-emerald-100/90 font-medium">
                  Lock lifts on 10,000 completions or 2-hour timeout. Tap to open full screen.
                </p>
              </div>
            </div>
            <span className="font-extrabold text-white underline text-xs ml-2 shrink-0">
              Return to Sanctuary →
            </span>
          </div>
        )}

        {/* Milestone Celebration Message if recently crossed */}
        {recentMilestone && (
          <div className="rounded-2xl border border-[#DDB771]/40 bg-[#DDB771]/15 p-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/40 dark:bg-[#073B3A] text-ink dark:text-[#E8C88B] font-bold">
                ✓
              </span>
              <div>
                <p className="font-bold text-ink">
                  {recentMilestone.title} ({recentMilestone.count.toLocaleString()} completed)
                </p>
                <p className="text-[11px] text-muted">{recentMilestone.reflection}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRecentMilestone(null)}
              className="text-[11px] text-muted hover:text-ink font-semibold ml-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Live Progress Bar & Stats */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-muted">
              Current Devotion Progress:
            </span>
            <span suppressHydrationWarning className="font-mono text-sm text-primary font-black tabular-nums">
              {state.count.toLocaleString()} / {state.target.toLocaleString()}{' '}
              <span className="text-xs text-muted font-normal">({pct}%)</span>
            </span>
          </div>

          <div className="relative h-3 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              suppressHydrationWarning
              className="h-full rounded-full bg-gradient-to-r from-primary to-[#08A045] transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-muted pt-0.5">
            <span>0</span>
            <span>2.5k</span>
            <span>5k (Halfway)</span>
            <span>7.5k</span>
            <span className={pct === 100 ? 'text-[#08A045] font-bold' : ''}>10,000 Done</span>
          </div>
        </div>

        {/* Active Formula Vocalized Display */}
        <div className="rounded-2xl border border-border/80 bg-surface/90 p-4 sm:p-5 space-y-2 text-center">
          <p
            className="font-arabic text-2xl sm:text-3xl font-bold text-ink leading-relaxed select-text"
            dir="rtl"
            lang="ar"
            translate="no"
          >
            {activeFormula.ar}
          </p>
          <p className="text-xs italic text-muted font-medium">
            “{activeFormula.transliteration}”
          </p>
          <p className="text-xs text-muted max-w-lg mx-auto">
            {activeFormula.en}
          </p>
        </div>

        {/* ── 10,000 Celestial Istighfār Portal Tap Disc ── */}
        <div className="my-3 flex flex-col items-center justify-center space-y-3">
          <div className="relative flex h-56 w-56 sm:h-64 sm:w-64 select-none items-center justify-center touch-manipulation">
            {/* SVG Circular 10,000 Devotion Progress Perimeter with 10 Milestone Illuminations */}
            <svg
              className="absolute inset-0 h-full w-full pointer-events-none select-none overflow-visible"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="card-istighfar-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#08A045" />
                  <stop offset="60%" stopColor="#0B6E4F" />
                  <stop offset="100%" stopColor="#DDB771" />
                </linearGradient>
              </defs>

              {/* Background Orbit Ring */}
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="currentColor"
                className="text-stone-300/40 dark:text-stone-800"
                strokeWidth="3.5"
              />

              {/* Active 10,000 Progress Arc */}
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="url(#card-istighfar-ring-gradient)"
                strokeWidth="4.5"
                strokeLinecap="round"
                className="transition-all duration-300 -rotate-90 origin-center"
                style={{
                  strokeDasharray: '515.22',
                  strokeDashoffset: `${515.22 - (515.22 * pct) / 100}`,
                }}
              />

              {/* 10 Sacred Milestone Pips (1k, 2k, 3k ... 10k) */}
              {milestonePips.map((pip) => (
                <circle
                  key={pip.mark}
                  cx={pip.x}
                  cy={pip.y}
                  r={pip.isReached ? 4 : 2.5}
                  className={`transition-all duration-300 ${
                    pip.isReached
                      ? 'fill-[#DDB771] stroke-white dark:stroke-stone-900 stroke-[1.5px]'
                      : 'fill-stone-300/60 dark:fill-stone-700/60'
                  }`}
                />
              ))}
            </svg>

            {/* Inner Tactile Tap Button */}
            <button
              type="button"
              data-testid="card-istighfar-tasbeeh-btn"
              onClick={() => handleIncrement(step)}
              aria-label={`Tap button to seek forgiveness: ${state.count} of ${state.target}`}
              className="tap-bounce relative z-10 flex h-40 w-40 sm:h-46 sm:w-46 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#073B3A] via-[#0B6E4F] to-[#042625] text-white shadow-2xl hover:shadow-[0_0_35px_rgba(11,110,79,0.35)] active:scale-95 transition-all cursor-pointer border-2 border-[#DDB771]/40 group select-none"
            >
              <span className="font-arabic text-xs sm:text-sm font-bold text-[#DDB771] drop-shadow-xs tracking-wide">
                أَسْتَغْفِرُ اللَّهَ
              </span>
              <span suppressHydrationWarning className="font-mono text-3xl sm:text-4xl font-black tracking-tight tabular-nums drop-shadow-md my-0.5">
                {state.count.toLocaleString()}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-100/90">
                of {state.target.toLocaleString()}
              </span>
              <span className="mt-1 rounded-full border border-[#DDB771]/40 bg-[#DDB771]/20 px-2.5 py-0.5 text-[10px] font-extrabold text-white tracking-wider uppercase shadow-xs">
                +{step} Tap
              </span>
            </button>
          </div>

          {/* Tap Step Multiplier Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-muted">Tap Step:</span>
            <div className="inline-flex rounded-xl border border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/60 p-1 text-xs">
              {[1, 10, 33, 100].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`istighfar-step-${s}`}
                  onClick={() => setStep(s)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                    step === s
                      ? 'bg-[#0B6E4F] text-white shadow-xs font-black'
                      : 'text-muted dark:text-[#A7D1C0] hover:text-ink dark:hover:text-[#F2F8EE]'
                  }`}
                >
                  +{s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Formula Selection Chips */}
        <div className="flex flex-wrap gap-1.5">
          {ISTIGHFAR_FORMULAS.map((formula) => {
            const isSelected = formula.id === state.selectedFormulaId;
            return (
              <button
                key={formula.id}
                type="button"
                onClick={() => setIstighfar10kFormula(formula.id)}
                aria-pressed={isSelected}
                className={`tap-bounce inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'border-primary bg-primary text-primary-fg shadow-xs'
                    : 'border-border bg-canvas text-ink hover:border-primary/40'
                }`}
              >
                <span>{formula.name}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Increment Controls (Touch targets >= 44px) */}
        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-muted block">
            Quick Invocations:
          </span>
          <div className="grid grid-cols-5 gap-2">
            {[1, 10, 33, 100, 1000].map((delta) => (
              <button
                key={delta}
                type="button"
                data-testid={`card-istighfar-add-${delta}`}
                onClick={() => handleIncrement(delta)}
                style={{ minHeight: '44px' }}
                className="tap-bounce inline-flex h-11 min-h-[44px] items-center justify-center rounded-xl border border-border dark:border-[#0B6E4F]/20 bg-surface dark:bg-[#073B3A]/60 text-xs font-extrabold text-ink dark:text-[#F2F8EE] hover:border-[#0B6E4F] hover:bg-[#0B6E4F]/10 hover:text-[#0B6E4F] dark:hover:bg-[#0B4E4D] dark:hover:border-[#0B6E4F]/40 transition-all cursor-pointer shadow-xs active:scale-95"
              >
                +{delta}
              </button>
            ))}
          </div>
        </div>

        {/* Action Row: Undo & Reset & Supabase Sync status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-border/70">
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-testid="card-istighfar-undo"
              onClick={handleUndo}
              disabled={state.history.length === 0}
              style={{ minHeight: '44px' }}
              className="inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-canvas px-3.5 text-xs font-semibold text-ink hover:border-primary/40 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              <span suppressHydrationWarning>
                Undo ({state.history[state.history.length - 1] ? `-${state.history[state.history.length - 1]}` : 'None'})
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 text-xs font-semibold text-[#FF3A20] hover:bg-[#FF3A20]/10 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <CloudCheck className="h-3.5 w-3.5 text-primary" />
            <span suppressHydrationWarning>
              {user ? 'Synced with Supabase Account' : 'Saved Locally (Offline First)'}
            </span>
          </div>
        </div>

        {/* Expandable Virtues & Divine Promises Drawer */}
        <div className="border-t border-border/70 pt-4">
          <button
            type="button"
            data-testid="toggle-istighfar-virtues"
            onClick={() => setShowVirtues((v) => !v)}
            aria-expanded={showVirtues}
            className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-canvas px-4 text-xs font-bold text-ink hover:border-primary/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Virtues &amp; Prophetic Promises of Istighfār ({ISTIGHFAR_VIRTUES.length})</span>
            </div>
            {showVirtues ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showVirtues && (
            <div className="mt-3 space-y-3">
              {ISTIGHFAR_VIRTUES.map((virtue) => (
                <article
                  key={virtue.id}
                  className="rounded-2xl border border-border bg-surface p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-primary">{virtue.source}</span>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-mono uppercase text-muted">
                      {virtue.category}
                    </span>
                  </div>

                  {virtue.arabic && (
                    <p
                      className="font-arabic text-sm sm:text-base text-ink font-semibold leading-relaxed"
                      dir="rtl"
                      lang="ar"
                      translate="no"
                    >
                      {virtue.arabic}
                    </p>
                  )}

                  <p className="text-ink leading-relaxed">{virtue.text}</p>

                  <div className="rounded-xl border border-border/60 bg-canvas p-2.5 text-muted">
                    <strong className="text-primary font-bold">Divine Benefit: </strong>
                    {virtue.benefit}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Focus Sanctuary Modal (local instance for unlocked focus mode) */}
      {!lockStatus.isLocked && lockStatus.reason !== 'completed' && lockStatus.reason !== 'timeout' && (
        <Istighfar10kModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          dark={dark}
          soundEnabled={soundEnabled}
        />
      )}

      {/* Pre-Session Hardened Lock Warning Modal */}
      <HardenedLockWarningModal
        isOpen={warningModalOpen}
        onClose={() => setWarningModalOpen(false)}
        onConfirm={async () => {
          setWarningModalOpen(false);
          startHardenedLock(state.count);
          setLockStatus(checkHardenedLock(state.count));
        }}
        dark={dark}
        currentCount={state.count}
        target={state.target}
      />
    </>
  );
}