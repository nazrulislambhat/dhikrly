'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Clock, Wand2 } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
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
  { key: 'asr', name: '‘Asr', arabicName: 'العَصْر', rakats: 4 },
  { key: 'maghrib', name: 'Maghrib', arabicName: 'المَغْرِب', rakats: 3 },
  { key: 'isha', name: '‘Ishā', arabicName: 'العِشَاء', rakats: 4 },
  { key: 'witr', name: 'Witr Wājib', arabicName: 'الوِتْر', rakats: 3 },
];

export default function QadaPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [state, setState] = useState<QadaState>(() => getQadaState());
  const [showWizard, setShowWizard] = useState(false);
  const [wizardYears, setWizardYears] = useState(1);
  const [wizardMonths, setWizardMonths] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const handleUpdate = () => setState(getQadaState());
    window.addEventListener('dhikrly:qada-updated', handleUpdate);
    return () => window.removeEventListener('dhikrly:qada-updated', handleUpdate);
  }, []);

  const totalRemaining = useMemo(() => {
    return state.fajr + state.dhuhr + state.asr + state.maghrib + state.isha + state.witr;
  }, [state]);

  const totalCompleted = state.totalMadeUp;
  const initialBase = Math.max(state.totalInitial, totalRemaining + totalCompleted);
  const progressPct = initialBase > 0 ? Math.min(100, Math.round((totalCompleted / initialBase) * 100)) : 0;

  const projectedDays = useMemo(() => {
    if (!state.dailyTarget || state.dailyTarget <= 0 || totalRemaining <= 0) return 0;
    return Math.ceil(totalRemaining / state.dailyTarget);
  }, [totalRemaining, state.dailyTarget]);

  const projectedDateStr = useMemo(() => {
    if (projectedDays <= 0) return 'Completed!';
    const d = new Date();
    d.setDate(d.getDate() + projectedDays);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }, [projectedDays]);

  const updateCount = (key: QadaPrayerName, delta: number) => {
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

  const applyWizardEstimate = () => {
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

  return (
    <AppShell active="qada" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Qadā’
            </h1>
            <p className="mt-1 text-sm text-ink-2 max-w-xl">
              Missed prayers you’re making up — keep a faithful count and steady daily pace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setShowWizard(true)}
              className="z-pill z-pill-ghost h-10 text-xs"
            >
              <Wand2 className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
              <span>Estimate from years missed</span>
            </button>
            <Link href="/salah" className="z-pill z-pill-primary h-10 text-xs">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Today’s Ṣalāh</span>
            </Link>
          </div>
        </header>

        {/* Wizard Modal */}
        {showWizard && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50"
            onClick={(e) => e.target === e.currentTarget && setShowWizard(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Estimate missed prayers"
              className="w-full max-w-md rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <KhatamStar state="next" size={20} />
                <h2 className="font-display text-lg font-bold text-ink">
                  Estimate missed prayers
                </h2>
              </div>
              <p className="text-xs text-ink-2 mb-5 leading-relaxed">
                Calculate approximate counts from how long prayers were missed before becoming steadfast.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-ink block mb-1.5">
                    Years missed: <strong className="font-display">{wizardYears} {wizardYears === 1 ? 'year' : 'years'}</strong>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="1"
                    value={wizardYears}
                    onChange={(e) => setWizardYears(Number(e.target.value))}
                    className="w-full accent-cobalt"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-ink block mb-1.5">
                    Additional months: <strong className="font-display">{wizardMonths} {wizardMonths === 1 ? 'month' : 'months'}</strong>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="11"
                    step="1"
                    value={wizardMonths}
                    onChange={(e) => setWizardMonths(Number(e.target.value))}
                    className="w-full accent-cobalt"
                  />
                </div>

                <div className="p-3.5 rounded-[14px] bg-page border border-hairline text-xs text-ink">
                  Total days: <strong className="font-display">{wizardYears * 365 + wizardMonths * 30} days</strong>
                  <br />
                  Initializes <strong className="font-display">{wizardYears * 365 + wizardMonths * 30}</strong> across each of the 6 prayers.
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowWizard(false)}
                    className="z-pill z-pill-ghost flex-1 h-10 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyWizardEstimate}
                    className="z-pill z-pill-primary flex-1 h-10 text-xs"
                  >
                    Apply estimate
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Per-prayer Tiles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4">
          {PRAYER_LIST.map((p) => {
            const count = state[p.key];
            return (
              <div key={p.key} className="z-tile p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <KhatamStar state={count === 0 ? 'prayed' : 'missed'} size={24} />
                    <span className="arabic-ui text-base text-ink-3" dir="rtl" lang="ar">
                      {p.arabicName}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold text-ink">{p.name}</h2>

                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-bold tabular-nums text-ink">
                      {count.toLocaleString()}
                    </span>
                    <span className="text-xs text-ink-3">left</span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-mint-ink">
                    {p.rakats} rak‘āt per prayer
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={() => updateCount(p.key, 1)}
                    title="Add 1 missed"
                    className="z-pill z-pill-ghost h-9 px-3 text-xs tabular-nums"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() => updateCount(p.key, -1)}
                    className="z-pill z-pill-primary flex-1 h-9 text-xs disabled:opacity-35"
                  >
                    Made up
                  </button>
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() => updateCount(p.key, -5)}
                    title="Made up 5"
                    className="z-pill z-pill-ghost h-9 px-2.5 text-[11px] tabular-nums disabled:opacity-35"
                  >
                    −5
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCount(p.key, 5)}
                    title="Add 5 missed"
                    className="z-pill z-pill-ghost h-9 px-2.5 text-[11px] tabular-nums"
                  >
                    +5
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Still Owed & Daily Goal Row */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-3 sm:gap-4 mb-4">
          {/* Still owed */}
          <div className="rounded-[22px] bg-cobalt-deep text-white p-6 flex flex-col justify-between">
            <div>
              <span className="text-xs text-white/75">Still owed</span>
              <p className="mt-1 font-display text-4xl font-bold tabular-nums tracking-tight">
                {totalRemaining.toLocaleString()} prayers
              </p>
              <p suppressHydrationWarning className="mt-1.5 text-sm text-white/80">
                {totalCompleted.toLocaleString()} made up ({progressPct}%) · At {state.dailyTarget} a day, done by {projectedDateStr}.
              </p>
            </div>

            <div className="mt-5">
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-saffron transition-[width] duration-500"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Daily goal */}
          <div className="z-tile p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Daily goal</h2>
              <div className="mt-3 inline-flex rounded-[14px] bg-page p-1 border border-hairline">
                {[1, 5, 10].map((rate) => {
                  const active = state.dailyTarget === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        const updated = { ...state, dailyTarget: rate };
                        setState(updated);
                        saveQadaState(updated);
                      }}
                      className={`rounded-[10px] px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active ? 'bg-tile text-cobalt font-semibold border border-hairline' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {rate === 1 ? '1 a day' : `${rate} a day`}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-ink-2 leading-relaxed">
                {state.dailyTarget === 5
                  ? 'Pray 1 Qadā immediately before or after each of the 5 daily Farḍ prayers.'
                  : `At ${state.dailyTarget} prayers a day, you will finish in about ${projectedDays} days.`}
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowWizard(true)}
                className="text-xs font-medium text-cobalt hover:underline cursor-pointer"
              >
                Estimate from years missed
              </button>
            </div>
          </div>
        </section>

        {/* Scholarly note */}
        <section className="rounded-[22px] bg-saffron-soft border border-saffron/30 p-5 text-xs text-ink leading-relaxed">
          <div className="flex items-start gap-2.5">
            <KhatamStar state="next" size={18} className="mt-0.5 shrink-0" />
            <div>
              <strong className="font-display text-sm font-semibold block mb-1">
                Scholarly guidance on Qadā’
              </strong>
              “Whoever forgets a prayer or sleeps through it, the expiation for it is that he prays it
              when he remembers it.” (Ṣaḥīḥ Muslim 684). You can pray Qadā’ at any time except during
              the three forbidden windows (sunrise, zenith, and sunset).
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
