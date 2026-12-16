'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import Hero from '@/components/Hero';
import type { PrayerName, PrayerTimesResult, SalahLocation } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { calculatePrayerTimes, formatTime, formatTimeString, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { checkMakroohStatus } from '@/lib/makroohTimes';
import { getSalahSettings } from '@/lib/salahStorage';
import { getHijriDate } from '@/lib/dates';
import {
  getEffectiveLocation,
  getDailyQuranVerse,
  getDailyAdhkarDua,
  getClosestMasjid,
} from '@/lib/dailySanctuary';
import { playCheck } from '@/lib/sounds';
import { MoonOutlineIcon, SunOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import BrandMark from '@/components/BrandMark';

type ShowcaseTab = 'salah' | 'adhkar' | 'quran' | 'masjid';

const ENGINEERED_ATTRIBUTES = [
  {
    title: 'Astronomical Sunnah accuracy',
    desc: 'Calculated times for all five prayers and Makrūh prohibition windows, with automatic adjustment for Ḥanafī fiqh.',
    href: '/salah',
    linkLabel: 'Open Ṣalāh schedule',
    tone: 'lapis' as const,
  },
  {
    title: 'Local-first, zero cloud dependency',
    desc: 'Works 100% offline with zero telemetry, zero cookies, and zero advertisements. Your worship records remain on your device.',
    href: '/adhkar',
    linkLabel: 'Browse adhkār',
    tone: 'carnelian' as const,
  },
  {
    title: 'Local mosque timings sync',
    desc: 'Save up to five local masjids with verified Azān and Iqāmah schedules and quiet offline-resilient backup.',
    href: '/masjids',
    linkLabel: 'Configure local masjids',
    tone: 'lapis' as const,
  },
  {
    title: 'Quiet presence without noise',
    desc: 'No vanity metrics or notification clutter. Built to support calm consistency and presence of heart.',
    href: '/tasbeeh',
    linkLabel: 'Open tasbīḥ',
    tone: 'carnelian' as const,
  },
];

export default function LandingPage() {
  const [dark, setDark] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('salah');

  const [now, setNow] = useState<Date>(() => new Date());
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);

  const [dhikrOffset, setDhikrOffset] = useState(0);
  const [dhikrCount, setDhikrCount] = useState(0);
  const [dhikrTarget, setDhikrTarget] = useState(33);
  const [isEditingDhikrTarget, setIsEditingDhikrTarget] = useState(false);
  const [customDhikrTargetInput, setCustomDhikrTargetInput] = useState('33');
  const [quranOffset, setQuranOffset] = useState(0);

  useEffect(() => {
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    const loc = getEffectiveLocation();
    const settings = getSalahSettings();
    const today = new Date();
    const initialDhikr = getDailyAdhkarDua(today, 0);

    document.documentElement.classList.toggle('dark', saved.dark);
    document.documentElement.dataset.theme = saved.dark ? 'onyx' : 'marble';

    queueMicrotask(() => {
      setDark(saved.dark);
      setLocation(loc);
      setDhikrTarget(initialDhikr.defaultCount || 33);
      setCustomDhikrTargetInput(String(initialDhikr.defaultCount || 33));
    });

    calculatePrayerTimes(loc, today, settings.calcMethod, settings.asrMethod)
      .then((res) => setTimes(res))
      .catch(() => {});

    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(ticker);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.dataset.theme = next ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    save(SETTINGS_KEY, { ...existing, dark: next });
  };

  const { current, next, minutesUntilNext } = times
    ? getCurrentAndNextPrayer(times, now)
    : { current: null, next: 'fajr' as PrayerName, minutesUntilNext: 0 };

  const makrooh = times
    ? checkMakroohStatus(times, now, getSalahSettings().asrMethod)
    : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  const dailyVerse = getDailyQuranVerse(now, quranOffset);
  const dailyDhikr = getDailyAdhkarDua(now, dhikrOffset);
  const closestMasjid = getClosestMasjid(location || getEffectiveLocation(), times);

  const handleNextDhikr = () => {
    const nextOffset = dhikrOffset + 1;
    setDhikrOffset(nextOffset);
    const nextDhikr = getDailyAdhkarDua(now, nextOffset);
    setDhikrCount(0);
    setDhikrTarget(nextDhikr.defaultCount || 33);
    setCustomDhikrTargetInput(String(nextDhikr.defaultCount || 33));
    setIsEditingDhikrTarget(false);
  };

  const handleDhikrTap = () => {
    try {
      playCheck();
    } catch {}
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }
    setDhikrCount((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-bg-page text-ink pb-[calc(var(--tabbar-height)+24px)] md:pb-10">
      {/* Outer Inlay Double Frame wrapping the entire Parchinkari landing sheet */}
      <div className="mx-auto my-0 sm:my-[var(--space-6)] w-[min(calc(100%-0.5rem),var(--content-max))] pk-frame !p-[var(--space-5)] md:!p-[var(--space-10)]">
        {/* ── Parchinkari Top Navigation Bar ── */}
        <header className="border-b border-vein pb-[var(--space-4)]">
          <div className="flex h-[var(--nav-height)] items-center justify-between gap-4">
            <div className="flex items-center gap-[var(--space-6)]">
              <Link href="/" className="pk-wordmark inline-flex items-center gap-2 no-underline shrink-0">
                <BrandMark size={26} />
                <span>Dhikrly</span>
              </Link>

              <nav className="hidden md:flex items-center gap-[var(--space-6)]" aria-label="Landing navigation">
                <Link href="/salah" className="pk-tab">
                  Today
                </Link>
                <Link href="/salah" className="pk-tab">
                  Prayer times
                </Link>
                <Link href="/adhkar" className="pk-tab">
                  Adhkār
                </Link>
                <Link href="/quran" className="pk-tab">
                  Qur’an
                </Link>
                <Link href="/tasbeeh" className="pk-tab">
                  Tasbīḥ
                </Link>
                <Link href="/download" className="pk-tab">
                  Apps
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-[var(--space-3)] shrink-0">
              <button
                type="button"
                onClick={toggleDark}
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis transition-colors cursor-pointer"
                aria-label={dark ? 'Switch to Marble theme' : 'Switch to Onyx night theme'}
                title={dark ? 'Marble theme' : 'Onyx night'}
              >
                {dark ? <SunOutlineIcon /> : <MoonOutlineIcon />}
              </button>

              <Link
                href="/salah"
                className="pk-btn pk-btn--primary !py-2.5 !px-5 text-[15px] whitespace-nowrap"
              >
                Open the app
              </Link>
            </div>
          </div>
        </header>

        {/* ── Cover Hero ── */}
        <Hero />

        {/* ── Vine Divider #1 ── */}
        <div className="my-[var(--space-12)] flex justify-center">
          <VineDivider variant="wide" />
        </div>

        {/* ── Live Sanctuary & Interactive Preview ── */}
        <section id="sanctuary-preview" className="space-y-[var(--space-8)]">
          {/* Quiet Live Greeting Bar */}
          <div className="pk-panel flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap text-[13px] text-ink-subtle">
                <span className="font-semibold text-lapis">Live sanctuary</span>
                <span>·</span>
                <span suppressHydrationWarning className="pk-ar text-[16px] leading-none text-ink">
                  {getHijriDate()}
                </span>
                {location && (
                  <>
                    <span>·</span>
                    <span suppressHydrationWarning>
                      {location.city}, {location.country}
                    </span>
                  </>
                )}
              </div>
              <h2 className="pk-heading">As-salāmu ʿalaykum</h2>
              <p suppressHydrationWarning className="pk-sub">
                {current
                  ? `Currently in ${PRAYER_LABELS[current].en} window · Next is ${PRAYER_LABELS[next].en} in ${minutesUntilNext} min`
                  : `Next prayer: ${PRAYER_LABELS[next].en} in ${minutesUntilNext} min`}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/tasbeeh"
                className="pk-btn pk-btn--outline !min-h-[44px] !py-2 !px-3.5 text-[14px]"
              >
                <InlayFlower tone="carnelian" size={14} />
                <span>10k Istighfār</span>
              </Link>
              <Link
                href="/qibla"
                className="pk-btn pk-btn--outline !min-h-[44px] !py-2 !px-3.5 text-[14px]"
              >
                <InlayFlower tone="lapis" size={14} />
                <span>Qibla</span>
              </Link>
              <Link
                href="/sunnah"
                className="pk-btn pk-btn--outline !min-h-[44px] !py-2 !px-3.5 text-[14px]"
              >
                <InlayFlower tone="carnelian" size={14} />
                <span>Daily Sunnah</span>
              </Link>
              <Link
                href="/quran"
                className="pk-btn pk-btn--outline !min-h-[44px] !py-2 !px-3.5 text-[14px]"
              >
                <InlayFlower tone="lapis" size={14} />
                <span>Qur’an</span>
              </Link>
            </div>
          </div>

          {/* Showcase Header & Underline Tab Bar */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-vein pb-3">
            <div>
              <p className="text-[13px] font-medium text-ink-subtle m-0">
                Interactive preview
              </p>
              <h2 className="pk-heading mt-1">Four quiet companions in one frame</h2>
            </div>

            <div className="flex items-center gap-5 overflow-x-auto" role="tablist" aria-label="Sanctuary feature previews">
              {(
                [
                  { id: 'salah', label: 'Live Ṣalāh' },
                  { id: 'adhkar', label: 'Daily Adhkār' },
                  { id: 'quran', label: 'Daily Qur’an' },
                  { id: 'masjid', label: 'Closest Masjid' },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`pk-tab min-h-[44px] bg-transparent border-x-0 border-t-0 cursor-pointer whitespace-nowrap ${
                      isSelected ? '!border-b-[var(--border-frame)] !border-carnelian font-semibold' : ''
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Body */}
          <div className="border-[1.5px] border-frame bg-bg-raised">
            <div className="flex items-center justify-between border-b border-vein bg-bg-panel px-[var(--space-5)] py-3 text-[13px] text-ink-subtle">
              <span>Dhikrly — Interactive preview</span>
              <Link
                href={`/${activeTab === 'masjid' ? 'salah' : activeTab}`}
                className="pk-btn pk-btn--quiet !min-h-0 text-[14px]"
              >
                Open in app
              </Link>
            </div>

            <div className="p-[var(--space-5)] sm:p-[var(--space-8)]">
              {/* Tab 1: Live Ṣalāh */}
              {activeTab === 'salah' && (
                <div className="space-y-4">
                  {makrooh.isMakrooh && makrooh.activeInterval && (
                    <div className="border border-carnelian bg-bg-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="pk-badge pk-badge--carnelian">
                          Prohibited prayer window · {makrooh.activeInterval.name}
                        </span>
                        <p className="text-[14px] text-ink-muted mt-1 m-0">
                          Voluntary prayers wait until this window ends · {makrooh.activeInterval.rule}
                        </p>
                      </div>
                      <span className="text-[14px] font-semibold text-carnelian tabular-nums shrink-0">
                        {makrooh.minutesRemaining} min remaining
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-vein text-[14px]">
                    <span className="font-semibold text-lapis">
                      Today’s prayer schedule{location ? ` · ${location.city}` : ''}
                    </span>
                    <span suppressHydrationWarning className="text-ink-subtle tabular-nums">
                      Next: {PRAYER_LABELS[next].en} in {minutesUntilNext} min
                    </span>
                  </div>

                  <div>
                    {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerName[]).map((p) => {
                      const isCurrentPrayer = current === p;
                      const isNextPrayer = next === p;
                      const prayerDate = times ? times[p] : null;
                      const timeStr =
                        prayerDate && location
                          ? formatTime(prayerDate, location.timezone)
                          : '—';

                      return (
                        <div
                          key={p}
                          className={`pk-row ${isNextPrayer ? 'pk-row--next' : ''}`}
                        >
                          <span
                            className={`pk-dot ${
                              isCurrentPrayer
                                ? 'pk-dot--prayed'
                                : isNextPrayer
                                  ? 'pk-dot--next'
                                  : ''
                            }`}
                          />
                          <span className="pk-row__main pk-display text-[22px] font-bold">
                            {PRAYER_LABELS[p].en}{' '}
                            <span className="pk-ar text-[18px] font-normal text-ink-subtle ms-2" dir="rtl" lang="ar">
                              {PRAYER_LABELS[p].ar}
                            </span>
                          </span>
                          <span suppressHydrationWarning className="pk-row__meta tabular-nums">
                            {isNextPrayer
                              ? `in ${minutesUntilNext} min, ${timeStr}`
                              : isCurrentPrayer
                                ? `Current, ${timeStr}`
                                : timeStr}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 2: Daily Adhkār */}
              {activeTab === 'adhkar' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-vein pb-3">
                    <div className="flex items-center gap-2">
                      <span className="pk-badge pk-badge--next">Daily remembrance</span>
                      <span className="text-[13px] text-ink-subtle hidden sm:inline">
                        {dailyDhikr.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextDhikr}
                      className="pk-btn pk-btn--quiet !min-h-[44px] text-[14px]"
                    >
                      Next duʿā
                    </button>
                  </div>

                  <div className="text-center max-w-2xl mx-auto py-4 space-y-4">
                    <h3 className="text-[15px] font-semibold text-ink m-0">{dailyDhikr.title}</h3>
                    <p className="pk-dhikr__ar text-ink m-0" dir="rtl" lang="ar" translate="no">
                      {dailyDhikr.arabic}
                    </p>
                    <p className="text-[14px] text-ink-subtle m-0">{dailyDhikr.transliteration}</p>
                    <p className="pk-dhikr__en text-ink-muted m-0">“{dailyDhikr.translation}”</p>
                    <p className="text-[13px] text-ink-subtle border-t border-vein pt-3 m-0">
                      <strong className="text-ink">Virtue:</strong> {dailyDhikr.virtue} · {dailyDhikr.source}
                    </p>
                  </div>

                  <div className="border-t border-vein pt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-[15px] text-ink-muted tabular-nums">
                        <strong className="pk-display text-[22px] text-ink">{dhikrCount}</strong> of {dhikrTarget}
                      </span>
                      {isEditingDhikrTarget ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const parsed = parseInt(customDhikrTargetInput, 10);
                            if (!isNaN(parsed) && parsed > 0) setDhikrTarget(parsed);
                            setIsEditingDhikrTarget(false);
                          }}
                          className="inline-flex items-center gap-1.5"
                        >
                          <input
                            type="number"
                            min="1"
                            max="9999"
                            aria-label="Custom daily adhkār target"
                            value={customDhikrTargetInput}
                            onChange={(e) => setCustomDhikrTargetInput(e.target.value)}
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
                          onClick={() => {
                            setCustomDhikrTargetInput(String(dhikrTarget));
                            setIsEditingDhikrTarget(true);
                          }}
                          className="pk-btn pk-btn--quiet !min-h-[44px] text-[13px]"
                        >
                          Change goal
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDhikrTap}
                        className="pk-btn pk-btn--primary !py-2.5 !px-5 text-[14px]"
                      >
                        {dhikrCount >= dhikrTarget ? `${dhikrCount} completed` : 'Read, count +1'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDhikrCount(0)}
                        disabled={dhikrCount === 0}
                        className="pk-btn pk-btn--outline !py-2.5 !px-4 text-[14px]"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Daily Qur’an */}
              {activeTab === 'quran' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-vein pb-3">
                    <div className="flex items-center gap-2">
                      <span className="pk-badge pk-badge--next">Daily verse</span>
                      <span className="text-[13px] text-ink-subtle">Juz {dailyVerse.juz}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuranOffset((prev) => prev + 1)}
                      className="pk-btn pk-btn--quiet !min-h-[44px] text-[14px]"
                    >
                      Next verse
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-b border-vein pb-2 text-[14px]">
                    <span className="font-semibold text-ink">
                      Sūrah {dailyVerse.surahName} ({dailyVerse.reference})
                    </span>
                    <span className="pk-ar text-[20px] leading-none text-ink-muted" dir="rtl" lang="ar">
                      {dailyVerse.surahArabic}
                    </span>
                  </div>

                  <div className="text-center max-w-2xl mx-auto py-3 space-y-3">
                    <p className="pk-dhikr__ar text-ink m-0" dir="rtl" lang="ar" translate="no">
                      {dailyVerse.arabic}
                    </p>
                    <p className="text-[14px] text-ink-subtle m-0">{dailyVerse.transliteration}</p>
                    <p className="pk-dhikr__en text-ink-muted m-0">“{dailyVerse.translation}”</p>
                  </div>

                  <div className="pk-panel !p-4">
                    <p className="text-[14px] text-ink-muted m-0">
                      <strong className="text-ink">Tadabbur:</strong> {dailyVerse.reflection}
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Closest Masjid */}
              {activeTab === 'masjid' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-vein pb-3 text-[14px]">
                    <div className="flex items-center gap-2">
                      <span className="pk-badge pk-badge--malachite">
                        {closestMasjid.isCustom ? 'Saved local mosque' : 'Nearby mosque'}
                      </span>
                      <span className="text-ink-subtle">{closestMasjid.distance}</span>
                    </div>
                    <Link href="/masjids" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                      Manage mosques
                    </Link>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                          {closestMasjid.name}
                        </h3>
                        <p className="text-[14px] text-ink-muted m-0 mt-0.5">
                          {closestMasjid.address}
                        </p>
                      </div>
                      <span className="pk-badge pk-badge--later">{closestMasjid.label}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 border border-rule bg-bg-panel">
                      {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerName[]).map((p, idx) => {
                        const t = closestMasjid.timings[p];
                        const isCurrentPrayer = current === p;
                        return (
                          <div
                            key={p}
                            className={`p-3 text-center ${idx > 0 ? 'sm:border-l border-t sm:border-t-0 border-rule' : ''} ${
                              isCurrentPrayer ? 'bg-lapis-tint' : ''
                            }`}
                          >
                            <div className="text-[12px] font-semibold uppercase tracking-wider text-ink-subtle">
                              {PRAYER_LABELS[p].en}
                            </div>
                            <div className="text-[13px] text-ink-muted mt-1 tabular-nums">
                              {t?.azanTime ? formatTimeString(t.azanTime) : '—'}
                            </div>
                            <div className="text-[14px] font-semibold text-lapis mt-0.5 tabular-nums">
                              {t?.iqamahTime ? formatTimeString(t.iqamahTime) : '—'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── Engineered Attributes (2×2 Inlaid Rule Grid) ── */}
        <section className="mt-[var(--space-12)] pt-[var(--space-10)] border-t border-vein space-y-[var(--space-6)]">
          <div>
            <p className="text-[13px] font-medium text-ink-subtle m-0">
              Quiet architecture
            </p>
            <h2 className="pk-heading mt-1">Substance over decorative noise</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ENGINEERED_ATTRIBUTES.map((attr) => (
              <div key={attr.title} className="border border-rule bg-bg-raised p-[var(--space-6)] flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <InlayFlower tone={attr.tone} size={18} />
                    <h3 className="pk-display text-[24px] leading-[1.2] font-bold text-ink m-0">
                      {attr.title}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-[1.5] text-ink-muted m-0">
                    {attr.desc}
                  </p>
                </div>
                <div>
                  <Link href={attr.href} className="pk-btn pk-btn--quiet !min-h-[44px] text-[14px]">
                    {attr.linkLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Visual App Tour (Pure HD Screenshots, Square-Cut Stone Frames) ── */}
        <section className="mt-[var(--space-12)] pt-[var(--space-10)] border-t border-vein space-y-[var(--space-6)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium text-ink-subtle m-0">
                Interface tour
              </p>
              <h2 className="pk-heading mt-1">Built for daily presence</h2>
              <p className="pk-sub max-w-2xl">
                Every tool works offline in Marble light and Onyx night.
              </p>
            </div>
            <Link href="/download" className="pk-btn pk-btn--outline !py-2.5 !px-5 text-[14px] shrink-0 self-start sm:self-auto">
              Desktop &amp; PWA
            </Link>
          </div>

          <div className="grid grid-cols-12 gap-5">
            {/* Desktop Ṣalāh Hub (8 cols) */}
            <div className="col-span-12 lg:col-span-8 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--next">Ṣalāh workspace</span>
                  <Link href="/salah" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    Launch Ṣalāh
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  Astronomical prayer timings and tracker
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  Next-prayer countdown, Makrūh windows, local mosque Iqāmah sync, and one-tap logging.
                </p>
              </div>
              <div className="border-t border-rule bg-bg-page">
                <Image
                  src="/screenshots/desktop-salah-hub.png"
                  alt="Dhikrly Desktop Daily Ṣalāh Hub"
                  width={2560}
                  height={1280}
                  unoptimized
                  priority
                  className="w-full h-auto block object-cover object-top"
                />
              </div>
            </div>

            {/* Mobile Adhkār Flow (4 cols) */}
            <div className="col-span-12 sm:col-span-6 lg:col-span-4 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--prayed">Adhkār</span>
                  <Link href="/adhkar" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    Recite
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  Morning and evening remembrance
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  Authentic Ḥiṣn al-Muslim readings with focused single-card recitation.
                </p>
              </div>
              <div className="px-[var(--space-6)] pb-[var(--space-6)] flex justify-center">
                <div className="w-full max-w-[240px] border border-rule bg-bg-page">
                  <Image
                    src="/screenshots/mobile-adhkar-flow.jpg"
                    alt="Dhikrly Mobile Adhkār Flow"
                    width={780}
                    height={1180}
                    unoptimized
                    className="w-full h-auto block object-cover object-top"
                  />
                </div>
              </div>
            </div>

            {/* Halal Ingredient & E-Number Scanner (6 cols) */}
            <div className="col-span-12 md:col-span-6 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--malachite">Halal intelligence</span>
                  <Link href="/halal" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    Open scanner
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  Barcode and additive lookup
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  Inspect packaged barcodes and European food additives offline.
                </p>
              </div>
              <div className="border-t border-rule bg-bg-page">
                <Image
                  src="/screenshots/desktop-halal-scanner.jpg"
                  alt="Dhikrly Halal Food Scanner"
                  width={2560}
                  height={1280}
                  unoptimized
                  className="w-full h-auto block object-cover object-top"
                />
              </div>
            </div>

            {/* Marble & Onyx Theme Sovereignty (6 cols) */}
            <div className="col-span-12 md:col-span-6 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--later">Settings</span>
                  <Link href="/settings" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    Customize
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  Marble day, Onyx night, local data sovereignty
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  High-contrast stone surfaces paired with optional end-to-end backup.
                </p>
              </div>
              <div className="border-t border-rule bg-bg-page">
                <Image
                  src="/screenshots/desktop-settings-theme.jpg"
                  alt="Dhikrly Theme and Data Preferences"
                  width={2560}
                  height={1280}
                  unoptimized
                  className="w-full h-auto block object-cover object-top"
                />
              </div>
            </div>

            {/* Mobile Slide-to-Finish (4 cols) */}
            <div className="col-span-12 sm:col-span-6 lg:col-span-4 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--prayed">Deliberate focus</span>
                  <Link href="/salah" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    View schedule
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  Deliberate prayer logging
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  Intentional gesture controls with clear start and end boundaries.
                </p>
              </div>
              <div className="px-[var(--space-6)] pb-[var(--space-6)] flex justify-center">
                <div className="w-full max-w-[240px] border border-rule bg-bg-page">
                  <Image
                    src="/screenshots/mobile-salah-prayers.png"
                    alt="Dhikrly Mobile Prayer Tracking"
                    width={780}
                    height={1180}
                    unoptimized
                    className="w-full h-auto block object-cover object-top"
                  />
                </div>
              </div>
            </div>

            {/* Desktop Sanctuary (8 cols) */}
            <div className="col-span-12 lg:col-span-8 border-[1.5px] border-frame bg-bg-raised flex flex-col justify-between">
              <div className="p-[var(--space-6)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="pk-badge pk-badge--next">Quiet sanctuary</span>
                  <Link href="/tasbeeh" className="pk-btn pk-btn--quiet !min-h-0 text-[14px]">
                    Tasbīḥ counter
                  </Link>
                </div>
                <h3 className="pk-display text-[24px] font-bold text-ink m-0">
                  A calm workspace free of distractions
                </h3>
                <p className="text-[15px] text-ink-muted m-0">
                  Live prayer petals, offline Qur’an reader, verified adhkār, and physical tasbīḥ loop in one frame.
                </p>
              </div>
              <div className="border-t border-rule bg-bg-page">
                <Image
                  src="/screenshots/desktop-hero-sanctuary.png"
                  alt="Dhikrly Desktop Sanctuary Workspace"
                  width={2560}
                  height={1280}
                  unoptimized
                  className="w-full h-auto block object-cover object-top"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ── Vine Divider #2 ── */}
        <div className="my-[var(--space-12)] flex justify-center">
          <VineDivider variant="wide" />
        </div>

        {/* ── Bottom Call to Action ── */}
        <section className="text-center max-w-2xl mx-auto py-[var(--space-6)] space-y-[var(--space-4)]">
          <h2 className="pk-display text-[36px] sm:text-[44px] leading-[1.08] font-semibold text-ink m-0">
            Begin with presence of mind.
          </h2>
          <p className="text-[17px] leading-[1.6] text-ink-muted max-w-md mx-auto m-0">
            Runs directly in your browser or on macOS, with no account required to start.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-[var(--space-3)]">
            <Link href="/adhkar" className="pk-btn pk-btn--solid">
              Open the app
            </Link>
            <Link href="/download" className="pk-btn pk-btn--outline">
              Get PWA &amp; Desktop
            </Link>
          </div>
        </section>

        {/* ── Minimal Ruled Footer ── */}
        <footer className="mt-[var(--space-10)] pt-[var(--space-6)] border-t border-vein flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] text-ink-subtle">
          <div className="flex items-center gap-3">
            <span className="pk-display inline-flex items-center gap-2 text-[22px] font-bold text-ink">
              <BrandMark size={20} />
              <span>Dhikrly</span>
            </span>
            <span className="border border-rule bg-bg-panel px-2 py-0.5 text-[12px] text-ink-muted">
              v2.4.6
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/about" className="hover:text-ink transition-colors">
              About
            </Link>
            <Link href="/privacy-policy" className="hover:text-ink transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-ink transition-colors">
              Contact
            </Link>
            <a
              href="https://github.com/nazrulislambhat/dhikrly"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ink transition-colors"
            >
              GitHub
            </a>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar (matches Parchinkari NavBar phone specification) */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden">
        <nav
          className="pk-tabbar pb-[env(safe-area-inset-bottom)] h-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))]"
          aria-label="Main mobile navigation"
        >
          <Link href="/salah" className="px-3">
            Today
          </Link>
          <Link href="/adhkar" className="px-3">
            Adhkār
          </Link>
          <Link href="/quran" className="px-3">
            Qur’an
          </Link>
          <Link href="/tasbeeh" className="px-3">
            Tasbīḥ
          </Link>
        </nav>
      </div>
    </div>
  );
}
