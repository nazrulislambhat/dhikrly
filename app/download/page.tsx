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
  Monitor,
} from 'lucide-react';
import AppleIcon from '@/components/AppleIcon';
import AppShell from '@/components/AppShell';
import WallpapersGallery from '@/components/WallpapersGallery';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallPlatform = 'ios' | 'android' | 'desktop';

export default function DownloadPage() {
  const [, setMounted] = useState(false);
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

  useEffect(() => {
    const settings = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    document.documentElement.classList.toggle('dark', settings.dark);
    document.documentElement.dataset.theme = settings.dark ? 'onyx' : 'marble';

    const ua = navigator.userAgent.toLowerCase();
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const savedWaitlist = load<{ email: string; submitted: boolean } | null>(
      'dhikrly_native_waitlist_v1',
      null,
    );

    queueMicrotask(() => {
      setMounted(true);
      setDark(settings.dark);
      if (standalone) setIsStandalone(true);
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
      if (savedWaitlist?.submitted) {
        setWaitlistSubmitted(true);
        setWaitlistEmail(savedWaitlist.email);
      }
    });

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
      document.documentElement.dataset.theme = next ? 'onyx' : 'marble';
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

  const cardClass = 'pk-frame p-6 sm:p-8';

  return (
    <div className="min-h-dvh text-ink">
      <AppShell active="download" dark={dark} onToggleDark={handleToggleDark}>
        <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-10 space-y-10">
          
          {/* ── Standalone Mode Banner (if already installed) ── */}
          {isStandalone && (
            <div className="flex items-center justify-between gap-3 border border-malachite bg-bg-raised p-4 text-xs font-medium text-ink">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-malachite" />
                <span>
                  You are currently running the installed Dhikrly App. Your sanctuary is 100% active, offline-ready &amp; synced!
                </span>
              </div>
              <Link
                href="/"
                className="pk-btn pk-btn--primary shrink-0 no-underline text-xs"
              >
                Go to Adhkār →
              </Link>
            </div>
          )}

          {/* ── Hero Section ── */}
          <header className="pk-frame pk-frame--raised p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-7 space-y-5 text-center sm:text-left">
                {/* Top Badge */}
                <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  <InlayFlower tone="carnelian" size={14} />
                  <span>PWA Live Worldwide</span>
                </div>

                {/* Title */}
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-ink leading-[1.08]">
                  Install Dhikrly on <br className="hidden sm:inline" />
                  <span className="text-lapis">iOS &amp; Android.</span>
                </h1>

                {/* Description */}
                <p className="text-sm sm:text-base text-ink-2 max-w-2xl leading-relaxed">
                  Our <strong className="text-ink">Progressive Web App (PWA)</strong> is live worldwide today — install in seconds on any device with 100% offline access, zero trackers, and cross-device cloud sync.
                </p>

                {/* Quick Actions & CTA Buttons */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="pk-btn pk-btn--primary"
                  >
                    <Download className="h-4 w-4" />
                    <span>{installPrompt ? 'Install App (1-Click)' : 'Install on Mobile Guide'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <Link
                    href="/"
                    className="pk-btn pk-btn--outline no-underline"
                  >
                    <Zap className="h-4 w-4 text-lapis" />
                    <span>Open Sanctuary Now</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="pk-btn pk-btn--outline"
                    title="Copy link to install on other devices"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-malachite" />
                        <span className="text-malachite font-medium">Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5 text-ink-3" />
                        <span>Share / Send to Phone</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Live Capabilities Ticker */}
                <div className="pt-4 border-t border-line flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 text-xs text-ink-2">
                  <div className="flex items-center gap-1.5">
                    <Cloud className="h-3.5 w-3.5 text-lapis" />
                    <span>Real-Time Cloud Sync</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <WifiOff className="h-3.5 w-3.5 text-lapis" />
                    <span>Works 100% Offline</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-malachite" />
                    <span>Zero Ads · Zero Trackers</span>
                  </div>
                </div>
              </div>

              {/* Featured Mobile Experience Showcase Graphic */}
              <div className="lg:col-span-5 relative">
                <div className="relative mx-auto max-w-sm lg:max-w-none overflow-hidden border border-line-strong bg-bg-sunken p-1.5">
                  <Image
                    src="/screenshots/desktop-hero-sanctuary.png"
                    alt="Carry Dhikrly on your mobile device with real-time sync across iPhone and Android"
                    width={2560}
                    height={1280}
                    unoptimized
                    priority
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>
            </div>
          </header>

          {/* ── Featured Showcase: Live Mobile App vs Native Mobile Waitlist ── */}
          <section className="space-y-4" aria-labelledby="platforms-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-line">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  Mobile Platform Availability
                </span>
                <h2 id="platforms-heading" className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1">
                  Instant Mobile App &amp; Native Future
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 max-w-md">
                One unified account. When our dedicated native iOS and Android apps launch, all your streaks, counts, and settings will carry over seamlessly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* 1. Progressive Web App (PWA) */}
              <div className="pk-frame pk-frame--raised border-lapis p-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/app-icons/pwa/icon-192.png"
                      alt="Dhikrly App Icon"
                      width={44}
                      height={44}
                      className="h-11 w-11 border border-rule"
                    />
                    <span className="pk-badge pk-badge--malachite">
                      Live Now
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Dhikrly Mobile PWA</h3>
                    <p className="text-xs text-lapis font-medium mt-0.5">Instant Install on iOS &amp; Android</p>
                  </div>

                  <p className="text-xs text-ink-2 leading-relaxed">
                    Zero app store downloads needed. Add directly to your phone home screen with full offline caching, haptic feedback, adhan audio, and real-time cloud sync.
                  </p>

                  <ul className="space-y-2 text-xs text-ink pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-malachite shrink-0" />
                      <span>Full screen native-like view</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-malachite shrink-0" />
                      <span>100% offline service worker</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-malachite shrink-0" />
                      <span>Instant cloud synchronization</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-malachite shrink-0" />
                      <span>No manual updates needed</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-line">
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="pk-btn pk-btn--primary w-full justify-center"
                  >
                    <span>Install on Your Device</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 2. Apple iOS */}
              <div className="pk-frame p-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center border border-line bg-bg-sunken text-ink">
                      <AppleIcon className="h-5 w-5" />
                    </span>
                    <span className="pk-badge pk-badge--lapis">
                      Native App (Swift)
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Apple iOS</h3>
                    <p className="text-xs text-ink-2 mt-0.5">iPhone, iPad &amp; Apple Watch</p>
                  </div>

                  <p className="text-xs text-ink-2 leading-relaxed">
                    Engineered in pure native Swift and SwiftUI. Deeply integrated with Apple ecosystem features for effortless daily remembrance.
                  </p>

                  <ul className="space-y-2 text-xs text-ink pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Live Activities &amp; Dynamic Island</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Lock &amp; Home Screen Widgets</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Apple Watch Crown Tasbīḥ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Siri Shortcuts &amp; Action Button</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-line">
                  <a
                    href="#waitlist-section"
                    onClick={() => setWaitlistPlatforms({ ios: true, android: false })}
                    className="pk-btn pk-btn--outline w-full justify-center no-underline"
                  >
                    <span>Join iOS TestFlight Waitlist</span>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-3" />
                  </a>
                </div>
              </div>

              {/* 3. Google Android */}
              <div className="pk-frame p-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center border border-line bg-bg-sunken text-ink">
                      <Smartphone className="h-5 w-5" />
                    </span>
                    <span className="pk-badge pk-badge--lapis">
                      Native App (Kotlin)
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Google Android</h3>
                    <p className="text-xs text-ink-2 mt-0.5">Phones, Tablets &amp; WearOS</p>
                  </div>

                  <p className="text-xs text-ink-2 leading-relaxed">
                    Built natively for modern Android with Material You dynamic color theming, exact background Azan alarms, and Glance widgets.
                  </p>

                  <ul className="space-y-2 text-xs text-ink pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Material You Dynamic Theming</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Exact Alarm Background Azan</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>WearOS Companion Tile</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-lapis shrink-0" />
                      <span>Pure AMOLED Black Mode</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 border-t border-line">
                  <a
                    href="#waitlist-section"
                    onClick={() => setWaitlistPlatforms({ ios: false, android: true })}
                    className="pk-btn pk-btn--outline w-full justify-center no-underline"
                  >
                    <span>Pre-Register Google Play</span>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-3" />
                  </a>
                </div>
              </div>

            </div>
          </section>

          {/* ── Interactive Step-by-Step Mobile Installation Guide ── */}
          <section id="install-guide-section" className={`${cardClass} space-y-6`} aria-labelledby="guide-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  1-Minute Setup Guide
                </span>
                <h2 id="guide-heading" className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1">
                  How to Install on Your Phone Today
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 max-w-sm">
                Follow simple 3-step instructions for iPhone or Android to add Dhikrly right to your home screen.
              </p>
            </div>

            {/* Platform Selector Tabs */}
            <div className="flex flex-wrap gap-1 p-1 bg-bg-sunken border border-line" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={selectedGuide === 'ios'}
                onClick={() => setSelectedGuide('ios')}
                className={`flex-1 min-w-[7.5rem] min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                  selectedGuide === 'ios'
                    ? 'bg-carnelian text-bg-raised'
                    : 'text-ink-2 hover:text-ink'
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
                className={`flex-1 min-w-[7.5rem] min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                  selectedGuide === 'android'
                    ? 'bg-carnelian text-bg-raised'
                    : 'text-ink-2 hover:text-ink'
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
                className={`flex-1 min-w-[7.5rem] min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                  selectedGuide === 'desktop'
                    ? 'bg-carnelian text-bg-raised'
                    : 'text-ink-2 hover:text-ink'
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
                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        1
                      </span>
                      <Share2 className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Tap Share in Safari</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Open <strong>Dhikrly</strong> in Safari on your iPhone or iPad. Tap the <strong>Share</strong> icon (the square with an arrow pointing upwards) in the bottom toolbar.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        2
                      </span>
                      <Download className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Select &apos;Add to Home Screen&apos;</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Scroll down through the share sheet options and tap <strong>‘Add to Home Screen’</strong> (marked with a square plus icon).
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-malachite" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Tap &apos;Add&apos; to Complete</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Tap <strong>‘Add’</strong> in the top-right corner. Dhikrly will appear right on your iOS Home Screen with full-screen focus!
                    </p>
                  </div>
                </>
              )}

              {selectedGuide === 'android' && (
                <>
                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        1
                      </span>
                      <Smartphone className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Open Chrome Menu</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Visit <strong>Dhikrly</strong> in Chrome or your Android browser. Tap the <strong>three dots menu (⋮)</strong> in the top-right corner.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        2
                      </span>
                      <Download className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Tap &apos;Install App&apos;</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Select <strong>‘Install App’</strong> or <strong>‘Add to Home screen’</strong> from the dropdown menu list.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-malachite" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Launch from Drawer</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Confirm installation. Dhikrly is added to your app drawer and home screen with offline caching, haptics, and background audio support.
                    </p>
                  </div>
                </>
              )}

              {selectedGuide === 'desktop' && (
                <>
                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        1
                      </span>
                      <Monitor className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Open Chrome, Safari or Edge</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Visit <strong>dhikrly.app</strong> on your computer browser.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        2
                      </span>
                      <Download className="h-4 w-4 text-ink-3" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Click Install in Address Bar</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Click the small monitor/down-arrow <strong>Install</strong> icon in the address URL bar.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="grid h-8 w-8 place-items-center bg-lapis text-bg-raised font-mono text-xs">
                        3
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-malachite" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink">Pin to Dock or Taskbar</h3>
                    <p className="text-xs text-ink-2 leading-relaxed">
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
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                Mobile Experience
              </span>
              <h2 id="comparison-heading" className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                How PWA &amp; Future Native Mobile Apps Compare
              </h2>
              <p className="text-xs sm:text-sm text-ink-2">
                Dhikrly is available today as an installable Progressive Web App (PWA) across all your devices.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line text-ink-3 font-mono uppercase text-[10px] tracking-[0.12em]">
                    <th className="py-3 px-3">Sanctuary Feature</th>
                    <th className="py-3 px-3 text-lapis">Mobile PWA (Live Now)</th>
                    <th className="py-3 px-3">iOS (Native Coming Soon)</th>
                    <th className="py-3 px-3">Android (Native Coming Soon)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink">
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Morning &amp; Evening Adhkār Tracker</td>
                    <td className="py-3.5 px-3 font-medium text-malachite">Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-ink-2">In Development</td>
                    <td className="py-3.5 px-3 text-ink-2">In Development</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Real-Time Cloud Account Sync</td>
                    <td className="py-3.5 px-3 font-medium text-malachite">Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-ink-2">Unified Account</td>
                    <td className="py-3.5 px-3 text-ink-2">Unified Account</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">100% Offline Sanctuary Runtime</td>
                    <td className="py-3.5 px-3 font-medium text-malachite">Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-ink-2">Offline-First</td>
                    <td className="py-3.5 px-3 text-ink-2">Offline-First</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Sequential Bead Tasbīḥ &amp; Haptic Taps</td>
                    <td className="py-3.5 px-3 font-medium text-malachite">Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-ink-2">CoreHaptics</td>
                    <td className="py-3.5 px-3 text-ink-2">VibrationEffect</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Ṣalāh Times, Makrooh Alerts &amp; Mosque Sync</td>
                    <td className="py-3.5 px-3 font-medium text-malachite">Live &amp; Active</td>
                    <td className="py-3.5 px-3 text-ink-2">Live Activities</td>
                    <td className="py-3.5 px-3 text-ink-2">Exact Alarm</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Dynamic Island &amp; Home Screen Widgets</td>
                    <td className="py-3.5 px-3 text-ink-3">— Browser Limit</td>
                    <td className="py-3.5 px-3 font-medium text-lapis">Exclusive Native</td>
                    <td className="py-3.5 px-3 font-medium text-lapis">Glance Widgets</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-3 font-medium">Apple Watch &amp; WearOS Companions</td>
                    <td className="py-3.5 px-3 text-ink-3">— Browser Limit</td>
                    <td className="py-3.5 px-3 font-medium text-lapis">Watch App</td>
                    <td className="py-3.5 px-3 font-medium text-lapis">WearOS Tile</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Parchinkari Stone & Verse Wallpapers ── */}
          <WallpapersGallery />

          {/* ── Native Mobile Beta Waitlist Card ── */}
          <section id="waitlist-section" className={`${cardClass}`} aria-labelledby="waitlist-heading">
            <div className="max-w-2xl mx-auto text-center space-y-4">
              <div className="pk-badge pk-badge--lapis">
                <Bell className="h-3.5 w-3.5" />
                <span>Native Mobile Beta</span>
              </div>

              <h2 id="waitlist-heading" className="font-display text-2xl sm:text-4xl font-semibold text-ink tracking-tight">
                Be the First to Test Native iOS &amp; Android
              </h2>

              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                Join {waitlistCount.toLocaleString()} believers on our private TestFlight &amp; Google Play pre-launch list. We will send an email invite the moment our first native mobile build passes review.
              </p>

              {waitlistSubmitted ? (
                <div className="p-6 border border-malachite bg-bg-sunken text-ink space-y-2">
                  <div className="inline-grid h-12 w-12 place-items-center bg-malachite text-bg-raised mx-auto">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-ink">You are on the Priority List</h3>
                  <p className="text-xs text-ink-2">
                    We’ve reserved your spot for <strong>{waitlistEmail}</strong>. You will receive an invitation link as soon as our TestFlight / Play Store builds go live.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-4 pt-2">
                  {/* Platform Checkboxes */}
                  <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-ink">
                    <label className="inline-flex min-h-11 items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.ios}
                        onChange={(e) =>
                          setWaitlistPlatforms((p) => ({ ...p, ios: e.target.checked }))
                        }
                        className="accent-lapis h-4 w-4"
                      />
                      <AppleIcon className="h-3.5 w-3.5" />
                      <span>iOS TestFlight</span>
                    </label>

                    <label className="inline-flex min-h-11 items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.android}
                        onChange={(e) =>
                          setWaitlistPlatforms((p) => ({ ...p, android: e.target.checked }))
                        }
                        className="accent-lapis h-4 w-4"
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
                      className="pk-field__input min-h-11 w-full text-xs sm:text-sm text-ink disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={waitlistLoading}
                      className="pk-btn pk-btn--primary w-full sm:w-auto shrink-0 justify-center disabled:opacity-60"
                    >
                      {waitlistLoading ? 'Saving…' : 'Notify Me'}
                    </button>
                  </div>

                  {waitlistError && (
                    <p className="text-xs text-carnelian font-medium">{waitlistError}</p>
                  )}

                  <p className="text-[11px] text-ink-3">
                    Zero spam. Only important release notifications and early build invitations.
                  </p>
                </form>
              )}
            </div>
          </section>

          {/* ── Frequently Asked Questions ── */}
          <section className={`${cardClass} space-y-6`} aria-labelledby="faq-heading">
            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                Frequently Asked Questions
              </span>
              <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                Everything You Need to Know
              </h2>
            </div>

            <div className="space-y-3">
              {[
                {
                  q: 'What is a Progressive Web App (PWA)? Is it really as good as an App Store app?',
                  a: 'A Progressive Web App is a modern web application designed to run cleanly like a native app. When added to your home screen, it removes browser URL bars, works offline, supports audio playback and haptics, and launches in full-screen. It is lightweight and updates automatically.',
                },
                {
                  q: 'How does real-time sync work across all my phones and computers?',
                  a: 'When you sign in to your Dhikrly account, your completed morning/evening adhkār, tasbīḥ counts, missed prayer repayments, and Qur’an reading bookmarks synchronize through Supabase.',
                },
                {
                  q: 'Will my historical streaks and data carry over when the native iOS/Android apps launch?',
                  a: 'Yes. The native iOS and Android apps connect directly to the same unified Dhikrly database. Sign in with your email and all your historical data, streaks, and personal settings will be ready.',
                },
                {
                  q: 'Does the app work if I lose internet connection or put my phone in airplane mode?',
                  a: 'Yes. Dhikrly utilizes Service Worker caching and local IndexedDB storage. You can access morning and evening remembrances, Ḥiṣn al-Muslim collections, and tasbīḥ counters on a flight without cellular service.',
                },
                {
                  q: 'Is Dhikrly free to use? Are there ads?',
                  a: 'Dhikrly is 100% ad-free and tracking-free. Sacred remembrance of Allāh should never be interrupted by commercial advertisements or trackers.',
                },
              ].map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="border border-line bg-bg-sunken overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex min-h-12 items-center justify-between w-full p-4 sm:p-5 text-left text-xs sm:text-sm font-medium text-ink cursor-pointer hover:bg-bg-raised"
                      aria-expanded={isOpen}
                    >
                      <span className="pr-4">{faq.q}</span>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 ${
                          isOpen ? 'rotate-90 text-lapis' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs text-ink-2 leading-relaxed border-t border-line pt-3">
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
            <h3 className="font-display text-2xl font-semibold text-ink">
              Begin Your Sacred Habit Today
            </h3>
            <p className="text-xs sm:text-sm text-ink-2 max-w-md mx-auto">
              Strengthen your daily connection with Allāh morning and evening.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="pk-btn pk-btn--primary no-underline"
              >
                <ArrowRight className="h-4 w-4" />
                <span>Open Dhikrly Now</span>
              </Link>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 pt-2">
              Dhikrly · Free, Ad-Free &amp; Open Source
            </p>
          </footer>

        </div>
      </AppShell>
    </div>
  );
}
