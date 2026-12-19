'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BigNumber, Sheet } from '@/components/ui';
import {
  ISTIGHFAR_FORMULAS,
  ISTIGHFAR_TARGET,
  ISTIGHFAR_VIRTUES,
  flushIstighfar10kState,
  incrementIstighfar10k,
  loadIstighfar10kState,
  releaseLegacyLock,
  resetIstighfar10k,
  setIstighfar10kFormula,
  subscribeIstighfar10k,
  undoIstighfar10k,
  type Istighfar10kState,
} from '@/lib/istighfar10k';
import { playCheck, playComplete } from '@/lib/sounds';

const SHORT_NAME: Record<string, string> = {
  astaghfirullah: 'Astaghfirullāh',
  'wa-atubu-ilayh': 'Astaghfirullāha wa atūbu ilayh',
  'rabbi-ghfir-li': 'Rabbi-ghfir lī',
};
const GOALS = [100, 500, 1000, 3000];
const STEPS = [1, 10, 33, 100];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const fmt = (n: number) => n.toLocaleString('en-US');

function useIstighfarState() {
  const [state, setState] = useState<Istighfar10kState>(() => loadIstighfar10kState());
  useEffect(() => {
    // The two-hour lock is gone; make sure nobody is left stuck in it.
    releaseLegacyLock();
    queueMicrotask(() => setState(loadIstighfar10kState()));
    return subscribeIstighfar10k(setState);
  }, []);
  return [state, setState] as const;
}

function Totals({ state }: { state: Istighfar10kState }) {
  const today = state.dailyHistory[todayKey()] ?? 0;
  const pct = Math.min(100, Math.round((state.count / ISTIGHFAR_TARGET) * 100));
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="z-tile p-4">
        <p className="text-[13px] font-semibold text-ink-2">Today</p>
        <BigNumber size={30} rollKey={today}>{fmt(today)}</BigNumber>
      </div>
      <div className="z-tile p-4">
        <p className="text-[13px] font-semibold text-ink-2">Towards 10,000</p>
        <BigNumber size={30} rollKey={state.count}>{fmt(state.count)}</BigNumber>
        <span className="z-bar mt-2 block" aria-label={`${pct}% of 10,000`}>
          <span style={{ width: `${pct}%` }} />
        </span>
      </div>
    </div>
  );
}

/** Full-screen counter for one sitting. Nothing is locked: every tap is saved and it can end at any time. */
function Sitting({
  goal,
  soundEnabled,
  onEnd,
}: {
  goal: number | null;
  soundEnabled: boolean;
  onEnd: (counted: number) => void;
}) {
  const [state, setState] = useIstighfarState();
  const [counted, setCounted] = useState(0);
  const [step, setStep] = useState(1);
  const [note, setNote] = useState<string | null>(null);
  const formula = ISTIGHFAR_FORMULAS.find((f) => f.id === state.selectedFormulaId) ?? ISTIGHFAR_FORMULAS[0];
  const reached = goal !== null && counted >= goal;

  const count = useCallback(() => {
    const res = incrementIstighfar10k(step);
    setState(res.state);
    const next = counted + step;
    setCounted(next);
    if (res.justCompleted) {
      setNote('10,000 reached. Alḥamdulillāh.');
      if (soundEnabled) playComplete();
    } else if (res.reachedMilestone) {
      setNote(`${fmt(res.reachedMilestone.count)} reached`);
      if (soundEnabled) playComplete();
    } else if (goal !== null && counted < goal && next >= goal) {
      setNote('Goal for this sitting reached');
      if (soundEnabled) playComplete();
    } else if (soundEnabled) {
      playCheck();
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // Vibration is optional.
      }
    }
  }, [step, counted, goal, soundEnabled, setState]);

  const undo = () => {
    const before = state.count;
    const after = undoIstighfar10k();
    setState(after);
    setCounted((c) => Math.max(0, c - (before - after.count)));
  };

  const end = useCallback(() => {
    flushIstighfar10kState();
    onEnd(counted);
  }, [counted, onEnd]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        count();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        end();
      }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [count, end]);

  const pct = goal ? Math.min(100, Math.round((counted / goal) * 100)) : 0;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Istighfār sitting" className="fixed inset-0 z-[200] flex justify-center bg-bg">
      <div className="flex h-full w-full max-w-[560px] flex-col">
        <header className="px-[var(--gutter)] pt-[max(14px,env(safe-area-inset-top))]">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <span className="text-[15px] font-semibold text-ink-2">{goal ? `Goal ${fmt(goal)}` : 'No goal'}</span>
            <button type="button" onClick={end} className="s-quiet text-[16px]" data-testid="end-sitting">
              End sitting
            </button>
          </div>
          {goal !== null && (
            <span className="z-bar mt-2 block">
              <span style={{ width: `${pct}%` }} />
            </span>
          )}
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-7 px-[var(--gutter)]">
          <div className="text-center">
            <p dir="rtl" lang="ar" className="font-quran text-[30px] leading-[1.8] text-ink">
              {formula.ar}
            </p>
            <p className="text-[14px] text-ink-2">
              {formula.transliteration}. {formula.en}
            </p>
          </div>
          <button
            type="button"
            onClick={count}
            data-testid="sitting-count"
            aria-label={`Count. ${counted} in this sitting${goal ? ` of ${goal}` : ''}. Tap or press Space`}
            className="relative grid h-[200px] w-[200px] place-items-center rounded-full bg-tint text-on-tint"
          >
            {counted > 0 && <span key={counted} aria-hidden="true" className="tap-pulse" />}
            <span className="flex flex-col items-center leading-none">
              <span className="s-number text-[56px]">
                <span key={counted} className={counted > 0 ? 'num-bump' : undefined}>
                  {fmt(counted)}
                </span>
              </span>
              <span className="mt-2 text-[14px] opacity-85">{reached ? 'Goal reached' : step === 1 ? 'tap to count' : `+${step} a tap`}</span>
            </span>
          </button>
          <p className="min-h-5 text-center text-[14px] font-semibold text-ink" aria-live="polite">
            {note}
          </p>
          <div className="flex items-center gap-2" role="group" aria-label="Each tap counts">
            {STEPS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={step === s}
                onClick={() => setStep(s)}
                className={`z-chip ${step === s ? 'is-on' : ''}`}
              >
                +{s}
              </button>
            ))}
            <button type="button" onClick={undo} disabled={counted === 0} className="s-quiet ml-2 text-[14px] disabled:text-ink-3">
              Undo
            </button>
          </div>
        </div>

        <div className="space-y-2 px-[var(--gutter)] pb-[max(20px,env(safe-area-inset-bottom))]">
          <Totals state={state} />
          <p className="text-center text-[13px] text-ink-2">Every tap is saved. End any time and carry on later.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The 10,000 Istighfār tab: totals, a sitting to start, the formula, and why it matters. */
export default function Istighfar10k({ soundEnabled = true }: { soundEnabled?: boolean }) {
  const [state, setState] = useIstighfarState();
  const [goal, setGoal] = useState<number | null>(500);
  const [sitting, setSitting] = useState<{ goal: number | null } | null>(null);
  const [last, setLast] = useState<number | null>(null);
  const [virtuesOpen, setVirtuesOpen] = useState(false);

  return (
    <div className="space-y-5" data-testid="istighfar-10k">
      <Totals state={state} />
      {state.completedRounds > 0 && (
        <p className="text-[14px] text-ink-2">
          10,000 completed {state.completedRounds === 1 ? 'once' : `${state.completedRounds} times`}. Alḥamdulillāh.
        </p>
      )}

      <section className="z-tile p-5" aria-labelledby="sitting-title">
        <h2 id="sitting-title" className="text-[18px] font-bold text-ink">Start a sitting</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          The screen goes quiet with just the counter. End whenever you like; your count is kept.
        </p>
        {last !== null && (
          <p className="mt-2 text-[14px] text-ink" aria-live="polite">
            Last sitting: {fmt(last)}.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Goal for this sitting">
          {GOALS.map((g) => (
            <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)} className={`z-chip ${goal === g ? 'is-on' : ''}`}>
              {fmt(g)}
            </button>
          ))}
          <button type="button" aria-pressed={goal === null} onClick={() => setGoal(null)} className={`z-chip ${goal === null ? 'is-on' : ''}`}>
            No goal
          </button>
        </div>
        <button type="button" data-testid="start-sitting" onClick={() => setSitting({ goal })} className="s-btn s-btn--primary mt-5 w-full">
          {goal ? `Start ${fmt(goal)}` : 'Start'}
        </button>
      </section>

      <section aria-labelledby="formula-title">
        <h2 id="formula-title" className="mb-2 text-[17px] font-bold text-ink">What you say</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Formula">
          {ISTIGHFAR_FORMULAS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={state.selectedFormulaId === f.id}
              onClick={() => setState(setIstighfar10kFormula(f.id))}
              className={`z-chip ${state.selectedFormulaId === f.id ? 'is-on' : ''}`}
            >
              {SHORT_NAME[f.id] ?? f.transliteration}
            </button>
          ))}
        </div>
        {(() => {
          const f = ISTIGHFAR_FORMULAS.find((x) => x.id === state.selectedFormulaId) ?? ISTIGHFAR_FORMULAS[0];
          return (
            <div className="z-tile mt-3 p-5">
              <p dir="rtl" lang="ar" className="text-right font-quran text-[26px] leading-[1.8] text-ink">{f.ar}</p>
              <p className="mt-1 text-[15px] text-ink">{f.en}</p>
              <p className="mt-1 text-[13px] text-ink-2">{f.hadithNote}</p>
            </div>
          );
        })()}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setVirtuesOpen(true)} className="s-quiet text-[14px]">
          Why Istighfār
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Start the 10,000 again from zero? Your daily history stays.')) setState(resetIstighfar10k());
          }}
          className="s-quiet text-[14px] text-ink-2"
        >
          Start over from zero
        </button>
      </div>

      <Sheet open={virtuesOpen} onClose={() => setVirtuesOpen(false)} label="Why Istighfār">
        <h2 className="mb-2 text-[20px] font-bold text-ink">Why Istighfār</h2>
        <div className="divide-y divide-line">
          {ISTIGHFAR_VIRTUES.map((v) => (
            <article key={v.id} className="py-4">
              {v.arabic && (
                <p dir="rtl" lang="ar" className="text-right font-quran text-[21px] leading-[1.9] text-ink">{v.arabic}</p>
              )}
              <p className="mt-2 text-[15px] leading-relaxed text-ink">{v.text}</p>
              <p className="mt-1 text-[13px] text-ink-2">{v.source}</p>
            </article>
          ))}
        </div>
      </Sheet>

      {sitting && (
        <Sitting
          goal={sitting.goal}
          soundEnabled={soundEnabled}
          onEnd={(n) => {
            setSitting(null);
            setLast(n);
            setState(loadIstighfar10kState());
          }}
        />
      )}
    </div>
  );
}
