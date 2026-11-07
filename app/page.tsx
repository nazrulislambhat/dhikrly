'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlarmClock,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  Compass,
  Download,
  Headphones,
  HeartHandshake,
  Landmark,
  Layers,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  WifiOff,
  Zap,
} from 'lucide-react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

type ShowcaseTab = 'salah' | 'adhkar' | 'quran' | 'masjid';

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('salah');

  useEffect(() => {
    setMounted(true);
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    setDark(saved.dark);
    document.documentElement.classList.toggle('dark', saved.dark);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    save(SETTINGS_KEY, { dark: next });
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
            <span className="grid h-7 w-7 place-items-center rounded-[4px] border border-border bg-surface text-xs font-bold text-ink shadow-2xs transition-transform group-hover:scale-105">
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
              className="rounded-[4px] px-2.5 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Ṣalāh
            </Link>
            <Link
              href="/adhkar"
              className="rounded-[4px] px-2.5 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Adhkār
            </Link>
            <Link
              href="/quran"
              className="rounded-[4px] px-2.5 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Qur’an
            </Link>
            <Link
              href="/tracker"
              className="rounded-[4px] px-2.5 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Tracker
            </Link>
            <Link
              href="/download"
              className="rounded-[4px] px-2.5 py-1 text-xs font-medium text-muted hover:text-ink hover:bg-surface-hover transition whitespace-nowrap shrink-0"
            >
              Apps
            </Link>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDark}
              className="grid h-8 w-8 place-items-center rounded-[4px] border border-border text-muted hover:text-ink transition shrink-0 cursor-pointer"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <Link
              href="/salah"
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-ink text-surface px-3 py-1.5 text-xs font-semibold shadow-2xs hover:opacity-90 transition whitespace-nowrap shrink-0 btn-interactive group"
            >
              <span>Launch App</span>
              <ArrowRight className="h-3.5 w-3.5 arrow-nudge" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Hero Section ── */}
      <section className="pt-16 pb-12 sm:pt-24 sm:pb-16 border-b border-border">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          {/* Eyebrow Pill */}
          <div className="animate-text-reveal inline-flex items-center gap-2 rounded-[4px] border border-border bg-surface px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider text-muted mb-6 shadow-2xs whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>MINIMAL ARCHITECTURE · HIGH PRECISION</span>
          </div>

          {/* Headline */}
          <h1 className="animate-text-reveal reveal-delay-1 text-4xl sm:text-6xl font-extrabold tracking-tight text-ink font-display leading-[1.08] max-w-2xl">
            Daily remembrance, distilled to perfection.
          </h1>

          {/* Subtitle */}
          <p className="animate-text-reveal reveal-delay-2 mt-5 text-base sm:text-lg text-muted max-w-xl leading-relaxed">
            A distraction-free Islamic companion engineered with architectural precision. Precise Sunnah prayer timings with Ḥanafī Makrooh alerts, authentic Adhkār, complete Qur’an, and multi-device sync — zero noise, zero tracking.
          </p>

          {/* Action CTAs */}
          <div className="animate-text-reveal reveal-delay-3 mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/salah"
              className="btn-interactive group inline-flex items-center gap-2 rounded-[4px] bg-primary text-white px-5 py-2.5 text-sm font-semibold shadow-2xs hover:bg-primary-hover transition whitespace-nowrap shrink-0"
            >
              <span>Launch Ṣalāh</span>
              <ArrowRight className="h-4 w-4 shrink-0 arrow-nudge" />
            </Link>

            <Link
              href="/adhkar"
              className="btn-interactive inline-flex items-center gap-2 rounded-[4px] border border-border bg-surface text-ink px-4 py-2.5 text-sm font-semibold hover:bg-surface-hover hover:border-primary/40 transition whitespace-nowrap shrink-0 shadow-2xs"
            >
              <span>Explore Adhkār</span>
            </Link>

            <Link
              href="/download"
              className="btn-interactive group inline-flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-medium text-muted hover:text-ink transition whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 shrink-0 icon-nudge" />
              <span>macOS & PWA</span>
            </Link>
          </div>

          {/* Micro spec list */}
          <div className="animate-text-reveal reveal-delay-4 mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-border text-xs text-muted">
            <div className="flex items-center gap-2 group">
              <Check className="h-3.5 w-3.5 text-primary shrink-0 icon-nudge" />
              <span>Offline PWA Ready</span>
            </div>
            <div className="flex items-center gap-2 group">
              <Check className="h-3.5 w-3.5 text-primary shrink-0 icon-nudge" />
              <span>Ḥanafī Makrooh Alerts</span>
            </div>
            <div className="flex items-center gap-2 group">
              <Check className="h-3.5 w-3.5 text-primary shrink-0 icon-nudge" />
              <span>Zero Cloud Obligation</span>
            </div>
            <div className="flex items-center gap-2 group">
              <Check className="h-3.5 w-3.5 text-primary shrink-0 icon-nudge" />
              <span>Local Mosque Sync</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive App Showcase (Origin Brand Zoom Animation + Take Control Shell) ── */}
      <section className="py-12 sm:py-16 border-b border-border bg-surface/50">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 scroll-reveal">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted block mb-1">
                LIVE INTERFACE PREVIEW
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink font-display scroll-reveal-text scroll-delay-1">
                Engineered like a native desktop app.
              </h2>
            </div>

            {/* Showcase Tab Selector with tiny border radius */}
            <div className="inline-flex items-center rounded-[4px] border border-border bg-surface p-0.5 overflow-x-auto max-w-full">
              {(
                [
                  { id: 'salah', label: 'Ṣalāh' },
                  { id: 'adhkar', label: 'Adhkār' },
                  { id: 'quran', label: 'Qur’an' },
                  { id: 'masjid', label: 'Masjid Sync' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-[3px] px-3 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-ink text-surface shadow-2xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* App Frame Container */}
          <div className="origin-zoom-card group rounded-[6px] border border-border bg-surface shadow-sm overflow-hidden scroll-reveal scroll-delay-2">
            {/* Native Window Bar */}
            <div className="flex items-center justify-between border-b border-border bg-surface-hover/70 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-border" />
                <span className="h-2.5 w-2.5 rounded-full bg-border" />
                <span className="h-2.5 w-2.5 rounded-full bg-border" />
              </div>
              <span className="text-[11px] font-mono text-muted">
                Dhikrly 2.4 — {activeTab.toUpperCase()} ENGINE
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
              {activeTab === 'salah' && (
                <div className="space-y-4">
                  {/* Active Makrooh Alarm Banner (Minimalist styling with tiny border radius) */}
                  <div className="rounded-[4px] border border-red-500/40 bg-red-500/10 p-3.5 text-ink flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] bg-red-600 text-white animate-pulse">
                        <AlarmClock className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-[2px] bg-red-600 px-1.5 py-0.2 text-[9px] font-extrabold uppercase tracking-wider text-white">
                            Prohibited Prayer Time
                          </span>
                          <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                            Pre-Sunset Proscription (Ghurūb — Ḥanafī)
                          </span>
                        </div>
                        <p className="text-xs text-muted mt-0.5">
                          Voluntary (Nafl) prayers prohibited · 10 min before Maghrib in Ḥanafī Fiqh (Sahih Muslim 831).
                        </p>
                      </div>
                    </div>
                    <span className="hidden sm:inline-block rounded-[3px] border border-red-500/30 px-2 py-1 text-xs font-mono font-bold text-red-600 dark:text-red-400">
                      5m remaining
                    </span>
                  </div>

                  {/* Prayer Schedule Row Preview */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    {[
                      { name: 'Fajr', time: '05:12 AM', active: false },
                      { name: 'Dhuhr', time: '12:28 PM', active: false },
                      { name: 'Asr', time: '03:45 PM', active: true },
                      { name: 'Maghrib', time: '06:05 PM', active: false },
                      { name: 'Isha', time: '07:32 PM', active: false },
                    ].map((p) => (
                      <div
                        key={p.name}
                        className={`rounded-[4px] border p-3 transition ${
                          p.active
                            ? 'border-primary/50 bg-primary/10 text-primary font-bold'
                            : 'border-border bg-surface text-muted'
                        }`}
                      >
                        <span className="text-[10px] uppercase tracking-wider block">{p.name}</span>
                        <span className="text-sm font-semibold block mt-1 text-ink">{p.time}</span>
                        {p.active && (
                          <span className="text-[9px] font-mono text-primary uppercase block mt-1">
                            Current
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'adhkar' && (
                <div className="space-y-3">
                  <div className="rounded-[4px] border border-border p-4 bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
                        MORNING ATHKĀR · 1 OF 32
                      </span>
                      <p className="text-lg font-arabic font-bold text-ink mt-1" dir="rtl">
                        أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ
                      </p>
                      <p className="text-xs text-muted mt-1">
                        We have entered a new morning, and with it all dominion belongs to Allah.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-[4px] border border-border px-3 py-2 text-xs font-mono font-bold text-ink">
                        1 / 1
                      </span>
                      <button
                        type="button"
                        className="rounded-[4px] bg-primary text-white px-3 py-2 text-xs font-semibold"
                      >
                        Completed ✓
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'quran' && (
                <div className="space-y-3">
                  <div className="rounded-[4px] border border-border p-4 bg-surface">
                    <div className="flex items-center justify-between border-b border-border pb-2 mb-3 text-xs text-muted">
                      <span className="font-semibold text-ink">Surah Al-Kahf (18:1)</span>
                      <span>Juz 15 · Hafs</span>
                    </div>
                    <p className="text-xl sm:text-2xl font-arabic font-bold text-ink leading-loose text-right" dir="rtl">
                      الْحَمْدُ لِلَّهِ الَّذِي أَنزَلَ عَلَىٰ عَبْدِهِ الْكِتَابَ وَلَمْ يَجْعَل لَّهُ عِوَجًا ۜ
                    </p>
                    <p className="text-xs text-muted mt-3">
                      [All] praise is due to Allah, who has sent down upon His Servant the Book and has not made therein any deviance.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'masjid' && (
                <div className="space-y-3">
                  <div className="rounded-[4px] border border-border p-4 bg-surface flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="grid h-8 w-8 place-items-center rounded-[3px] border border-border bg-surface-hover text-ink">
                        <Landmark className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-ink block">Central Community Mosque</span>
                        <span className="text-[11px] text-muted">Azaan 15m before Iqāmah · Push enabled</span>
                      </div>
                    </div>
                    <span className="rounded-[4px] bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      Synced
                    </span>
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
            <div className="origin-zoom-card group rounded-[6px] border border-border bg-surface p-6 shadow-2xs hover-lift transition scroll-reveal scroll-delay-1">
              <div className="origin-zoom-target">
                <div className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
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
            <div className="origin-zoom-card group rounded-[6px] border border-border bg-surface p-6 shadow-2xs hover-lift transition scroll-reveal scroll-delay-2">
              <div className="origin-zoom-target">
                <div className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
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
            <div className="origin-zoom-card group rounded-[6px] border border-border bg-surface p-6 shadow-2xs hover-lift transition scroll-reveal scroll-delay-3">
              <div className="origin-zoom-target">
                <div className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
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
            <div className="origin-zoom-card group rounded-[6px] border border-border bg-surface p-6 shadow-2xs hover-lift transition scroll-reveal scroll-delay-4">
              <div className="origin-zoom-target">
                <div className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface-hover text-ink mb-4 group-hover:scale-105 transition-transform duration-200">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-bold text-ink font-display scroll-reveal-text scroll-delay-5">
                  Distraction-Free Experience
                </h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  No gamification badges, no notifications spam, no vanity metrics. Built to help you remember Allah with tranquility and presence of heart (Khushū‘).
                </p>
                <Link
                  href="/tracker"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-4 hover:underline group-hover:text-primary-hover"
                >
                  <span>View daily tracker</span>
                  <ArrowRight className="h-3 w-3 arrow-nudge" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Cover Visual Showcase (Origin Brand Zoom) ── */}
      <section className="py-12 border-b border-border bg-surface/30">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4">
          <div className="origin-zoom-card group rounded-[6px] border border-border bg-black overflow-hidden shadow-sm scroll-reveal">
            <div className="origin-zoom-target relative aspect-[16/9] w-full flex items-center justify-center p-8 bg-gradient-to-br from-[#041D1C] via-[#073B3A] to-[#0B6E4F] text-white">
              {/* Subtle background glow */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(107,191,89,0.18)_0%,transparent_70%)] pointer-events-none" />

              <div className="relative z-10 text-center max-w-lg space-y-3">
                <span className="font-arabic text-5xl sm:text-7xl font-bold text-[#F2F8EE] block scroll-reveal-text scroll-delay-1">
                  ذِكْرلي
                </span>
                <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#6BBF59] block scroll-reveal-text scroll-delay-2">
                  DHIKRLY NATIVE ARCHITECTURE
                </span>
                <p className="text-xs text-[#8DBEA9] leading-relaxed max-w-md mx-auto scroll-reveal scroll-delay-3">
                  Available as an offline progressive web app for iOS & Android, and standalone desktop software for macOS & Windows.
                </p>
                <div className="pt-2 scroll-reveal scroll-delay-4">
                  <Link
                    href="/download"
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#DDB771] text-[#041D1C] px-4 py-2 text-xs font-bold hover:bg-white transition whitespace-nowrap shrink-0"
                  >
                    <span>Download Native App</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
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
              href="/salah"
              className="btn-interactive group inline-flex items-center gap-2 rounded-[4px] bg-primary text-white px-5 py-2.5 text-xs font-semibold shadow-2xs hover:bg-primary-hover transition whitespace-nowrap shrink-0"
            >
              <span>Launch Dhikrly Now</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 arrow-nudge" />
            </Link>

            <Link
              href="/download"
              className="btn-interactive group inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-surface text-ink px-4 py-2.5 text-xs font-medium hover:bg-surface-hover hover:border-primary/40 transition whitespace-nowrap shrink-0 shadow-2xs"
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
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-ink font-display lowercase">dhikrly</span>
            <span>·</span>
            <span>100% Free & Open-Source</span>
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
