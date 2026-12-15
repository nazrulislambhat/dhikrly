'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { playCheck } from '@/lib/sounds';
import type { DayLog, PrayerName, PrayerTimesResult, SalahLocation } from '@/types/salah';
import { PRAYERS, PRAYER_LABELS } from '@/types/salah';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { checkMakroohStatus } from '@/lib/makroohTimes';
import { getDayLog, getSalahSettings, isPrayed, saveDayLog } from '@/lib/salahStorage';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { PrayerFlower, type PrayerFlowerItem } from '@/components/parchinkari/PrayerFlower';

interface DhikrOption {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
}

const FREQUENT_ADHKAR: DhikrOption[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥān Allāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'All praise is for Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar',
    meaning: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    id: 'lailahaillallah',
    arabic: 'لَا إِلٰهَ إِلَّا اللهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no deity worthy of worship except Allah',
    defaultTarget: 100,
  },
  {
    id: 'astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    meaning: 'I seek the forgiveness of Allah',
    defaultTarget: 100,
  },
  {
    id: 'subhanallah-wa-bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥān Allāhi wa biḥamdih',
    meaning: 'Glory and praise be to Allah',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Allāhumma ṣalli ‘alā Muḥammad',
    meaning: 'O Allah, send blessings upon Prophet Muhammad',
    defaultTarget: 100,
  },
  {
    id: 'lahawla',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Lā ḥawla wa lā quwwata illā billāh',
    meaning: 'There is no power nor strength except with Allah',
    defaultTarget: 33,
  },
  {
    id: 'hasbunallah',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: 'Ḥasbunallāhu wa ni‘mal-Wakīl',
    meaning: 'Allah is sufficient for us, and He is the best Disposer of affairs',
    defaultTarget: 33,
  },
  {
    id: 'yahayyu',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
    transliteration: 'Yā Ḥayyu Yā Qayyūm bi-raḥmatika astaghīth',
    meaning: 'O Ever-Living, O Sustainer, in Your mercy I seek relief',
    defaultTarget: 33,
  },
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function Hero() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  const [dayLog, setDayLog] = useState<DayLog | null>(null);

  const [selectedDhikrId, setSelectedDhikrId] = useState<string>('subhanallah');
  const [count, setCount] = useState<number>(0);
  const [maxCount, setMaxCount] = useState<number>(33);
  const [isEditingMax, setIsEditingMax] = useState<boolean>(false);
  const [customMaxInput, setCustomMaxInput] = useState<string>('33');

  useEffect(() => {
    const loc = getEffectiveLocation();
    const settings = getSalahSettings();
    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);

    queueMicrotask(() => {
      setLocation(loc);
      setDayLog(getDayLog(todayKey));
    });

    calculatePrayerTimes(loc, today, settings.calcMethod, settings.asrMethod)
      .then((res) => setTimes(res))
      .catch(() => {});

    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(ticker);
  }, []);

  const { next, nextTime } = times
    ? getCurrentAndNextPrayer(times, now)
    : {
        next: 'fajr' as PrayerName,
        nextTime: new Date(now.getTime() + 1800000),
      };

  const makrooh = times
    ? checkMakroohStatus(times, now, getSalahSettings().asrMethod)
    : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  const diffSec = Math.max(0, Math.floor((nextTime.getTime() - now.getTime()) / 1000));
  const cdH = Math.floor(diffSec / 3600);
  const cdM = Math.floor((diffSec % 3600) / 60);
  const cdS = diffSec % 60;
  const countdownFormatted =
    cdH > 0
      ? `${cdH}h ${cdM.toString().padStart(2, '0')}m`
      : cdM > 0
        ? `in ${cdM} min`
        : `${cdS}s`;

  const flowerPrayers: PrayerFlowerItem[] = PRAYERS.map((p) => {
    const status = dayLog?.prayers?.[p] ?? null;
    const prayed = isPrayed(status);
    const state: PrayerFlowerItem['state'] = prayed
      ? 'prayed'
      : next === p
        ? 'next'
        : 'later';
    const pTime = times ? times[p] : null;
    const timeLabel = pTime && location ? formatTime(pTime, location.timezone) : '—';
    return {
      name: p,
      label: PRAYER_LABELS[p].en,
      timeLabel,
      state,
      status,
    };
  });

  const handleTogglePrayer = (prayer: PrayerName) => {
    try {
      playCheck();
    } catch {}
    const todayKey = getTodayIso();
    const currentLog = dayLog ?? getDayLog(todayKey);
    const currentStatus = currentLog.prayers[prayer];
    const nextStatus = isPrayed(currentStatus) ? null : 'prayed';
    const updated: DayLog = {
      ...currentLog,
      prayers: {
        ...currentLog.prayers,
        [prayer]: nextStatus,
      },
    };
    saveDayLog(updated);
    setDayLog(updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
    }
  };

  const activeDhikr =
    FREQUENT_ADHKAR.find((d) => d.id === selectedDhikrId) || FREQUENT_ADHKAR[0];

  const handleSelectDhikr = (dhikrId: string) => {
    setSelectedDhikrId(dhikrId);
    const item = FREQUENT_ADHKAR.find((d) => d.id === dhikrId);
    const newTarget = item?.defaultTarget || 33;
    setMaxCount(newTarget);
    setCustomMaxInput(String(newTarget));
    setCount(0);
    setIsEditingMax(false);
  };

  const handleIncrement = () => {
    try {
      playCheck();
    } catch {}
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }

    setCount((prev) => {
      if (maxCount > 0 && prev >= maxCount) {
        return 1;
      }
      return prev + 1;
    });
  };

  const handleSaveCustomMax = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(customMaxInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setMaxCount(parsed);
    }
    setIsEditingMax(false);
  };

  const isCompleted = maxCount > 0 && count >= maxCount;
  const nextPrayerTimeLabel =
    times && location ? formatTime(nextTime, location.timezone) : '—';

  return (
    <section className="pt-[var(--space-8)] pb-[var(--space-10)] md:pt-[var(--space-12)] md:pb-[var(--space-12)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Column: Parchinkari Cover Typography & Actions */}
        <div className="lg:col-span-7 space-y-[var(--space-6)]">
          <div className="inline-flex items-center gap-2 border border-rule bg-bg-panel px-3 py-1.5 text-[13px] font-medium text-ink-muted">
            <InlayFlower tone="lapis" size={14} />
            <span>Remembrance, inlaid into the day</span>
          </div>

          <h1 className="pk-display text-[44px] sm:text-[64px] lg:text-[86px] leading-[0.98] font-semibold tracking-[-0.01em] text-ink m-0">
            Remembrance, <br className="hidden sm:inline" />
            inlaid into the day.
          </h1>

          <p className="text-[19px] leading-[1.6] text-ink-muted max-w-xl m-0">
            The quiet room for your heart — astronomical prayer timings, morning and evening adhkār, tasbīḥ, and the Qur’an. Offline-first and free of noise.
          </p>

          {/* CTA Pair (Solid primary cover CTA + Outline + Quiet) */}
          <div className="pt-2 flex flex-wrap items-center gap-[var(--space-3)]">
            <Link href="/salah" className="pk-btn pk-btn--solid">
              Begin today
            </Link>
            <a href="#sanctuary-preview" className="pk-btn pk-btn--outline">
              See how it works
            </a>
            <Link href="/download" className="pk-btn pk-btn--quiet px-2">
              macOS &amp; PWA
            </Link>
          </div>

          {/* 3-Column Ruled Stat Row */}
          <div className="pt-[var(--space-6)] border-t border-rule grid grid-cols-3 max-w-lg">
            <div className="pr-[var(--space-4)]">
              <div className="pk-stat__value text-ink">0</div>
              <div className="pk-stat__label">Ads or trackers</div>
            </div>
            <div className="px-[var(--space-4)] border-l border-rule">
              <div className="pk-stat__value text-lapis">100%</div>
              <div className="pk-stat__label">Offline-first</div>
            </div>
            <div className="pl-[var(--space-4)] border-l border-rule">
              <div className="pk-stat__value text-ink">38+</div>
              <div className="pk-stat__label">Verified adhkār</div>
            </div>
          </div>
        </div>

        {/* Right Column: Flush Cover Inlay Slabs + Interactive PrayerFlower & Tasbīḥ Panel */}
        <div className="lg:col-span-5">
          <div className="border-[1.5px] border-frame bg-bg-raised">
            {/* Flush cut-stone inlay header bar inspired by Parchinkari Cover mockup */}
            <div className="grid grid-cols-12 h-3 border-b border-frame" aria-hidden="true">
              <div className="col-span-3 bg-lapis-tint" />
              <div className="col-span-2 bg-malachite" />
              <div className="col-span-3 bg-lapis" />
              <div className="col-span-2 bg-carnelian" />
              <div className="col-span-2 bg-inverse-bg" />
            </div>

            <div className="p-[var(--space-6)] space-y-[var(--space-5)]">
              {/* Live Prayer Flower Status Header */}
              <div className="flex items-start justify-between gap-3 border-b border-vein pb-3">
                <div>
                  <h2 className="pk-display text-[24px] leading-[1.2] font-bold text-ink m-0">
                    Today’s five prayers
                  </h2>
                  <p suppressHydrationWarning className="text-[14px] text-ink-subtle mt-1 m-0">
                    {location?.city ? `${location.city} · ` : ''}
                    Next: {PRAYER_LABELS[next].en} — {countdownFormatted}, {nextPrayerTimeLabel}
                  </p>
                </div>
                <span suppressHydrationWarning className="pk-badge pk-badge--next shrink-0">
                  {PRAYER_LABELS[next].en}
                </span>
              </div>

              {/* Signature Interactive Prayer Flower */}
              <div className="py-1 flex flex-col items-center">
                <PrayerFlower
                  variant="landing"
                  prayers={flowerPrayers}
                  onTogglePrayer={handleTogglePrayer}
                />
                <p className="text-[13px] text-ink-subtle text-center mt-2 m-0">
                  Tap any petal to mark a kept prayer in carnelian.
                </p>
              </div>

              {/* Prohibited Makrūh Alert (Carnelian 600 weight, words explain clearly) */}
              {makrooh.isMakrooh && (
                <div
                  role="status"
                  className="border border-carnelian bg-bg-panel px-3 py-2 text-[13px] font-semibold text-carnelian"
                >
                  Makrūh window active · wait {makrooh.minutesRemaining} min before Nafl prayer.
                </div>
              )}

              {/* Compact Interactive Tasbīḥ Bar */}
              <div className="border-t border-vein pt-[var(--space-5)] space-y-3">
                <div className="pk-field">
                  <label htmlFor="tasbih-dhikr-select" className="text-[13px] font-medium text-ink-subtle">
                    Quick tasbīḥ
                  </label>
                  <select
                    id="tasbih-dhikr-select"
                    value={selectedDhikrId}
                    onChange={(e) => handleSelectDhikr(e.target.value)}
                    className="pk-field__input w-full text-[14px] cursor-pointer"
                  >
                    {FREQUENT_ADHKAR.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.transliteration} — {d.defaultTarget}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border border-rule bg-bg-panel p-4 text-center space-y-2">
                  <p className="pk-ar text-[26px] leading-[1.9] text-ink m-0" dir="rtl" lang="ar" translate="no">
                    {activeDhikr.arabic}
                  </p>
                  <p className="font-display italic font-medium text-[18px] leading-[1.4] text-ink-muted m-0">
                    “{activeDhikr.meaning}”
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[14px] text-ink-muted tabular-nums">
                      <strong className="font-display text-[22px] text-ink">{count}</strong> of {maxCount}
                    </span>

                    {isEditingMax ? (
                      <form onSubmit={handleSaveCustomMax} className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          max="99999"
                          aria-label="Custom tasbīḥ goal"
                          value={customMaxInput}
                          onChange={(e) => setCustomMaxInput(e.target.value)}
                          className="w-20 border-[1.5px] border-lapis bg-bg-raised px-2 py-1 text-[13px] text-ink min-h-[36px]"
                          autoFocus
                        />
                        <button type="submit" className="pk-btn pk-btn--primary !min-h-[36px] !py-1 !px-3 text-[13px]">
                          Set
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditingMax(true)}
                        className="pk-btn pk-btn--quiet !min-h-[44px] text-[13px]"
                      >
                        Change goal
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleIncrement}
                      className="pk-btn pk-btn--primary !py-2.5 !px-5 text-[14px]"
                    >
                      {isCompleted ? `${count} counted, restart` : `Count (${count})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCount(0)}
                      disabled={count === 0}
                      className="pk-btn pk-btn--outline !py-2.5 !px-3.5 text-[14px]"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
