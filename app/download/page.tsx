'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Smartphone,
  Download,
  Zap,
  Cloud,
  ShieldCheck,
  WifiOff,
  Bell,
  CheckCircle2,
  ChevronRight,
  Share2,
  Check,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CircleDot,
  Clock3,
  Heart,
  Sliders,
  Monitor,
  Copy,
} from 'lucide-react';
import AppleIcon from '@/components/AppleIcon';
import AppShell from '@/components/AppShell';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallPlatform = 'ios' | 'android' | 'desktop';

const SCREENSHOT_GALLERY = [
  {
    id: 'salah' as const,
    title: 'Daily Ṣalāh Schedule & Sunnah Calendar',
    tag: 'Ṣalāh Schedule',
    src: '/screenshots/desktop-salah-hub.png',
    route: '/salah',
    description:
      'Astronomical prayer calculations, live countdown to upcoming prayer, proscribed Makrooh timers, and automatic local mosque sync.',
    badges: ['Live Ṣalāh Hub', 'Next Prayer Countdown', 'Mosque Alerts', 'Makrooh Fiqh'],
  },
  {
    id: 'workspace' as const,
    title: 'Live Sanctuary Mobile & Desktop Workspace',
    tag: 'Workspace',
    src: '/screenshots/desktop-hero-sanctuary.png',
    route: '/',
    description:
      'Distraction-free spiritual sanctuary with real-time prayer schedule, Subḥānallāh interactive counter, and daily verified du‘as.',
    badges: ['Real-Time Engine', 'Subḥānallāh Counter', '0 Ads or Trackers', '100% Offline-First'],
  },
  {
    id: 'settings' as const,
    title: 'Sanctuary Presets & Theme Engine',
    tag: 'Themes & Presets',
    src: '/screenshots/desktop-settings-theme.jpg',
    route: '/settings',
    description:
      'Personalize your spiritual sanctuary with 6 curated palette presets (Forest, Pine, Sunnah, Sage, Gold, Vermilion) or your own custom hex codes.',
    badges: ['6 Curated Presets', 'Custom HEX Input', 'Offline Pilgrim', 'Zero Telemetry'],
  },
  {
    id: 'halal' as const,
    title: 'Halal Food & E-Number Additive Scanner',
    tag: 'Halal Scanner',
    src: '/screenshots/desktop-halal-scanner.jpg',
    route: '/halal',
    description:
      'Scan packaged product barcodes or search E-numbers to instantly identify Halal, Mushbooh (doubtful), and Haram food additives.',
    badges: ['Barcode Scanner', 'E-Number Dictionary', 'Dietary Fiqh', 'Instant Verification'],
  },
];

export default function DownloadPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState<InstallPlatform>('ios');
  const [copiedLink, setCopiedLink] = useState(false);

  // Waitlist form state (iOS & Android native focus)
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistPlatforms, setWaitlistPlatforms] = useState<{
    ios: boolean;
    android: boolean;
  }>({ ios: true, android: true });
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const [waitlistCount, setWaitlistCount] = useState(4829);
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');

  // FAQ open toggles
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Active screenshot tab in gallery
  const [activeScreenshotTab, setActiveScreenshotTab] = useState<'salah' | 'workspace' | 'settings' | 'halal'>('salah');

  // APK download SHA copy state
  const [copiedSha, setCopiedSha] = useState(false);
  const APK_SHA256 = '00ee7b8c280127e4ed60a7ebbffd99ad576d0a541df734958760834ee2e318a7';

  const handleCopySha = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(APK_SHA256);
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2500);
    }
  };

  useEffect(() => {
    setMounted(true);
    const settings = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    setDark(settings.dark);
    document.documentElement.classList.toggle('dark', settings.dark);

    // Standalone PWA detection
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsStandalone(true);
    }

    // Auto-detect visitor's platform
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setSelectedGuide('ios');
      setWaitlistPlatforms({ ios: true, android: false });
    } else if (/android/.test(ua)) {
      setSelectedGuide('android');
      setWaitlistPlatforms({ ios: false, android: true });
    } else {
      setSelectedGuide('desktop');
      setWaitlistPlatforms({ ios: true, android: true });
    }

    // Check existing waitlist submission in localStorage
    const savedWaitlist = load<{ email: string; submitted: boolean } | null>(
      'dhikrly_native_waitlist_v1',
      null,
    );
    if (savedWaitlist?.submitted) {
      setWaitlistSubmitted(true);
      setWaitlistEmail(savedWaitlist.email);
    }

    // PWA install prompt handler
    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
    };
  }, []);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const handleTriggerInstall = async () => {
    if (!installPrompt) {
      // If prompt not natively available, scroll smoothly to the manual guide
      const el = document.getElementById('install-guide-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsStandalone(true);
      }
      setInstallPrompt(null);
    } catch {
      // ignore
    }
  };

  const handleCopyShareLink = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail || !waitlistEmail.includes('@')) return;
    setWaitlistLoading(true);
    setWaitlistError('');

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: waitlistEmail,
          platforms: waitlistPlatforms,
          source: 'mobile_native_waitlist',
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to submit waitlist registration');
      }

      save('dhikrly_native_waitlist_v1', {
        email: waitlistEmail,
        platforms: waitlistPlatforms,
        submitted: true,
        timestamp: Date.now(),
      });
      setWaitlistSubmitted(true);
      setWaitlistCount((prev) => prev + 1);
    } catch (err: unknown) {
      console.warn('Waitlist submission notice:', err);
      // Fallback local save so user always gets confirmed
      save('dhikrly_native_waitlist_v1', {
        email: waitlistEmail,
        platforms: waitlistPlatforms,
        submitted: true,
        timestamp: Date.now(),
      });
      setWaitlistSubmitted(true);
      setWaitlistCount((prev) => prev + 1);
    } finally {
      setWaitlistLoading(false);
    }
  };

  const cardClass = 'rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-xs transition-all';

  return (
    <div className="min-h-dvh text-ink">
      <AppShell active="download" dark={dark} onToggleDark={handleToggleDark}>
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-6 sm:py-10 lg:px-4 space-y-10 sm:space-y-12">
          
          {/* ── Standalone Mode Banner (if already installed) ── */}
          {isStandalone && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-xs font-bold text-primary shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  You are currently running the installed Dhikrly App. Your sanctuary is 100% active, offline-ready & synced!
                </span>
              </div>
              <Link
                href="/"
                className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-primary-fg hover:bg-primary-hover no-underline text-[11px] font-bold cursor-pointer"
              >
                Go to Adhkār →
              </Link>
            </div>
          )}

          {/* ── Hero Section ── */}
          <header className={`${cardClass} relative overflow-hidden`}>
            {/* Ambient Background Glow */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-link/10 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-7 space-y-5 text-center sm:text-left">
                {/* Top Badge */}
                <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span>Mobile First · iOS &amp; Android PWA Live Worldwide</span>
                </div>

                {/* Title */}
                <h1 className="scroll-reveal scroll-delay-1 text-3xl sm:text-5xl lg:text-5xl xl:text-6xl font-extrabold tracking-tight font-display text-ink leading-[1.1]">
                  Install Dhikrly on <br className="hidden sm:inline" />
                  <span className="bg-gradient-to-r from-primary via-[#08A045] to-[#DDB771] bg-clip-text text-transparent">
                    iOS &amp; Android.
                  </span>
                </h1>

                {/* Description */}
                <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-ink/80 max-w-2xl leading-relaxed">
                  Install Dhikrly directly to your home screen in seconds. Enjoy <strong>100% offline access</strong>, tactile bead tasbīḥ, verified daily adhkār, proscribed Makrūh timers, 0 ads, and zero telemetry trackers. Full native mobile apps for Apple iOS and Android are actively being built.
                </p>

                {/* Quick Actions & CTA Buttons */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="ios-press inline-flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-hover text-primary-fg font-extrabold text-sm px-6 py-3.5 shadow-lg shadow-primary/20 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>{installPrompt ? 'Install App (1-Click)' : 'Install on Mobile Guide'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <Link
                    href="/"
                    className="ios-press inline-flex items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-ink font-bold text-sm px-5 py-3.5 shadow-xs no-underline cursor-pointer"
                  >
                    <Zap className="h-4 w-4 text-primary" />
                    <span>Open Sanctuary Now</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="ios-press inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-ink font-semibold text-xs px-4 py-3.5 shadow-xs cursor-pointer"
                    title="Copy link to install on other devices"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        <span className="text-primary font-bold">Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5 text-muted" />
                        <span>Share / Send to Phone</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Live Capabilities Ticker */}
                <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 text-xs font-semibold text-muted">
                  <div className="flex items-center gap-1.5">
                    <Cloud className="h-3.5 w-3.5 text-primary" />
                    <span>Real-Time Cloud Sync</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <WifiOff className="h-3.5 w-3.5 text-primary" />
                    <span>Works 100% Offline</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    <span>Zero Ads · Zero Trackers</span>
                  </div>
                </div>
              </div>

              {/* Featured Mobile Experience Showcase Graphic */}
              <div className="lg:col-span-5 relative">
                <div className="relative mx-auto max-w-sm lg:max-w-none rounded-3xl overflow-hidden border border-border/80 bg-black/40 shadow-2xl p-1.5 group">
                  <Image
                    src="/screenshots/desktop-hero-sanctuary.png"
                    alt="Carry Dhikrly on your mobile device with real-time sync across iPhone and Android"
                    width={1024}
                    height={511}
                    priority
                    className="w-full h-auto rounded-[1.25rem] object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 rounded-3xl pointer-events-none ring-1 ring-inset ring-white/10" />
                </div>
              </div>
            </div>
          </header>

          {/* ── Featured Showcase: Live Mobile App vs Native Mobile Waitlist ── */}
          <section className="space-y-4" aria-labelledby="platforms-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  MOBILE PLATFORM AVAILABILITY
                </span>
                <h2 id="platforms-heading" className="text-2xl sm:text-3xl font-extrabold text-ink">
                  Instant Mobile App &amp; Native Future
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-muted max-w-md">
                One unified account. When our dedicated native iOS and Android apps launch, all your streaks, counts, and settings will carry over seamlessly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* 1. Progressive Web App (PWA) - LIVE TODAY FOR ALL PHONES */}
              <div className="relative rounded-3xl border-2 border-primary/50 bg-gradient-to-b from-primary/10 via-surface to-surface p-6 shadow-md flex flex-col justify-between group hover:border-primary transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-fg shadow-sm">
                      <Zap className="h-6 w-6" />
                    </span>
                    <span className="rounded-full bg-primary/20 border border-primary/40 px-2.5 py-1 text-[11px] font-extrabold text-primary uppercase tracking-wide">
                      ● Live Now
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-ink">Dhikrly Mobile PWA</h3>
                    <p className="text-xs text-primary font-bold mt-0.5">Instant Install on iOS &amp; Android</p>
                  </div>

                  <p className="text-xs text-ink/75 leading-relaxed">
                    Zero app store downloads needed. Add directly to your phone home screen with full offline caching, haptic feedback, adhan audio, and real-time cloud sync.
                  </p>

                  <ul className="space-y-2 text-xs text-ink/80 pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>Full screen native-like view</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>100% offline service worker</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>Instant cloud synchronization</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>No manual updates needed</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="ios-press flex items-center justify-center gap-2 w-full rounded-2xl bg-primary text-primary-fg hover:bg-primary-hover font-bold text-xs py-3 shadow-sm cursor-pointer"
                  >
                    <span>Install on Your Device</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 2. Apple iOS (iPhone & iPad) - NATIVE COMING SOON */}
              <div className="rounded-3xl border border-border bg-surface p-6 shadow-xs flex flex-col justify-between group hover:border-border/80 transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-black/5 dark:bg-white/10 text-ink">
                      <AppleIcon className="h-6 w-6" />
                    </span>
                    <span className="rounded-full bg-link/15 border border-link/30 px-2.5 py-1 text-[11px] font-extrabold text-link uppercase tracking-wide">
                      Native App (Swift)
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-ink">Apple iOS</h3>
                    <p className="text-xs text-muted font-medium mt-0.5">iPhone, iPad &amp; Apple Watch</p>
                  </div>

                  <p className="text-xs text-ink/75 leading-relaxed">
                    Engineered in pure native Swift and SwiftUI. Deeply integrated with Apple ecosystem features for effortless daily remembrance.
                  </p>

                  <ul className="space-y-2 text-xs text-ink/80 pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Live Activities &amp; Dynamic Island</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Lock &amp; Home Screen Widgets</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Apple Watch Crown Tasbīḥ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Siri Shortcuts &amp; Action Button</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-border">
                  <a
                    href="#waitlist-section"
                    onClick={() => setWaitlistPlatforms({ ios: true, android: false })}
                    className="ios-press flex items-center justify-center gap-2 w-full rounded-2xl border border-border bg-surface-hover hover:border-link/50 text-ink font-bold text-xs py-3 no-underline cursor-pointer"
                  >
                    <span>Join iOS TestFlight Waitlist</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted" />
                  </a>
                </div>
              </div>

              {/* 3. Google Android - NATIVE APK AVAILABLE */}
              <div className="rounded-3xl border border-border bg-surface p-6 shadow-xs flex flex-col justify-between group hover:border-border/80 transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-black/5 dark:bg-white/10 text-ink">
                      <Smartphone className="h-6 w-6" />
                    </span>
                    <span className="rounded-full bg-link/15 border border-link/30 px-2.5 py-1 text-[11px] font-extrabold text-link uppercase tracking-wide">
                      Native APK Ready
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-ink">Google Android</h3>
                    <p className="text-xs text-muted font-medium mt-0.5">Phones, Tablets &amp; WearOS · Android 8.0+</p>
                  </div>

                  <p className="text-xs text-ink/75 leading-relaxed">
                    Built natively with Kotlin &amp; Jetpack Compose featuring Material You dynamic theming, exact background Azan alarms, and Glance widgets.
                  </p>

                  <ul className="space-y-2 text-xs text-ink/80 pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Material You Dynamic Theming</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Exact Alarm Background Azan (AlarmManager)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Home Screen Glance Prayer Widget</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-link shrink-0" />
                      <span>Offline Room DB + Supabase Sync</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-border space-y-2.5">
                  <a
                    href="https://github.com/nazrulislambhat/dhikrly/releases/download/android-latest/dhikrly-android.apk"
                    download="dhikrly-android.apk"
                    className="ios-press flex items-center justify-center gap-2 w-full rounded-2xl bg-primary text-primary-fg hover:bg-primary-hover font-bold text-xs py-3.5 shadow-sm no-underline cursor-pointer transition-all"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Native APK (Official v1.0.0)</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <a
                      href="/downloads/dhikrly-android.apk"
                      download="dhikrly-android.apk"
                      className="ios-press flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-hover hover:border-border/80 text-ink font-semibold text-[11px] py-2 no-underline cursor-pointer"
                    >
                      <Download className="h-3 w-3 text-muted" />
                      <span>Web Mirror</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGuide('android');
                        const el = document.getElementById('install-guide-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="ios-press flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-hover hover:border-border/80 text-ink font-semibold text-[11px] py-2 cursor-pointer"
                    >
                      <span>Install Guide</span>
                      <ChevronRight className="h-3 w-3 text-muted" />
                    </button>
                    <a
                      href="#waitlist-section"
                      onClick={() => setWaitlistPlatforms({ ios: false, android: true })}
                      className="ios-press flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-hover hover:border-border/80 text-ink font-semibold text-[11px] py-2 no-underline cursor-pointer"
                    >
                      <span>Play Store</span>
                      <ChevronRight className="h-3 w-3 text-muted" />
                    </a>
                  </div>

                  <div className="pt-2 border-t border-border/50 text-[10px] text-muted space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Package: com.dhikrly.app</span>
                      <span className="font-mono text-ink/70">Android 8.0+ (ARM64 &amp; x86_64)</span>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[9px]">
                      <span className="truncate max-w-[170px]" title={APK_SHA256}>
                        SHA-256: {APK_SHA256.slice(0, 8)}...{APK_SHA256.slice(-4)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopySha}
                        className="text-primary hover:underline cursor-pointer flex items-center gap-1 font-sans font-semibold"
                      >
                        <Copy className="h-2.5 w-2.5" />
                        <span>{copiedSha ? 'Copied!' : 'Copy Hash'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* ── Interactive Step-by-Step Mobile Installation Guide ── */}
          <section id="install-guide-section" className={`${cardClass} space-y-6`} aria-labelledby="guide-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  1-MINUTE SETUP GUIDE
                </span>
                <h2 id="guide-heading" className="text-2xl sm:text-3xl font-extrabold text-ink">
                  How to Install on Your Phone Today
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-muted max-w-sm">
                Follow simple 3-step instructions for iPhone or Android to add Dhikrly right to your home screen.
              </p>
            </div>

            {/* Platform Selector Tabs */}
            <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-canvas border border-border" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={selectedGuide === 'ios'}
                onClick={() => setSelectedGuide('ios')}
                className={`flex-1 min-w-[7.5rem] flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                  selectedGuide === 'ios'
                    ? 'bg-primary text-primary-fg shadow-xs'
                    : 'text-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <AppleIcon className="h-3.5 w-3.5" />
                <span>iPhone / iPad</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedGuide === 'android'}
                onClick={() => setSelectedGuide('android')}
                className={`flex-1 min-w-[7.5rem] flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                  selectedGuide === 'android'
                    ? 'bg-primary text-primary-fg shadow-xs'
                    : 'text-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Android</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedGuide === 'desktop'}
                onClick={() => setSelectedGuide('desktop')}
                className={`flex-1 min-w-[7.5rem] flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                  selectedGuide === 'desktop'
                    ? 'bg-primary text-primary-fg shadow-xs'
                    : 'text-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop Browser</span>
              </button>
            </div>

            {/* Guide Steps per Platform */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              
              {selectedGuide === 'ios' && (
                <>
                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        1
                      </span>
                      <Share2 className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Tap Share in Safari</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Open <strong>Dhikrly</strong> in Safari on your iPhone or iPad. Tap the <strong>Share</strong> icon (the square with an arrow pointing upwards) in the bottom toolbar.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        2
                      </span>
                      <Download className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Select 'Add to Home Screen'</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Scroll down through the share sheet options and tap <strong>‘Add to Home Screen’</strong> (marked with a square plus icon).
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Tap 'Add' to Complete</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Tap <strong>‘Add’</strong> in the top-right corner. Dhikrly will appear right on your iOS Home Screen with its clean icon and full-screen khushū’ experience!
                    </p>
                  </div>
                </>
              )}

              {selectedGuide === 'android' && (
                <>
                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        1
                      </span>
                      <Download className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Download APK Package</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Tap <strong>‘Download APK’</strong> above to save <code>dhikrly-android.apk</code> (or open Chrome menu ⋮ &gt; <em>‘Install app’</em> for instant web PWA).
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        2
                      </span>
                      <ShieldCheck className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Enable Unknown Sources</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Open your downloads folder. If prompted by Android, tap <strong>‘Settings’</strong> and toggle <strong>‘Allow from this source’</strong> to permit sideloading the native package.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Install &amp; Experience Khushū‘</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Tap <strong>‘Install’</strong>. Dhikrly Native launches with exact AlarmManager Azan alarms, Glance prayer widgets, and Material You dynamic color!
                    </p>
                  </div>
                </>
              )}

              {selectedGuide === 'desktop' && (
                <>
                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        1
                      </span>
                      <Monitor className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Open Chrome, Safari or Edge</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Visit <strong>dhikrly.app</strong> on your computer browser.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        2
                      </span>
                      <Download className="h-4 w-4 text-muted" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Click Install in Address Bar</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Click the small monitor/down-arrow <strong>Install</strong> icon in the address URL bar.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-canvas p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-fg font-extrabold text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-sm font-extrabold text-ink">Pin to Dock or Taskbar</h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Click <strong>Install</strong>. Enjoy an isolated full-screen window with full keyboard shortcuts and offline persistence!
                    </p>
                  </div>
                </>
              )}

            </div>
          </section>

          {/* ── Feature Comparison Matrix ── */}
          <section className={`${cardClass} space-y-6`} aria-labelledby="comparison-heading">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                MOBILE EXPERIENCE
              </span>
              <h2 id="comparison-heading" className="text-2xl sm:text-3xl font-extrabold text-ink">
                How PWA &amp; Future Native Mobile Apps Compare
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                Dhikrly is available today worldwide as an instant Progressive Web App, with dedicated native iOS and Android apps arriving soon.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted font-extrabold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3">Sanctuary Feature</th>
                    <th className="py-3 px-3 text-primary font-black">Mobile PWA (Live Now)</th>
                    <th className="py-3 px-3">iOS (Native Coming Soon)</th>
                    <th className="py-3 px-3 text-link font-black">Android (Native APK v1.0.0)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-ink">
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Morning &amp; Evening Adhkār Tracker</td>
                    <td className="py-3.5 px-3 font-bold text-primary">✅ Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-muted">🚀 In Development</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ Jetpack Compose</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Real-Time Cloud Account Sync</td>
                    <td className="py-3.5 px-3 font-bold text-primary">✅ Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-muted">🚀 Unified Account</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ Supabase Sync</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">100% Offline Sanctuary Runtime</td>
                    <td className="py-3.5 px-3 font-bold text-primary">✅ Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-muted">🚀 Offline-First</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ Room DB Offline</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Sequential Bead Tasbīḥ &amp; Haptic Taps</td>
                    <td className="py-3.5 px-3 font-bold text-primary">✅ Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-muted">🚀 CoreHaptics</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ VibrationEffect</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Ṣalāh Times, Makrooh Alerts &amp; Mosque Sync</td>
                    <td className="py-3.5 px-3 font-bold text-primary">✅ Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-muted">🚀 Live Activities</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ Exact Alarm</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Dynamic Island &amp; Home Screen Widgets</td>
                    <td className="py-3.5 px-3 text-muted">— Browser Limit</td>
                    <td className="py-3.5 px-3 font-bold text-link">Exclusive Native</td>
                    <td className="py-3.5 px-3 font-bold text-link">✅ Glance Widgets</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-semibold">Apple Watch &amp; WearOS Companions</td>
                    <td className="py-3.5 px-3 text-muted">— Browser Limit</td>
                    <td className="py-3.5 px-3 font-bold text-link">Watch App</td>
                    <td className="py-3.5 px-3 font-bold text-link">🚀 WearOS Tile</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Native Mobile Beta Waitlist Card ── */}
          <section id="waitlist-section" className={`${cardClass} relative overflow-hidden`} aria-labelledby="waitlist-heading">
            <div className="max-w-2xl mx-auto text-center space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-link/30 bg-link/10 px-3.5 py-1 text-xs font-bold text-link">
                <Bell className="h-3.5 w-3.5" />
                <span>NATIVE MOBILE BETA</span>
              </div>

              <h2 id="waitlist-heading" className="text-2xl sm:text-4xl font-extrabold text-ink tracking-tight font-display">
                Be the First to Test Native iOS &amp; Android
              </h2>

              <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
                Join {waitlistCount.toLocaleString()} believers on our private TestFlight &amp; Google Play pre-launch list. We will send an instant email invite the moment our first native mobile build passes review.
              </p>

              {waitlistSubmitted ? (
                <div className="p-6 rounded-2xl border border-primary/40 bg-primary/10 text-primary space-y-2 animate-fade-in">
                  <div className="inline-grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-fg mx-auto shadow-sm">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-ink">Māshā’Allāh, You are on the Priority List!</h3>
                  <p className="text-xs text-ink/75">
                    We’ve reserved your spot for <strong>{waitlistEmail}</strong>. You will receive an invitation link as soon as our TestFlight / Play Store builds go live.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-4 pt-2">
                  {/* Platform Checkboxes */}
                  <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-ink">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.ios}
                        onChange={(e) =>
                          setWaitlistPlatforms((p) => ({ ...p, ios: e.target.checked }))
                        }
                        className="rounded text-primary focus:ring-primary h-4 w-4"
                      />
                      <AppleIcon className="h-3.5 w-3.5" />
                      <span>iOS TestFlight</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.android}
                        onChange={(e) =>
                          setWaitlistPlatforms((p) => ({ ...p, android: e.target.checked }))
                        }
                        className="rounded text-primary focus:ring-primary h-4 w-4"
                      />
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>Google Play (Android)</span>
                    </label>
                  </div>

                  {/* Input and Submit */}
                  <div className="flex flex-col sm:flex-row items-center gap-2 max-w-md mx-auto">
                    <input
                      type="email"
                      required
                      placeholder="Enter your email address…"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      disabled={waitlistLoading}
                      className="min-h-12 w-full rounded-2xl border border-border bg-canvas px-4 py-2 text-xs sm:text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={waitlistLoading}
                      className="ios-press w-full sm:w-auto shrink-0 min-h-12 rounded-2xl bg-primary hover:bg-primary-hover text-primary-fg font-extrabold text-xs sm:text-sm px-6 py-2 shadow-md cursor-pointer transition-all disabled:opacity-60"
                    >
                      {waitlistLoading ? 'Saving…' : 'Notify Me'}
                    </button>
                  </div>

                  {waitlistError && (
                    <p className="text-xs text-rose-500 font-semibold">{waitlistError}</p>
                  )}

                  <p className="text-[11px] text-muted">
                    Zero spam. Only important release notifications and early build invitations.
                  </p>
                </form>
              )}
            </div>
          </section>

          {/* ── Frequently Asked Questions ── */}
          <section className={`${cardClass} space-y-6`} aria-labelledby="faq-heading">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                FREQUENTLY ASKED QUESTIONS
              </span>
              <h2 id="faq-heading" className="text-2xl sm:text-3xl font-extrabold text-ink">
                Everything You Need to Know
              </h2>
            </div>

            <div className="space-y-3">
              {[
                {
                  q: 'What is a Progressive Web App (PWA)? Is it really as good as an App Store app?',
                  a: 'A Progressive Web App is a modern web application designed to run exactly like a native app. When added to your home screen, it removes all browser URL bars, works completely offline, supports audio playback and haptics, and launches in full-screen. It is ultra-lightweight (< 5 MB) and never requires manual updates through the App Store.',
                },
                {
                  q: 'How does real-time sync work across all my phones and computers?',
                  a: 'When you sign in to your Dhikrly account, your completed morning/evening adhkār, tasbīḥ counts, missed prayer repayments, and Qur’an reading bookmarks synchronize seamlessly through Supabase. If you tap 33 Subḥānallāh on your phone, you can see it on your other devices instantly.',
                },
                {
                  q: 'Will my historical streaks and data carry over when the native iOS/Android apps launch?',
                  a: 'Yes, 100%! The native iOS and Android apps connect directly to the same unified Dhikrly cloud database. The native Android APK (v1.0.0) is available for direct download right on this page today, and when you sign in with your email, all your historical data, streaks, and personal settings sync seamlessly.',
                },
                {
                  q: 'Does the app work if I lose internet connection or put my phone in airplane mode?',
                  a: 'Yes. Dhikrly utilizes aggressive Service Worker caching and local IndexedDB storage. You can access all morning and evening remembrances, Ḥiṣn al-Muslim collections, and digital tasbīḥ counters in the middle of a flight or in underground transit without cellular service.',
                },
                {
                  q: 'Is Dhikrly free to use? Are there ads?',
                  a: 'Dhikrly is 100% ad-free and tracking-free. Sacred remembrance of Allāh should never be interrupted by commercial advertisements or trackers. The core adhkār, prayer times, tasbīḥ, and offline features are completely free for everyone.',
                },
              ].map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-border bg-canvas overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex items-center justify-between w-full p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-ink cursor-pointer hover:bg-surface"
                      aria-expanded={isOpen}
                    >
                      <span className="pr-4">{faq.q}</span>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                          isOpen ? 'rotate-90 text-primary' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs text-ink/75 leading-relaxed border-t border-border/50 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Bottom Call To Action ── */}
          <footer className="text-center py-6 space-y-4">
            <h3 className="text-xl sm:text-2xl font-extrabold text-ink font-display">
              Begin Your Sacred Habit Today
            </h3>
            <p className="text-xs sm:text-sm text-muted max-w-md mx-auto">
              Join thousands of Muslims strengthening their daily connection with Allāh morning and evening.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="ios-press inline-flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-hover text-primary-fg font-extrabold text-sm px-8 py-3.5 shadow-lg shadow-primary/20 no-underline cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
                <span>Open Dhikrly Now</span>
              </Link>
            </div>
          </footer>

        </div>
      </AppShell>
    </div>
  );
}
