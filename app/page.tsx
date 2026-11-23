'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlarmClock,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  CircleDot,
  Clock3,
  Compass,
  Download,
  Headphones,
  Heart,
  HeartHandshake,
  Landmark,
  Layers,
  MapPin,
  Moon,
  MoonStar,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sun,
  Volume2,
  WifiOff,
  Zap,
} from 'lucide-react';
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

type ShowcaseTab = 'salah' | 'adhkar' | 'quran' | 'masjid';

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('salah');

  // ── Live Ṣalāh Timings & Countdown State ──
  const [now, setNow] = useState<Date>(new Date());
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);

  // ── Daily Refreshing Adhkār Du'a & Interactive Custom Counter ──
  const [dhikrOffset, setDhikrOffset] = useState(0);
  const [dhikrCount, setDhikrCount] = useState(0);
  const [dhikrTarget, setDhikrTarget] = useState(33);
  const [isEditingDhikrTarget, setIsEditingDhikrTarget] = useState(false);
  const [customDhikrTargetInput, setCustomDhikrTargetInput] = useState('33');

  // ── Daily Refreshing Quran Verse ──
  const [quranOffset, setQuranOffset] = useState(0);

  useEffect(() => {
    setMounted(true);
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    setDark(saved.dark);
    document.documentElement.classList.toggle('dark', saved.dark);

    const loc = getEffectiveLocation();
    setLocation(loc);

    const settings = getSalahSettings();
    const today = new Date();
    calculatePrayerTimes(loc, today, settings.calcMethod, settings.asrMethod)
      .then((res) => setTimes(res))
      .catch(() => {});

    // Set initial dhikr target from today's daily dhikr
    const initialDhikr = getDailyAdhkarDua(today, 0);
    setDhikrTarget(initialDhikr.defaultCount || 33);
    setCustomDhikrTargetInput(String(initialDhikr.defaultCount || 33));

    // Live clock ticker every second for countdown and current prayer updates
    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(ticker);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    save(SETTINGS_KEY, { dark: next });
  };

  // Compute live current and next prayer
  const { current, next, minutesUntilNext } = times
    ? getCurrentAndNextPrayer(times, now)
    : { current: null, next: 'fajr' as PrayerName, minutesUntilNext: 0 };

  // Live Makrooh status
  const makrooh = times
    ? checkMakroohStatus(times, now, getSalahSettings().asrMethod)
    : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  // Daily Quran Verse & Daily Adhkār Du'a
  const dailyVerse = getDailyQuranVerse(now, quranOffset);
  const dailyDhikr = getDailyAdhkarDua(now, dhikrOffset);
  const closestMasjid = getClosestMasjid(location || getEffectiveLocation(), times);

  // When switching daily dhikr, update target count
  const handleNextDhikr = () => {
    const nextOffset = dhikrOffset + 1;
    setDhikrOffset(nextOffset);
    const nextDhikr = getDailyAdhkarDua(now, nextOffset);
    setDhikrCount(0);
    setDhikrTarget(nextDhikr.defaultCount || 33);
    setCustomDhikrTargetInput(String(nextDhikr.defaultCount || 33));
    setIsEditingDhikrTarget(false);
  };

  // Increment Adhkar counter with acoustic tap and haptics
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

  if (!mounted) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center">
        <span className="text-xs font-mono text-muted tracking-widest uppercase">dhikrly</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink selection:bg-primary/20 selection:text-primary">
      {/* ── Minimal Header (Take Control Style) ── */}
      <header className="sticky top-0 z-50 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-[min(calc(100%-2rem),72rem)] items-center justify-between px-2 sm:px-4 lg:px-4">
          {/* Brand Mark */}
          <Link href="/" className="inline-flex items-center gap-2 group shrink-0">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-border bg-surface text-xs font-bold text-ink shadow-2xs transition-transform group-hover:scale-105">
              ذ
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-ink font-display lowercase">
                dhikrly
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden sm:flex items-center gap-1 shrink-0">
            <Link
              href="/salah"
              className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Ṣalāh
            </Link>
            <Link
              href="/adhkar"
              className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Adhkār
            </Link>
            <Link
              href="/quran"
              className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Qur’an
            </Link>
            <Link
              href="/tasbeeh"
              className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Tasbīḥ
            </Link>
            <Link
              href="/download"
              className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Apps
            </Link>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDark}
              className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted hover:text-ink transition shrink-0 cursor-pointer"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <Link
              href="/adhkar"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink text-surface px-4 py-1.5 text-xs font-semibold shadow-2xs hover:opacity-90 transition whitespace-nowrap shrink-0 btn-interactive group"
            >
              <span>Launch App</span>
              <ArrowRight className="h-3.5 w-3.5 arrow-nudge" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Hero Section: Split Architectural ── */}
      <Hero />

      {/* ── Interactive App Showcase (Live Interface Preview) ── */}
      <section className="py-12 sm:py-16 border-b border-border bg-surface/50">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          
          {/* ── Daily Sanctuary User Journey Greeting & Quick Habit Strip ── */}
          <div className="mb-8 rounded-3xl border border-border/80 bg-surface/90 p-5 sm:p-6 shadow-md backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-5 scroll-reveal">
            <div>
              <div className="flex items-center gap-2 flex-wrap text-xs text-muted mb-1">
                <span className="font-semibold text-primary inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#08A045] animate-pulse" />
                  Live Sanctuary
                </span>
                <span>•</span>
                <span suppressHydrationWarning className="font-arabic text-sm text-ink font-medium">
                  {getHijriDate()}
                </span>
                {location && (
                  <>
                    <span>•</span>
                    <span suppressHydrationWarning className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                      <MapPin className="h-3 w-3" />
                      {location.city}, {location.country}
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-ink font-display">
                Assalamu Alaikum
              </h3>
              <p className="text-xs text-muted mt-0.5">
                {current
                  ? `Currently in ${PRAYER_LABELS[current].en} window · Next is ${PRAYER_LABELS[next].en} in ${minutesUntilNext}m`
                  : `Next prayer: ${PRAYER_LABELS[next].en} in ${minutesUntilNext}m`}
              </p>
            </div>

            {/* Quick 1-Tap Sanctuary Habit Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/tasbeeh"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas hover:border-primary/50 hover:bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-ink transition shadow-2xs group"
              >
                <CircleDot className="h-3.5 w-3.5 text-primary group-hover:scale-110 transition-transform" />
                <span>10k Istighfār</span>
              </Link>
              <Link
                href="/qibla"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas hover:border-primary/50 hover:bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-ink transition shadow-2xs group"
              >
                <Compass className="h-3.5 w-3.5 text-primary group-hover:scale-110 transition-transform" />
                <span>Qibla</span>
              </Link>
              <Link
                href="/sunnah"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas hover:border-primary/50 hover:bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-ink transition shadow-2xs group"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-primary group-hover:scale-110 transition-transform" />
                <span>Daily Sunnah</span>
              </Link>
              <Link
                href="/quran"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas hover:border-primary/50 hover:bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-ink transition shadow-2xs group"
              >
                <BookOpen className="h-3.5 w-3.5 text-primary group-hover:scale-110 transition-transform" />
                <span>Noble Qur’an</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 scroll-reveal">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted block mb-1">
                LIVE INTERFACE PREVIEW
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink font-display scroll-reveal-text scroll-delay-1">
                Engineered like a native desktop app.
              </h2>
            </div>

            {/* Showcase Tab Selector with organic capsule radius */}
            <div className="inline-flex items-center rounded-full border border-border bg-surface p-1 shadow-xs overflow-x-auto max-w-full">
              {(
                [
                  { id: 'salah', label: 'Live Ṣalāh' },
                  { id: 'adhkar', label: 'Daily Adhkār' },
                  { id: 'quran', label: 'Daily Qur’an' },
                  { id: 'masjid', label: 'Closest Masjid' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* App Frame Container with generous organic rounded corners */}
          <div className="origin-zoom-card group rounded-3xl border border-border bg-surface shadow-xl overflow-hidden scroll-reveal scroll-delay-2">
            {/* Native Window Bar */}
            <div className="flex items-center justify-between border-b border-border bg-surface-hover/50 px-5 py-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-300" />
              </div>
              <span className="text-[11px] font-mono text-muted">
                Dhikrly 2.4.5 — Native Interactive Preview
              </span>
              <Link
                href={`/${activeTab === 'masjid' ? 'salah' : activeTab}`}
                className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Open in App</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Inner App Canvas with Origin Brand Zoom Target */}
            <div className="origin-zoom-target p-5 sm:p-7 min-h-[22rem] flex flex-col justify-center">
              
              {/* ── Tab 1: Live Ṣalāh Timings ── */}
              {activeTab === 'salah' && (
                <div className="space-y-4">
                  {/* Active Makrooh Alarm Banner (with #FF3A20 prohibited alert color) */}
                  {makrooh.isMakrooh && makrooh.activeInterval && (
                    <div className="rounded-2xl border border-[#FF3A20]/40 bg-[#FF3A20]/10 p-4 text-ink flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FF3A20] text-white animate-pulse">
                          <AlarmClock className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[#FF3A20] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                              Prohibited Prayer Time
                            </span>
                            <span className="text-xs font-semibold text-[#FF3A20]">
                              {makrooh.activeInterval.name}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-0.5">
                            Voluntary (Nafl) prayers prohibited · {makrooh.activeInterval.rule}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-[#FF3A20]/30 px-2.5 py-1 text-xs font-mono font-bold text-[#FF3A20] shrink-0">
                        {makrooh.minutesRemaining}m remaining
                      </span>
                    </div>
                  )}

                  {/* Header Meta: Real Location & Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-1 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-primary">
                        <Clock3 className="h-3.5 w-3.5" />
                        Live Nimaz Schedule
                      </span>
                      {location && (
                        <span suppressHydrationWarning className="text-muted inline-flex items-center gap-1">
                          • <MapPin className="h-3 w-3" /> {location.city}, {location.country}
                        </span>
                      )}
                    </div>
                    <span suppressHydrationWarning className="text-[11px] font-mono text-muted">
                      Next: <strong className="text-primary">{PRAYER_LABELS[next].en} in {minutesUntilNext}m</strong>
                    </span>
                  </div>

                  {/* Live Prayer Schedule Row Preview */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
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
                          className={`rounded-2xl border p-3.5 transition-all shadow-xs ${
                            isCurrentPrayer
                              ? 'border-primary/50 bg-primary/10 text-primary font-bold shadow-sm ring-2 ring-primary/20'
                              : isNextPrayer
                                ? 'border-[#DDB771]/60 bg-[#DDB771]/10 text-ink ring-2 ring-[#DDB771]/20'
                                : 'border-border bg-surface text-muted hover:border-primary/30'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span className="text-[10px] uppercase tracking-wider font-semibold">
                              {PRAYER_LABELS[p].en}
                            </span>
                            <span className="font-arabic text-[11px] opacity-75">
                              ({PRAYER_LABELS[p].ar})
                            </span>
                          </div>

                          <span suppressHydrationWarning className="text-sm font-semibold block mt-1 text-ink font-mono">
                            {timeStr}
                          </span>

                          {isCurrentPrayer ? (
                            <span className="text-[9px] font-mono text-primary uppercase font-bold block mt-1 tracking-wider">
                              ● Current
                            </span>
                          ) : isNextPrayer ? (
                            <span suppressHydrationWarning className="text-[9px] font-mono text-[#A67E33] dark:text-[#DDB771] uppercase font-bold block mt-1 tracking-wider">
                              Next ({minutesUntilNext}m)
                            </span>
                          ) : (
                            <span className="text-[9px] text-muted block mt-1">Daily Farḍ</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Tab 2: Daily Refreshing Adhkār Du'a with Custom Counter ── */}
              {activeTab === 'adhkar' && (
                <div className="space-y-4">
                  {/* Meta Bar + Shuffle Action */}
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                        Daily Remembrance
                      </span>
                      <span className="text-[11px] text-muted hidden sm:inline">
                        {dailyDhikr.category}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextDhikr}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-primary transition cursor-pointer"
                      title="Shuffle to another authentic daily remembrance"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Next Du‘ā</span>
                    </button>
                  </div>

                  {/* Du'a Body */}
                  <div className="rounded-2xl border border-border p-5 bg-surface space-y-3 shadow-xs">
                    <div>
                      <h3 className="text-xs font-bold text-ink">{dailyDhikr.title}</h3>
                      <p
                        className="font-arabic text-xl sm:text-2xl font-bold text-ink leading-loose text-right mt-2"
                        dir="rtl"
                        lang="ar"
                      >
                        {dailyDhikr.arabic}
                      </p>
                      <p className="text-xs text-primary font-medium mt-2 italic leading-relaxed">
                        {dailyDhikr.transliteration}
                      </p>
                      <p className="text-xs text-muted mt-1 leading-relaxed">
                        “{dailyDhikr.translation}”
                      </p>
                      <div className="mt-2 pt-2 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
                        <span>
                          <strong>Virtue:</strong> {dailyDhikr.virtue}
                        </span>
                        <span className="font-mono text-[9px] opacity-75">{dailyDhikr.source}</span>
                      </div>
                    </div>

                    {/* Interactive Custom Counter Controller */}
                    <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
                      {/* Counter Progress & Goal Controller */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-medium text-muted">
                          Count: <strong className="text-ink text-sm">{dhikrCount}</strong> /{' '}
                          {dhikrTarget}
                        </span>

                        {isEditingDhikrTarget ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const parsed = parseInt(customDhikrTargetInput, 10);
                              if (!isNaN(parsed) && parsed > 0) setDhikrTarget(parsed);
                              setIsEditingDhikrTarget(false);
                            }}
                            className="inline-flex items-center gap-1"
                          >
                            <input
                              type="number"
                              min="1"
                              max="9999"
                              value={customDhikrTargetInput}
                              onChange={(e) => setCustomDhikrTargetInput(e.target.value)}
                              className="w-16 rounded-lg border border-primary px-2 py-0.5 text-xs font-mono font-bold text-ink bg-surface focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="submit"
                              className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold cursor-pointer"
                            >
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
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-border bg-canvas hover:border-primary/40 text-[10px] font-mono text-muted hover:text-ink transition cursor-pointer"
                            title="Set custom counter target"
                          >
                            <Sliders className="h-2.5 w-2.5 text-[#DDB771]" />
                            <span>Goal: {dhikrTarget}</span>
                          </button>
                        )}
                      </div>

                      {/* Tapper Button & Reset */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDhikrTap}
                          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs ${
                            dhikrCount >= dhikrTarget
                              ? 'bg-[#08A045] hover:bg-[#0B6E4F] text-white ring-2 ring-[#08A045]/40 animate-pulse'
                              : 'bg-primary hover:bg-primary-hover text-white'
                          }`}
                        >
                          <span>
                            {dhikrCount >= dhikrTarget ? 'Goal Fulfilled ✓' : 'Tap to Count +1'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDhikrCount(0)}
                          className="p-2 rounded-full border border-border text-muted hover:text-ink transition cursor-pointer"
                          title="Reset counter to 0"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Tab 3: Daily Refreshing Qur’an Verse ── */}
              {activeTab === 'quran' && (
                <div className="space-y-4">
                  {/* Meta Bar + Shuffle Action */}
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                        Daily Verse of Tadabbur
                      </span>
                      <span className="text-[11px] text-muted">Juz {dailyVerse.juz}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setQuranOffset((prev) => prev + 1)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-primary transition cursor-pointer"
                      title="Read next inspiring daily verse"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Next Verse</span>
                    </button>
                  </div>

                  {/* Quran Card */}
                  <div className="rounded-2xl border border-border p-5 bg-surface space-y-3 shadow-xs">
                    <div className="flex items-center justify-between border-b border-border pb-2 text-xs">
                      <span className="font-semibold text-ink">
                        Surah {dailyVerse.surahName} ({dailyVerse.reference})
                      </span>
                      <span className="font-arabic font-bold text-sm text-muted" dir="rtl">
                        {dailyVerse.surahArabic}
                      </span>
                    </div>

                    <p
                      className="text-xl sm:text-2xl font-arabic font-bold text-ink leading-loose text-right"
                      dir="rtl"
                      lang="ar"
                    >
                      {dailyVerse.arabic}
                    </p>

                    <p className="text-xs text-primary font-medium italic mt-2 leading-relaxed">
                      {dailyVerse.transliteration}
                    </p>

                    <p className="text-xs text-muted mt-1 leading-relaxed">
                      “{dailyVerse.translation}”
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-border/60 flex items-start gap-2 bg-primary/5 rounded-xl p-3 text-xs">
                      <BookOpen className="h-3.5 w-3.5 text-[#DDB771] shrink-0 mt-0.5" />
                      <p className="text-[11px] text-muted leading-relaxed">
                        <strong className="text-ink">Tadabbur:</strong> {dailyVerse.reflection}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Tab 4: Closest Masjid ── */}
              {activeTab === 'masjid' && (
                <div className="space-y-4">
                  {/* Top Meta Bar */}
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {closestMasjid.isCustom ? 'Active Local Mosque' : 'Nearby Congregation'}
                      </span>
                      <span className="text-[11px] text-muted">• {closestMasjid.distance}</span>
                    </div>

                    <Link
                      href="/salah"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <span>Manage Mosques</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Mosque Details Card */}
                  <div className="rounded-2xl border border-border p-5 bg-surface space-y-3 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-hover text-ink shrink-0 mt-0.5">
                          <Landmark className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-ink">{closestMasjid.name}</h3>
                            <span className="rounded-full bg-primary/10 px-2 py-0.2 text-[9px] font-bold text-primary">
                              {closestMasjid.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted mt-0.5 flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{closestMasjid.address}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full bg-[#08A045]/10 text-[#08A045]">
                          <Bell className="h-3 w-3" />
                          Azaan alerts ready
                        </span>
                      </div>
                    </div>

                    {/* Mosque 5-Prayer Timings Grid */}
                    <div className="pt-2 border-t border-border/60">
                      <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
                        {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerName[]).map((p) => {
                          const t = closestMasjid.timings[p];
                          const isCurrentPrayer = current === p;
                          return (
                            <div
                              key={p}
                              className={`rounded-xl p-2 border transition-all ${
                                isCurrentPrayer
                                  ? 'border-primary/50 bg-primary/10 ring-2 ring-primary/20'
                                  : 'border-border/60 bg-canvas'
                              }`}
                            >
                              <div className="font-bold uppercase text-[9px] text-muted">
                                {PRAYER_LABELS[p].en.slice(0, 3)}
                              </div>
                              <div className="text-[10px] text-muted mt-0.5 font-mono">
                                {t?.azanTime ? formatTimeString(t.azanTime) : '—'}
                              </div>
                              <div className="text-[10px] font-semibold text-primary font-mono mt-0.5 truncate">
                                {t?.iqamahTime ? formatTimeString(t.iqamahTime) : '—'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Minimal Bento Grid ── */}
      <section className="py-14 sm:py-20 border-b border-border">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          <div className="mb-10 scroll-reveal">
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted block mb-1">
              ENGINEERED ATTRIBUTES
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display scroll-reveal-text scroll-delay-1">
              Substance over decorative noise.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Feature 1 */}
            <div className="origin-zoom-card group rounded-2xl border border-border bg-surface p-6 shadow-sm hover-lift transition scroll-reveal scroll-delay-1">
              <div className="origin-zoom-target">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
                  <Clock3 className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-bold text-ink font-display scroll-reveal-text scroll-delay-2">
                  Astronomical Sunnah Accuracy
                </h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  Authentic calculation of all 5 prayer windows and proscribed Makrooh times (Sunrise, Midday Zenith, Sunset). Automatically adjusts for Ḥanafī fiqh with exact minutes remaining.
                </p>
                <Link
                  href="/salah"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-4 hover:underline group-hover:text-primary-hover"
                >
                  <span>Open Ṣalāh schedule</span>
                  <ArrowRight className="h-3 w-3 arrow-nudge" />
                </Link>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="origin-zoom-card group rounded-2xl border border-border bg-surface p-6 shadow-sm hover-lift transition scroll-reveal scroll-delay-2">
              <div className="origin-zoom-target">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
                  <WifiOff className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-bold text-ink font-display scroll-reveal-text scroll-delay-3">
                  Local-First, Zero Cloud Dependency
                </h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  Operates 100% offline with zero remote telemetry, zero cookies, and zero advertising. Your personal dhikr habits and streaks remain entirely private to your device.
                </p>
                <Link
                  href="/adhkar"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-4 hover:underline group-hover:text-primary-hover"
                >
                  <span>Browse authentic Adhkār</span>
                  <ArrowRight className="h-3 w-3 arrow-nudge" />
                </Link>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="origin-zoom-card group rounded-2xl border border-border bg-surface p-6 shadow-sm hover-lift transition scroll-reveal scroll-delay-3">
              <div className="origin-zoom-target">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
                  <Landmark className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-bold text-ink font-display scroll-reveal-text scroll-delay-4">
                  Local Mosque Timings Sync
                </h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  Add up to 5 local masjids with verified Azaan and Iqāmah timings. Automated zero-data-loss synchronization with automated database backups.
                </p>
                <Link
                  href="/salah"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-4 hover:underline group-hover:text-primary-hover"
                >
                  <span>Configure local masjids</span>
                  <ArrowRight className="h-3 w-3 arrow-nudge" />
                </Link>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="origin-zoom-card group rounded-2xl border border-border bg-surface p-6 shadow-sm hover-lift transition scroll-reveal scroll-delay-4">
              <div className="origin-zoom-target">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-bold text-ink font-display scroll-reveal-text scroll-delay-5">
                  Distraction-Free Experience
                </h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  No gamification badges, no notifications spam, no vanity metrics. Built to help you remember Allah with tranquility and presence of heart (Khushū‘).
                </p>
                
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Visual App Tour: Bento Grid Showcase (Pure HD, No Blur) ── */}
      <section className="py-14 sm:py-20 border-b border-border bg-surface/30">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 space-y-8">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 scroll-reveal">
            <div>
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-primary block mb-1">
                AUTHENTIC APP INTERFACE TOUR
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display">
                Built for deep presence and tranquility.
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1 max-w-2xl leading-relaxed">
                No gamification gimmicks, zero advertisements, and zero notification noise. A sacred spiritual workspace engineered with mathematical restraint.
              </p>
            </div>
            <Link
              href="/download"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-fg px-4 py-2.5 text-xs font-bold hover:bg-primary-hover transition whitespace-nowrap shrink-0 self-start sm:self-center shadow-xs cursor-pointer active:scale-95"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Get Desktop & PWA</span>
            </Link>
          </div>

          {/* Bento Grid */}
          <div className="grid grid-cols-12 gap-5 sm:gap-6">
            
            {/* Bento Card 1: Desktop Ṣalāh Hub (Wide Landscape - 8 cols) */}
            <div className="col-span-12 lg:col-span-8 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <Clock3 className="h-3 w-3" />
                    <span>Live Ṣalāh Workspace</span>
                  </span>
                  <Link
                    href="/salah"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>Launch Ṣalāh</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  Astronomical Prayer Timings & Interactive Tracker
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Real-time next-prayer countdown, forbidden Makrūh prayer windows, local mosque Iqāmah sync, and one-tap daily prayer logging.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0">
                <div className="rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-[11px] font-mono text-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="truncate">dhikrly — Daily Ṣalāh & Sunnah Schedule</span>
                    <span className="text-primary font-bold">100% Offline</span>
                  </div>
                  <div className="relative w-full aspect-[2/1] bg-surface">
                    <Image
                      src="/screenshots/desktop-salah-hub.png"
                      alt="Dhikrly Desktop Daily Ṣalāh Hub"
                      width={1024}
                      height={511}
                      unoptimized
                      priority
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 2: Mobile Adhkār Flow (Portrait - 4 cols) */}
            <div className="col-span-12 sm:col-span-6 lg:col-span-4 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <Heart className="h-3 w-3" />
                    <span>Sacred Adhkār</span>
                  </span>
                  <Link
                    href="/adhkar"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>Recite</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  Make Room for What Matters
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Morning & evening remembrance from Ḥiṣn al-Muslim, daily streak heatmap, and focused Khushū‘ flow.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0 flex justify-center">
                <div className="w-full max-w-[280px] rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="relative w-full aspect-[677/1024] bg-surface">
                    <Image
                      src="/screenshots/mobile-adhkar-flow.jpg"
                      alt="Dhikrly Mobile Adhkār and Khushū' Flow"
                      width={677}
                      height={1024}
                      unoptimized
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 3: Halal Ingredient & E-Number Scanner (6 cols) */}
            <div className="col-span-12 md:col-span-6 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Halal Intelligence</span>
                  </span>
                  <Link
                    href="/halal"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>Open Scanner</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  Instant Barcode & E-Number Additives Search
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Scan packaged food barcodes or look up European food additives (E120, E441 Gelatin, E542, E904 Shellac) verified by Islamic jurisprudence.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0">
                <div className="rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-[11px] font-mono text-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="truncate">dhikrly — Halal Food Scanner & Database</span>
                    <span className="text-primary font-bold">Offline Database</span>
                  </div>
                  <div className="relative w-full aspect-[2/1] bg-surface">
                    <Image
                      src="/screenshots/desktop-halal-scanner.jpg"
                      alt="Dhikrly Halal Food and E-Number Scanner"
                      width={1024}
                      height={511}
                      unoptimized
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 4: Themes & Customization Presets (6 cols) */}
            <div className="col-span-12 md:col-span-6 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <Sliders className="h-3 w-3" />
                    <span>Custom Sanctuary</span>
                  </span>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>Customize</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  Live Accent Theming & Data Sovereignty
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Forest Sanctuary, Deep Pine, Vivid Sunnah, Apple Sage, and Antique Gold. Real-time brand color tuning and 100% private cross-device sync.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0">
                <div className="rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-[11px] font-mono text-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="truncate">dhikrly — Sacred Space & App Preferences</span>
                    <span className="text-primary font-bold">Instant Apply</span>
                  </div>
                  <div className="relative w-full aspect-[2/1] bg-surface">
                    <Image
                      src="/screenshots/desktop-settings-theme.jpg"
                      alt="Dhikrly Profile & Accent Theme Preferences"
                      width={1024}
                      height={511}
                      unoptimized
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 5: Mobile Slide-to-Finish Prayers (Portrait - 4 cols) */}
            <div className="col-span-12 sm:col-span-6 lg:col-span-4 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <Check className="h-3 w-3" />
                    <span>Intentional Focus</span>
                  </span>
                  <Link
                    href="/salah"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>View Schedule</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  Tactile Slide-to-Finish Tracking
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Deliberate slide interactions prevent accidental taps, showing sunrise/sunset window boundaries for each Farḍ prayer.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0 flex justify-center">
                <div className="w-full max-w-[280px] rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="relative w-full aspect-[677/1024] bg-surface">
                    <Image
                      src="/screenshots/mobile-salah-prayers.png"
                      alt="Dhikrly Mobile Slide-to-Finish Prayer Tracking"
                      width={677}
                      height={1024}
                      unoptimized
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Card 6: Desktop The Quiet Room (8 cols) */}
            <div className="col-span-12 lg:col-span-8 rounded-3xl border border-border bg-surface shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden group">
              <div className="p-6 sm:p-7 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase font-mono">
                    <Heart className="h-3 w-3" />
                    <span>Pure Sanctuary</span>
                  </span>
                  <Link
                    href="/tasbeeh"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-sans"
                  >
                    <span>Tasbīḥ Counter</span>
                    <ArrowRight className="h-3 w-3 arrow-nudge" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-ink font-display">
                  The Quiet Room for Your Heart
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Zero ads, zero trackers, 100% offline-first. Instant live prayer schedule widget, verified daily du‘ās, and authentic digital tasbīḥ.
                </p>
              </div>

              {/* Pure HD Image Frame */}
              <div className="px-5 pb-5 sm:px-7 sm:pb-7 pt-0">
                <div className="rounded-2xl border border-border bg-canvas overflow-hidden shadow-md">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2 text-[11px] font-mono text-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="truncate">dhikrly — Distraction-Free Islamic Workspace</span>
                    <span className="text-primary font-bold">Native Window</span>
                  </div>
                  <div className="relative w-full aspect-[2/1] bg-surface">
                    <Image
                      src="/screenshots/desktop-hero-sanctuary.png"
                      alt="Dhikrly Desktop Sanctuary Workspace"
                      width={1024}
                      height={511}
                      unoptimized
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── Bottom Call To Action ── */}
      <section className="py-16 text-center">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink font-display scroll-reveal-text">
            Begin with presence of mind.
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto scroll-reveal scroll-delay-1">
            Dhikrly runs directly in your browser with zero sign-up required.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 scroll-reveal scroll-delay-2">
            <Link
              href="/adhkar"
              className="btn-interactive group inline-flex items-center gap-2 rounded-full bg-primary text-white px-6 py-3 text-xs font-semibold shadow-md hover:bg-primary-hover transition whitespace-nowrap shrink-0"
            >
              <span>Launch Dhikrly Now</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 arrow-nudge" />
            </Link>

            <Link
              href="/download"
              className="btn-interactive group inline-flex items-center gap-1.5 rounded-full border border-border bg-surface text-ink px-5 py-3 text-xs font-medium hover:bg-surface-hover hover:border-primary/40 transition whitespace-nowrap shrink-0 shadow-xs"
            >
              <Smartphone className="h-3.5 w-3.5 text-primary shrink-0 icon-nudge" />
              <span>Get PWA / Desktop</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Minimal Footer ── */}
      <footer className="border-t border-border py-8 text-xs text-muted bg-surface/50">
        <div className="mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="inline-flex items-center gap-2 group shrink-0">
              <span className="grid h-7 w-7 place-items-center rounded-xl border border-border bg-surface text-xs font-bold text-ink shadow-2xs transition-transform group-hover:scale-105">
                ذ
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight text-ink font-display lowercase">
                  dhikrly
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
            </Link>
            <span className="rounded-full bg-surface-hover border border-border px-2 py-0.5 font-mono text-[10px] font-semibold text-muted">
              v2.4.6
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-ink transition">
              About
            </Link>
            <Link href="/privacy" className="hover:text-ink transition">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ink transition">
              Terms
            </Link>
            <a
              href="https://github.com/nazrulislambhat/dhikrly"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-ink transition"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
