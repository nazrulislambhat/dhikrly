'use client';

import { useState, useMemo, useEffect } from 'react';
import AppShell from '@/components/AppShell';
import { BigNumber, Button, Card, RoundButton, SectionHead, Sheet, TopBar, cx } from '@/components/ui';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  getQadaState,
  saveQadaState,
  type QadaPrayerName,
  type QadaState,
} from '@/lib/qadaStorage';

interface PrayerMeta {
  key: QadaPrayerName;
  name: string;
  arabicName: string;
  rakats: number;
}

const PRAYER_LIST: PrayerMeta[] = [
  { key: 'fajr', name: 'Fajr', arabicName: 'الفَجْر', rakats: 2 },
  { key: 'dhuhr', name: 'Dhuhr', arabicName: 'الظُّهْر', rakats: 4 },
  { key: 'asr', name: 'Asr', arabicName: 'العَصْر', rakats: 4 },
  { key: 'maghrib', name: 'Maghrib', arabicName: 'المَغْرِب', rakats: 3 },
  { key: 'isha', name: 'Isha', arabicName: 'العِشَاء', rakats: 4 },
  { key: 'witr', name: 'Witr', arabicName: 'الوِتْر', rakats: 3 },
];

export default function QadaPage() {
  const [dark, setDark] = useState<boolean>(false);
  const [state, setState] = useState<QadaState | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardYears, setWizardYears] = useState(1);
  const [wizardMonths, setWizardMonths] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    queueMicrotask(() => {
      setDark(load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark);
      setState(getQadaState());
    });
  }, []);

  useEffect(() => {
    const handleUpdate = () => setState(getQadaState());
    window.addEventListener('dhikrly:qada-updated', handleUpdate);
    return () => window.removeEventListener('dhikrly:qada-updated', handleUpdate);
  }, []);

  const totalRemaining = useMemo(() => {
    if (!state) return 0;
    return state.fajr + state.dhuhr + state.asr + state.maghrib + state.isha + state.witr;
  }, [state]);

  const totalCompleted = state?.totalMadeUp ?? 0;
  const initialBase = Math.max(state?.totalInitial ?? 0, totalRemaining + totalCompleted);
  const progressPct = initialBase > 0 ? Math.min(100, Math.round((totalCompleted / initialBase) * 100)) : 0;

  const projectedDays = useMemo(() => {
    if (!state?.dailyTarget || state.dailyTarget <= 0 || totalRemaining <= 0) return 0;
    return Math.ceil(totalRemaining / state.dailyTarget);
  }, [totalRemaining, state?.dailyTarget]);

  const projectedDateStr = useMemo(() => {
    if (projectedDays <= 0) return '';
    const d = new Date();
    d.setDate(d.getDate() + projectedDays);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [projectedDays]);

  const updateCount = (key: QadaPrayerName, delta: number) => {
    if (!state) return;
    const current = state[key];
    const updated = Math.max(0, current + delta);
    const madeUpDelta = delta < 0 ? Math.abs(delta) : 0;

    const nextState: QadaState = {
      ...state,
      [key]: updated,
      totalMadeUp: state.totalMadeUp + madeUpDelta,
    };
    setState(nextState);
    saveQadaState(nextState);
  };

  const updateFasts = (delta: number) => {
    if (!state) return;
    const nextState: QadaState = { ...state, fasts: Math.max(0, (state.fasts ?? 0) + delta) };
    setState(nextState);
    saveQadaState(nextState);
  };

  const applyWizardEstimate = () => {
    if (!state) return;
    const totalDays = wizardYears * 365 + wizardMonths * 30;
    if (totalDays <= 0) return;

    const nextState: QadaState = {
      ...state,
      fajr: totalDays,
      dhuhr: totalDays,
      asr: totalDays,
      maghrib: totalDays,
      isha: totalDays,
      witr: totalDays,
      totalInitial: totalDays * 6,
      totalMadeUp: 0,
    };
    setState(nextState);
    saveQadaState(nextState);
    setShowWizard(false);
  };

  const setPace = (rate: number) => {
    if (!state) return;
    const updated = { ...state, dailyTarget: rate };
    setState(updated);
    saveQadaState(updated);
  };

  return (
    <AppShell active="qada" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <TopBar
        title="Qaḍāʾ"
        subtitle="Prayers and fasts to make up"
        action={
          <button type="button" onClick={() => setShowWizard(true)}>
            Estimate
          </button>
        }
      />

      {state && (
        <>
          <Card className="mt-1">
            <div className="text-[13px] font-medium text-ink-2">To make up</div>
            <BigNumber tint size={54} className="mt-1" rollKey={totalRemaining}>
              {totalRemaining.toLocaleString('en-GB')}
            </BigNumber>
            <p className="m-0 mt-2 text-[14.5px] text-ink-2">
              {totalRemaining === 0
                ? totalCompleted > 0
                  ? `All made up. ${totalCompleted.toLocaleString('en-GB')} prayed in total.`
                  : 'Nothing recorded. Add what you owe below, or estimate it from the years missed.'
                : `At ${state.dailyTarget} a day you finish on ${projectedDateStr}.`}
            </p>
            {initialBase > 0 && (
              <div className="mt-4 h-1.5 rounded-full bg-fill" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Made up so far">
                <div className="h-1.5 rounded-full bg-tint" style={{ width: `${progressPct}%` }} />
              </div>
            )}
          </Card>

          <SectionHead>Owed</SectionHead>
          {PRAYER_LIST.map((p) => (
            <div key={p.key} className="flex min-h-[60px] items-center border-b border-line px-[var(--gutter)] md:px-8">
              <span className="flex-1 text-[16px]">{p.name}</span>
              <RoundButton aria-label={`Made up one ${p.name}`} disabled={state[p.key] <= 0} onClick={() => updateCount(p.key, -1)}>
                −
              </RoundButton>
              <span className="tabular w-[64px] text-center text-[19px] font-bold">
                <span key={state[p.key]} className="num-roll">{state[p.key]}</span>
              </span>
              <RoundButton aria-label={`Add one owed ${p.name}`} onClick={() => updateCount(p.key, 1)}>
                +
              </RoundButton>
            </div>
          ))}
          <p className="m-0 px-[var(--gutter)] pt-2.5 text-[13px] text-ink-2 md:px-8">Tap minus each time you make one up.</p>

          <SectionHead>Fasts</SectionHead>
          <div className="flex min-h-[60px] items-center border-b border-line px-[var(--gutter)] md:px-8">
            <span className="flex-1 text-[16px]">Fasts owed</span>
            <RoundButton aria-label="Made up one fast" disabled={(state.fasts ?? 0) <= 0} onClick={() => updateFasts(-1)}>
              −
            </RoundButton>
            <span className="tabular w-[64px] text-center text-[19px] font-bold">
              <span key={state.fasts} className="num-roll">{state.fasts ?? 0}</span>
            </span>
            <RoundButton aria-label="Add one fast owed" onClick={() => updateFasts(1)}>
              +
            </RoundButton>
          </div>
          <p className="m-0 px-[var(--gutter)] pt-2.5 text-[13px] text-ink-2 md:px-8">
            A day of Ramadan marked missed adds one here. Marking it fasted again takes it off.
          </p>

          <SectionHead>Daily pace</SectionHead>
          <div className="flex flex-wrap gap-2 px-[var(--gutter)] md:px-8" role="radiogroup" aria-label="Prayers to make up each day">
            {[1, 2, 5, 10].map((rate) => (
              <button
                key={rate}
                type="button"
                role="radio"
                aria-checked={state.dailyTarget === rate}
                onClick={() => setPace(rate)}
                className={cx(
                  'h-10 whitespace-nowrap rounded-full px-4 text-[14px] font-medium',
                  state.dailyTarget === rate ? 'bg-tint text-on-tint' : 'bg-alt text-ink hover:bg-fill',
                )}
              >
                {rate} a day
              </button>
            ))}
          </div>
          {state.dailyTarget === 5 && <p className="m-0 px-[var(--gutter)] pt-2.5 text-[13px] text-ink-2 md:px-8">One with each of the five daily prayers.</p>}

          <div className="px-[var(--gutter)] pt-8 md:px-8">
            <p className="m-0 text-[15px] leading-relaxed text-ink">
              “Whoever forgets a prayer or sleeps through it, its expiation is to pray it when he remembers it.”
            </p>
            <p className="m-0 mt-1.5 text-[13px] text-ink-2">
              Ṣaḥīḥ Muslim 684. Make-up prayers can be prayed at any time except sunrise, the sun at its zenith and sunset.
            </p>
          </div>
        </>
      )}

      <Sheet open={showWizard} onClose={() => setShowWizard(false)} label="Estimate missed prayers">
        <h2 className="m-0 text-[22px] font-bold tracking-[-0.02em]">Estimate missed prayers</h2>
        <p className="m-0 mt-1.5 text-[14.5px] text-ink-2">From how long prayers were missed. This replaces the counts above.</p>
        <label htmlFor="qada-years" className="mt-5 block text-[14px] font-medium">
          Years: <span className="tabular font-bold">{wizardYears}</span>
        </label>
        <input id="qada-years" type="range" min="0" max="15" step="1" value={wizardYears} onChange={(e) => setWizardYears(Number(e.target.value))} className="mt-2 w-full accent-[var(--tint)]" />
        <label htmlFor="qada-months" className="mt-4 block text-[14px] font-medium">
          Months: <span className="tabular font-bold">{wizardMonths}</span>
        </label>
        <input id="qada-months" type="range" min="0" max="11" step="1" value={wizardMonths} onChange={(e) => setWizardMonths(Number(e.target.value))} className="mt-2 w-full accent-[var(--tint)]" />
        <p className="m-0 mt-4 text-[14px] text-ink-2">
          {(wizardYears * 365 + wizardMonths * 30).toLocaleString('en-GB')} days of each of the six prayers.
        </p>
        <div className="mt-5 flex gap-2.5">
          <Button variant="soft" size="lg" className="flex-1" onClick={() => setShowWizard(false)}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1" onClick={applyWizardEstimate}>
            Use this estimate
          </Button>
        </div>
      </Sheet>
    </AppShell>
  );
}
