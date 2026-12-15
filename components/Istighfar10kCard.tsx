'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckOutlineIcon,
  CloseOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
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
        className={`pk-frame pk-frame--raised space-y-5 bg-bg-raised p-5 text-ink sm:p-7 ${
          dark ? 'dark' : ''
        } ${className}`}
      >
        {/* Card Header & Milestone Meta */}
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <InlayFlower
              size={28}
              stroke="var(--lapis)"
              center="var(--jasper)"
              className="mt-1 shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="pk-badge pk-badge--lapis">10,000 Goal</span>
                {currentMilestone && (
                  <span className="pk-badge pk-badge--malachite">
                    {currentMilestone.title}
                  </span>
                )}
                {state.completedRounds > 0 && (
                  <span className="pk-badge pk-badge--carnelian">
                    {state.completedRounds}× Completed
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 font-display text-xl font-medium tracking-tight text-ink sm:text-2xl">
                10,000 Istighfār Sanctuary
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              data-testid="start-hardened-lock-btn"
              onClick={() => {
                if (
                  lockStatus.isLocked ||
                  lockStatus.reason === 'completed' ||
                  lockStatus.reason === 'timeout'
                ) {
                  setModalOpen(true);
                } else {
                  setWarningModalOpen(true);
                }
              }}
              className="pk-btn pk-btn--primary min-h-[44px] px-3.5 text-xs whitespace-nowrap"
            >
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
              className="pk-btn min-h-[44px] px-3.5 text-xs whitespace-nowrap"
            >
              <span>Full Focus Mode</span>
            </button>
          </div>
        </div>

        {/* Hardened Lock Active Notification Alert Banner */}
        {lockStatus.isLocked && (
          <div
            data-testid="card-hardened-lock-active-alert"
            onClick={() => setModalOpen(true)}
            className="flex cursor-pointer items-center justify-between gap-3 border border-carnelian bg-bg p-3.5 text-xs transition-colors hover:border-line-strong"
          >
            <div>
              <p className="font-medium text-carnelian">
                2-Hour Hardened Lock Session Active
              </p>
              <p className="mt-0.5 text-[11px] text-ink-3">
                Lock lifts on 10,000 completions or 2-hour timeout. Tap to open full screen.
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-lapis underline">
              Return to Sanctuary
            </span>
          </div>
        )}

        {/* Milestone Celebration Message if recently crossed */}
        {recentMilestone && (
          <div className="flex items-center justify-between gap-3 border border-malachite/50 bg-malachite-wash p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckOutlineIcon className="h-4 w-4 shrink-0 text-malachite" aria-hidden="true" />
              <div>
                <p className="font-medium text-ink">
                  {recentMilestone.title} ({recentMilestone.count.toLocaleString()} completed)
                </p>
                <p className="text-[11px] text-ink-3">{recentMilestone.reflection}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRecentMilestone(null)}
              className="min-h-[36px] shrink-0 px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Live Progress Bar & Stats */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              Current Devotion Progress
            </span>
            <span suppressHydrationWarning className="font-mono text-sm font-medium tabular-nums text-lapis">
              {state.count.toLocaleString()} / {state.target.toLocaleString()}{' '}
              <span className="text-xs font-normal text-ink-3">({pct}%)</span>
            </span>
          </div>

          <div className="relative h-1.5 w-full overflow-hidden border border-line bg-bg-sunken">
            <div
              suppressHydrationWarning
              className={`h-full transition-all duration-500 ease-out ${
                pct === 100 ? 'bg-malachite' : 'bg-lapis'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-0.5 font-mono text-[10px] text-ink-3">
            <span>0</span>
            <span>2.5k</span>
            <span>5k (Halfway)</span>
            <span>7.5k</span>
            <span className={pct === 100 ? 'font-medium text-malachite' : ''}>10,000 Done</span>
          </div>
        </div>

        {/* Active Formula Vocalized Display */}
        <div className="border border-line bg-bg p-5 text-center sm:p-6">
          <VineDivider variant="card" className="mb-4" />
          <p
            className="font-arabic text-2xl leading-[2.1] text-ink select-text sm:text-3xl"
            dir="rtl"
            lang="ar"
            translate="no"
          >
            {activeFormula.ar}
          </p>
          <p className="mt-3 text-xs italic text-ink-3">
            “{activeFormula.transliteration}”
          </p>
          <p className="mx-auto mt-2 max-w-lg font-display text-base italic text-ink-2">
            {activeFormula.en}
          </p>
          <VineDivider variant="card" className="mt-4" />
        </div>

        {/* 10,000 Tap Centerpiece */}
        <div className="my-2 flex flex-col items-center justify-center space-y-4">
          <div className="relative flex flex-col items-center justify-center">
            <button
              type="button"
              data-testid="card-istighfar-tasbeeh-btn"
              onClick={() => handleIncrement(step)}
              aria-label={`Tap button to seek forgiveness: ${state.count} of ${state.target}`}
              className="pk-frame group relative flex min-h-[168px] min-w-[220px] select-none flex-col items-center justify-center border border-line-strong bg-bg px-6 py-5 text-ink transition-colors hover:border-lapis active:bg-bg-sunken touch-manipulation sm:min-w-[260px]"
            >
              <span
                className="font-arabic text-base text-lapis"
                dir="rtl"
                lang="ar"
                translate="no"
              >
                أَسْتَغْفِرُ اللَّهَ
              </span>
              <span
                suppressHydrationWarning
                className="my-1 font-display text-4xl font-medium tracking-tight tabular-nums text-ink sm:text-5xl"
              >
                {state.count.toLocaleString()}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                of {state.target.toLocaleString()}
              </span>
              <span className="mt-2.5 border border-lapis bg-lapis-wash px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                +{step} Tap
              </span>
            </button>

            {/* 10 Milestone Markers row */}
            <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {milestonePips.map((pip) => (
                <span
                  key={pip.mark}
                  title={`${pip.mark.toLocaleString()}`}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    pip.isReached
                      ? 'bg-carnelian'
                      : 'border border-line-strong bg-bg'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Tap Step Multiplier Selector */}
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              Tap Step
            </span>
            <div className="inline-flex border border-line bg-bg">
              {[1, 10, 33, 100].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`istighfar-step-${s}`}
                  onClick={() => setStep(s)}
                  className={`min-h-[40px] border-r border-line px-3 font-mono text-xs last:border-r-0 transition-colors ${
                    step === s
                      ? 'bg-lapis text-on-accent'
                      : 'text-ink-2 hover:bg-bg-sunken hover:text-ink'
                  }`}
                >
                  +{s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Formula Selection Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {ISTIGHFAR_FORMULAS.map((formula) => {
            const isSelected = formula.id === state.selectedFormulaId;
            return (
              <button
                key={formula.id}
                type="button"
                onClick={() => setIstighfar10kFormula(formula.id)}
                aria-pressed={isSelected}
                className={`min-h-[44px] border px-3 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-carnelian bg-carnelian-wash text-carnelian'
                    : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                <span>{formula.name}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Increment Controls (Touch targets >= 44px) */}
        <div className="space-y-2">
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
            Quick Invocations
          </span>
          <div className="grid grid-cols-5 gap-2">
            {[1, 10, 33, 100, 1000].map((delta) => (
              <button
                key={delta}
                type="button"
                data-testid={`card-istighfar-add-${delta}`}
                onClick={() => handleIncrement(delta)}
                style={{ minHeight: '44px' }}
                className="pk-btn min-h-[44px] font-mono text-xs"
              >
                +{delta}
              </button>
            ))}
          </div>
        </div>

        {/* Action Row: Undo & Reset & Supabase Sync status */}
        <div className="flex flex-col justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-testid="card-istighfar-undo"
              onClick={handleUndo}
              disabled={state.history.length === 0}
              style={{ minHeight: '44px' }}
              className="pk-btn min-h-[44px] px-3.5 text-xs disabled:pointer-events-none disabled:opacity-40"
            >
              <span suppressHydrationWarning>
                Undo ({state.history[state.history.length - 1] ? `-${state.history[state.history.length - 1]}` : 'None'})
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center justify-center border border-line bg-bg px-3.5 text-xs font-medium text-carnelian transition-colors hover:border-carnelian"
            >
              Reset
            </button>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
            <span className="h-1.5 w-1.5 rounded-full bg-malachite" aria-hidden="true" />
            <span suppressHydrationWarning>
              {user ? 'Synced with Account' : 'Saved Locally'}
            </span>
          </div>
        </div>

        {/* Expandable Virtues & Divine Promises Drawer */}
        <div className="border-t border-line pt-4">
          <button
            type="button"
            data-testid="toggle-istighfar-virtues"
            onClick={() => setShowVirtues((v) => !v)}
            aria-expanded={showVirtues}
            className="flex min-h-[44px] w-full items-center justify-between border border-line bg-bg px-4 text-xs font-medium text-ink transition-colors hover:border-line-strong"
          >
            <span>Virtues &amp; Prophetic Promises of Istighfār ({ISTIGHFAR_VIRTUES.length})</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              {showVirtues ? 'Hide' : 'Read'}
            </span>
          </button>

          {showVirtues && (
            <div className="mt-3 space-y-3">
              {ISTIGHFAR_VIRTUES.map((virtue) => (
                <article
                  key={virtue.id}
                  className="space-y-2.5 border border-line bg-bg p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-lapis">{virtue.source}</span>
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

                  <p className="leading-relaxed text-ink">{virtue.text}</p>

                  <div className="border-t border-line pt-2.5 text-ink-3">
                    <strong className="font-medium text-ink">Benefit: </strong>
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