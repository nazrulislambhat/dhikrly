'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  RotateCcw,
  Heart,
  Undo2,
  CheckCircle2,
} from 'lucide-react';
import {
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_VIRTUES,
  incrementIstighfar10k,
  loadIstighfar10kState,
  resetIstighfar10k,
  setIstighfar10kFormula,
  subscribeIstighfar10k,
  undoIstighfar10k,
  type Istighfar10kState,
  type IstighfarMilestone,
} from '@/lib/istighfar10k';
import { playCheck, playComplete } from '@/lib/sounds';

interface Istighfar10kModalProps {
  isOpen: boolean;
  onClose: () => void;
  dark?: boolean;
  soundEnabled?: boolean;
}

export default function Istighfar10kModal({
  isOpen,
  onClose,
  dark = false,
  soundEnabled = true,
}: Istighfar10kModalProps) {
  const [state, setState] = useState<Istighfar10kState>(() => loadIstighfar10kState());
  const [activeTab, setActiveTab] = useState<'counter' | 'virtues'>('counter');
  const [stepDelta, setStepDelta] = useState<number>(1);
  const [activeMilestoneNotification, setActiveMilestoneNotification] = useState<IstighfarMilestone | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setState(loadIstighfar10kState());
    });
    const unsub = subscribeIstighfar10k((next) => {
      setState(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [isOpen]);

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
      if (soundEnabled) {
        if (justCompleted || reachedMilestone) {
          playComplete();
        } else {
          playCheck();
        }
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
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
    if (window.confirm('Reset your 10,000 Istighfār counter back to 0?')) {
      const next = resetIstighfar10k();
      setState(next);
      setActiveMilestoneNotification(null);
    }
  }, []);

  // Keyboard shortcut handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleIncrement(stepDelta);
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stepDelta, handleIncrement, handleUndo, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="10,000 Istighfār Sanctuary"
      className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
        dark
          ? 'bg-[#050e0a] text-white'
          : 'bg-gradient-to-b from-[#f4faf6] via-white to-[#edf7f2] text-stone-900'
      }`}
    >
      {/* Top Header Bar */}
      <header className="w-full flex items-center justify-between px-5 sm:px-8 py-4 border-b border-border/50 bg-surface/60 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <Heart className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
              10,000 Istighfār Sanctuary
            </h2>
            <p className="text-xs text-muted font-medium">
              Full Focus Mode · Prophetic Remembrance &amp; Cleansing of the Heart
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* View Switcher Pills */}
          <div className="flex rounded-xl border border-border bg-canvas p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('counter')}
              aria-pressed={activeTab === 'counter'}
              className={`min-h-9 rounded-lg px-3 transition-colors cursor-pointer ${
                activeTab === 'counter'
                  ? 'bg-primary text-primary-fg'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Counter
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('virtues')}
              aria-pressed={activeTab === 'virtues'}
              className={`min-h-9 rounded-lg px-3 transition-colors cursor-pointer ${
                activeTab === 'virtues'
                  ? 'bg-primary text-primary-fg'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Virtues &amp; Proofs
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Full Focus Sanctuary"
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-canvas text-muted hover:text-ink hover:border-primary/40 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Milestone Alert Banner if active */}
      {activeMilestoneNotification && (
        <div className="bg-[#DDB771]/20 border-b border-[#DDB771]/30 px-6 py-2.5 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 font-bold text-ink">
            <CheckCircle2 className="h-4 w-4 text-[#08A045] shrink-0" />
            <span>
              {activeMilestoneNotification.title} ({activeMilestoneNotification.count.toLocaleString()} completed)
            </span>
            <span className="font-arabic font-normal text-muted" dir="rtl">
              {activeMilestoneNotification.titleAr}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveMilestoneNotification(null)}
            className="text-[11px] font-semibold text-muted hover:text-ink cursor-pointer ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Full Screen Body */}
      <div className="flex-1 overflow-y-auto w-full max-w-3xl mx-auto p-4 sm:p-8 space-y-6">
        {activeTab === 'counter' ? (
          <>
            {/* Formula Switcher Pills */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted block">
                Select Istighfār Formula:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ISTIGHFAR_FORMULAS.map((formula) => {
                  const isSelected = formula.id === state.selectedFormulaId;
                  return (
                    <button
                      key={formula.id}
                      type="button"
                      onClick={() => setIstighfar10kFormula(formula.id)}
                      aria-pressed={isSelected}
                      className={`min-h-11 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-primary bg-primary/10 shadow-xs'
                          : 'border-border bg-canvas hover:border-primary/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${isSelected ? 'text-primary' : 'text-ink'}`}>
                          {formula.name}
                        </span>
                        <span
                          className="font-arabic text-sm text-ink/90 shrink-0"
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
            <div className="rounded-3xl border border-border bg-surface/90 p-6 text-center space-y-3 shadow-xs">
              <p
                className="font-arabic text-3xl sm:text-4xl font-bold leading-relaxed text-ink select-text"
                dir="rtl"
                lang="ar"
                translate="no"
              >
                {activeFormula.ar}
              </p>

              <p className="text-sm font-medium italic text-muted">
                “{activeFormula.transliteration}”
              </p>

              <p className="text-xs sm:text-sm text-muted max-w-lg mx-auto">
                {activeFormula.en}
              </p>
              <p className="text-xs text-primary/80 font-medium">
                {activeFormula.hadithNote}
              </p>
            </div>

            {/* Giant Tactile Tap Zone */}
            <div className="flex flex-col items-center justify-center py-4">
              <button
                type="button"
                data-testid="istighfar-tap-zone"
                onClick={() => handleIncrement(stepDelta)}
                aria-label={`Increment by ${stepDelta}. Current count ${state.count.toLocaleString()} of ${state.target.toLocaleString()}`}
                className="group relative flex flex-col items-center justify-center h-52 w-52 sm:h-60 sm:w-60 rounded-full border-4 border-primary/40 bg-gradient-to-b from-primary/15 to-primary/5 hover:border-primary hover:from-primary/25 hover:to-primary/15 active:scale-95 transition-all shadow-xl cursor-pointer select-none"
              >
                <span className="font-mono text-4xl sm:text-5xl font-black text-ink tracking-tight tabular-nums">
                  {state.count.toLocaleString()}
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary mt-1">
                  of {state.target.toLocaleString()}
                </span>
                <span className="text-xs text-muted mt-1.5 group-hover:text-ink font-semibold">
                  Tap or Space ({stepDelta > 1 ? `+${stepDelta}` : '+1'})
                </span>

                {/* Circular Progress Arc Indicator */}
                <svg
                  className="absolute inset-0 h-full w-full -rotate-90 pointer-events-none"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <circle
                    className="fill-none stroke-black/5 dark:stroke-white/10 stroke-[3px]"
                    cx="50"
                    cy="50"
                    r="46"
                  />
                  <circle
                    className="fill-none stroke-primary stroke-[4px] [stroke-linecap:round] transition-all duration-300"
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
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted">Tap Increment Multiplier:</span>
                <span className="font-mono font-bold text-primary">{pct}% Complete</span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[1, 10, 33, 100, 1000].map((step) => (
                  <button
                    key={step}
                    type="button"
                    data-testid={`istighfar-step-${step}`}
                    onClick={() => setStepDelta(step)}
                    className={`min-h-11 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      stepDelta === step
                        ? 'border-primary bg-primary text-primary-fg shadow-xs'
                        : 'border-border bg-canvas text-ink hover:border-primary/40'
                    }`}
                  >
                    +{step}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Controls: Undo & Reset */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                data-testid="istighfar-undo-btn"
                onClick={handleUndo}
                disabled={state.history.length === 0}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-canvas px-4 text-xs font-semibold text-ink hover:border-primary/40 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                <span>Undo ({state.history[state.history.length - 1] ? `-${state.history[state.history.length - 1]}` : 'None'})</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-canvas px-4 text-xs font-semibold text-[#FF3A20] hover:bg-[#FF3A20]/10 transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </>
        ) : (
          /* Virtues & Scriptural Proofs View */
          <div className="space-y-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/10 p-5 space-y-1 text-xs">
              <span className="font-bold text-primary uppercase tracking-wider block text-sm">
                Prophetic Secrets &amp; Spiritual Benefits
              </span>
              <p className="text-muted leading-relaxed">
                Istighfār is not only for the forgiveness of sins; in the Qur’an and prophetic Sunnah, it is the master key for unburdening hearts, drawing abundant sustenance, and removing grief.
              </p>
            </div>

            <div className="space-y-3">
              {ISTIGHFAR_VIRTUES.map((virtue) => (
                <article
                  key={virtue.id}
                  className="rounded-2xl border border-border bg-canvas p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-primary">
                      {virtue.source}
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-mono uppercase text-muted">
                      {virtue.category}
                    </span>
                  </div>

                  {virtue.arabic && (
                    <p
                      className="font-arabic text-base sm:text-lg text-ink font-semibold leading-relaxed"
                      dir="rtl"
                      lang="ar"
                      translate="no"
                    >
                      {virtue.arabic}
                    </p>
                  )}

                  <p className="text-xs sm:text-sm text-ink leading-relaxed">
                    {virtue.text}
                  </p>

                  <div className="rounded-xl border border-border/70 bg-surface p-3 text-xs text-muted">
                    <strong className="text-primary font-bold">Blessing: </strong>
                    {virtue.benefit}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Hints */}
      <footer className="w-full px-6 py-3 border-t border-border/50 bg-surface/60 backdrop-blur-md flex flex-wrap items-center justify-between text-[11px] text-muted shrink-0">
        <span>Shortcuts: <kbd className="rounded border px-1.5 py-0.5">Space</kbd> increment, <kbd className="rounded border px-1.5 py-0.5">U</kbd> undo, <kbd className="rounded border px-1.5 py-0.5">Esc</kbd> exit full screen</span>
        <span className="font-semibold text-primary">Dhikrly Halal Khidmah · Offline First</span>
      </footer>
    </div>
  );
}
