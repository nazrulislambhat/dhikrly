'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Check,
  Clock,
  MoonStar,
  Moon,
  Sunrise,
  Sunset,
  Wand2,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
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
  icon: typeof Sunrise;
  color: string;
}

const PRAYER_LIST: PrayerMeta[] = [
  { key: 'fajr', name: 'Fajr', arabicName: 'الفَجْر', rakats: 2, icon: Sunrise, color: 'text-jasper' },
  { key: 'dhuhr', name: 'Dhuhr', arabicName: 'الظُّهْر', rakats: 4, icon: Clock, color: 'text-lapis' },
  { key: 'asr', name: '‘Asr', arabicName: 'العَصْر', rakats: 4, icon: Sunset, color: 'text-malachite' },
  { key: 'maghrib', name: 'Maghrib', arabicName: 'المَغْرِب', rakats: 3, icon: Sunset, color: 'text-carnelian' },
  { key: 'isha', name: '‘Ishā', arabicName: 'العِشَاء', rakats: 4, icon: MoonStar, color: 'text-lapis' },
  { key: 'witr', name: 'Witr Wājib', arabicName: 'الوِتْر', rakats: 3, icon: Moon, color: 'text-ink-2' },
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
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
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

  // Forecast completion date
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

  const cardClass = 'pk-frame p-6';

  return (
    <AppShell active="qada" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>Systematic Prayer Repayment</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl text-ink">
              Missed Prayer (Qadā) Tracker
            </h1>
            <p className="mt-1 text-sm text-ink-2 max-w-xl">
              Keep a faithful account of missed obligatory prayers, establish a daily repayment
              plan, and fulfill your obligations before Allah with peace of mind.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setShowWizard(true)}
              className="pk-btn pk-btn--outline"
            >
              <Wand2 className="h-4 w-4 text-lapis" />
              <span>Estimate Wizard</span>
            </button>
            <Link
              href="/salah"
              className="pk-btn pk-btn--primary no-underline"
            >
              <Clock className="h-4 w-4" />
              <span>Today’s Ṣalāh</span>
            </Link>
          </div>
        </header>

        {/* Wizard Modal */}
        {showWizard && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60"
            onClick={(e) => e.target === e.currentTarget && setShowWizard(false)}
          >
            <div className="pk-frame pk-frame--raised shadow-overlay w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-lapis" />
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Estimate Missed Prayers
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWizard(false)}
                  className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
                  aria-label="Close"
                >
                  <CloseOutlineIcon className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-ink-2 mb-4">
                Calculate approximate counts based on how much time you missed prayers before
                becoming steadfast in your worship.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1.5">
                    Number of Years: {wizardYears} {wizardYears === 1 ? 'Year' : 'Years'}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="1"
                    value={wizardYears}
                    onChange={(e) => setWizardYears(Number(e.target.value))}
                    className="w-full accent-lapis cursor-pointer"
                  />
                </div>

                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1.5">
                    Additional Months: {wizardMonths} {wizardMonths === 1 ? 'Month' : 'Months'}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="11"
                    step="1"
                    value={wizardMonths}
                    onChange={(e) => setWizardMonths(Number(e.target.value))}
                    className="w-full accent-lapis cursor-pointer"
                  />
                </div>

                <div className="p-3.5 bg-bg-sunken border border-line text-xs text-ink">
                  Total Days: <strong>{wizardYears * 365 + wizardMonths * 30} days</strong>
                  <br />
                  Will initialize <strong>{wizardYears * 365 + wizardMonths * 30}</strong> of each of the 6 prayers.
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowWizard(false)}
                    className="pk-btn pk-btn--outline flex-1 justify-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyWizardEstimate}
                    className="pk-btn pk-btn--primary flex-1 justify-center"
                  >
                    Apply Estimate
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hero Progress Banner */}
        <section className={`${cardClass} mb-6`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Repayment Journey
              </span>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-display text-4xl sm:text-5xl font-semibold text-ink">
                  {totalRemaining.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-ink-2">
                  Prayers Remaining
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-2">
                {totalCompleted.toLocaleString()} prayers completed ({progressPct}% progress towards zero).
              </p>
            </div>

            {/* Repayment Rate & Target Date Card */}
            <div className="border border-line bg-bg-sunken p-4 text-xs space-y-2.5 min-w-[260px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-2">Daily Target:</span>
                <div className="flex items-center gap-1">
                  {[1, 5, 10].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        const updated = { ...state, dailyTarget: rate };
                        setState(updated);
                        saveQadaState(updated);
                      }}
                      className={`min-h-8 px-2.5 py-1 border font-mono text-[10px] font-medium cursor-pointer transition-colors ${
                        state.dailyTarget === rate
                          ? 'border-lapis bg-lapis text-bg-raised'
                          : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                      }`}
                    >
                      {rate}/d
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="text-ink-2">Target Completion:</span>
                <strong suppressHydrationWarning className="text-malachite font-medium">
                  {projectedDateStr}
                </strong>
              </div>
              <p className="text-[11px] text-ink-3 leading-snug">
                {state.dailyTarget === 5
                  ? 'Tip: Pray 1 Qadā immediately before or after each of the 5 daily Farḍ prayers.'
                  : `At ${state.dailyTarget} prayers per day, you will finish in ~${projectedDays} days.`}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <div className="h-2 w-full bg-bg-sunken border border-line overflow-hidden">
              <div
                className="h-full bg-malachite transition-all duration-700"
                style={{ width: `${Math.max(1, progressPct)}%` }}
              />
            </div>
          </div>
        </section>

        {/* 6 Prayers Cards Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRAYER_LIST.map((p) => {
            const count = state[p.key];
            const Icon = p.icon;

            return (
              <div
                key={p.key}
                className={`${cardClass} flex flex-col justify-between hover:border-line-strong transition-colors`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`grid h-9 w-9 place-items-center border border-line bg-bg-sunken ${p.color}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="font-display text-base font-semibold text-ink">{p.name}</h2>
                        <span className="text-xs text-ink-2">
                          <span className="font-arabic" dir="rtl" lang="ar">{p.arabicName}</span> · {p.rakats} Rak‘āt
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-display text-2xl font-semibold text-ink">
                        {count.toLocaleString()}
                      </span>
                      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-3">
                        Owed
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() => updateCount(p.key, -1)}
                    className="pk-btn pk-btn--primary flex-1 justify-center disabled:opacity-30"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Prayed 1</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={count === 0}
                      onClick={() => updateCount(p.key, -5)}
                      title="Made up 5"
                      className="min-h-11 min-w-10 border border-line bg-bg-raised px-2 py-2 font-mono text-[10px] font-medium text-ink hover:border-line-strong disabled:opacity-30 cursor-pointer"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCount(p.key, 1)}
                      title="Add 1 missed"
                      className="min-h-11 min-w-10 border border-line bg-bg-raised px-2 py-2 font-mono text-[10px] font-medium text-ink hover:border-line-strong cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCount(p.key, 5)}
                      title="Add 5 missed"
                      className="min-h-11 min-w-10 border border-line bg-bg-raised px-2 py-2 font-mono text-[10px] font-medium text-ink hover:border-line-strong cursor-pointer"
                    >
                      +5
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Scholarly Guidance Box */}
        <div className="mt-6 pk-frame bg-bg-sunken p-5 text-xs text-ink-2 leading-relaxed">
          <strong className="font-display text-sm text-ink block mb-1">
            Scholarly Guidance on Making Up Missed Prayers (Qadā)
          </strong>
          “Whoever forgets a prayer or sleeps through it, the expiation for it is that he prays it
          when he remembers it.” (Sahih Muslim 684). Classical consensus holds that missed prayers
          remain a debt to Allah until repaid. You can pray Qadā at any time except during sunrise,
          zenith, and sunset.
        </div>
      </div>
    </AppShell>
  );
}
