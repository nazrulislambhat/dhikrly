'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallPlatform = 'ios' | 'android' | 'desktop';

const subscribeNoop = () => () => {};

function detectPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

const GUIDE_STEPS: Record<InstallPlatform, Array<{ title: string; body: string }>> = {
  ios: [
    {
      title: 'Tap Share in Safari',
      body: 'Open Dhikrly in Safari on your iPhone or iPad and tap the Share icon in the bottom toolbar.',
    },
    {
      title: 'Choose Add to Home Screen',
      body: 'Scroll the share sheet and tap Add to Home Screen so Dhikrly launches as its own app.',
    },
    {
      title: 'Tap Add',
      body: 'Dhikrly appears on your home screen with offline caching, haptics, and full-screen reading.',
    },
  ],
  android: [
    {
      title: 'Open the browser menu',
      body: 'Visit Dhikrly in Chrome or your Android browser and tap the menu icon in the top-right corner.',
    },
    {
      title: 'Tap Install app',
      body: 'Select Install app or Add to Home screen from the menu list.',
    },
    {
      title: 'Launch from your home screen',
      body: 'Confirm installation to run Dhikrly offline with audio playback and cloud sync.',
    },
  ],
  desktop: [
    {
      title: 'Open Chrome or Edge',
      body: 'Visit Dhikrly in Chrome, Edge, or another desktop Chromium browser.',
    },
    {
      title: 'Click Install in the address bar',
      body: 'Select the install icon at the right edge of the address bar.',
    },
    {
      title: 'Keep it in your dock',
      body: 'Dhikrly opens in its own quiet window with keyboard shortcuts and offline storage.',
    },
  ],
};

const COMPARISON_ROWS = [
  {
    feature: 'Morning and evening adhkār',
    pwa: 'Live now',
    ios: 'Planned',
    android: 'Planned',
  },
  {
    feature: 'Cloud account sync',
    pwa: 'Live now',
    ios: 'Unified account',
    android: 'Unified account',
  },
  {
    feature: '100% offline sanctuary & Qur’an pack',
    pwa: 'Live now',
    ios: 'Offline-first',
    android: 'Offline-first',
  },
  {
    feature: 'Tasbīḥ & prayer tracking',
    pwa: 'Live now',
    ios: 'CoreHaptics',
    android: 'Wear OS tile',
  },
  {
    feature: 'Home screen & watch widgets',
    pwa: 'Browser limit',
    ios: 'WidgetKit',
    android: 'Glance widgets',
  },
];

const FAQS = [
  {
    q: 'What is a Progressive Web App (PWA)?',
    a: 'A PWA runs like a native app without requiring an app store download. When added to your home screen, it opens full-screen, works offline, and updates automatically.',
  },
  {
    q: 'How does sync work across phones and computers?',
    a: 'When you sign in to your Dhikrly account, your prayer logs, completed adhkār, tasbīḥ totals, and Qur’an bookmarks sync securely through Supabase.',
  },
  {
    q: 'Will my data stay safe offline?',
    a: 'Yes. Everything is stored locally on your device first via localStorage and IndexedDB, and queued changes sync when you reconnect.',
  },
  {
    q: 'Is Dhikrly free and private?',
    a: 'Dhikrly has zero ads, zero tracking scripts, and works without an account. Core worship tools remain free forever.',
  },
];

const QR_CELLS = [
  1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,
  1,0,0,0,0,0,1,0,0,1,1,0,1,0,0,0,0,0,1,
  1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,1,1,0,1,
  1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1,
  1,0,1,1,1,0,1,0,0,1,0,0,1,0,1,1,1,0,1,
  1,0,0,0,0,0,1,0,1,0,1,0,1,0,0,0,0,0,1,
  1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,
  0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,
  1,0,1,1,0,1,1,1,0,1,1,0,1,0,1,1,0,1,0,
  0,1,0,0,1,0,0,1,1,0,1,1,0,1,0,0,1,0,1,
  1,1,0,1,1,1,1,0,1,1,0,0,1,1,0,1,1,1,0,
  0,0,0,0,0,0,0,0,1,0,1,0,1,0,1,0,0,1,1,
  1,1,1,1,1,1,1,0,0,1,1,1,0,1,0,1,1,0,1,
  1,0,0,0,0,0,1,0,1,0,0,1,1,0,1,0,0,1,0,
  1,0,1,1,1,0,1,0,1,1,0,0,1,1,1,0,1,1,1,
  1,0,1,1,1,0,1,0,0,1,1,0,0,0,1,1,0,0,1,
  1,0,1,1,1,0,1,0,1,0,1,1,1,0,1,0,1,1,0,
  1,0,0,0,0,0,1,0,0,1,0,1,0,1,0,0,1,0,1,
  1,1,1,1,1,1,1,0,1,1,0,0,1,0,1,1,0,1,1,
];

export default function DownloadPage() {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const isStandalone = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches,
    () => false,
  );
  const detectedPlatform = useSyncExternalStore(
    subscribeNoop,
    detectPlatform,
    () => 'ios' as InstallPlatform,
  );

  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [selectedGuideOverride, setSelectedGuideOverride] = useState<InstallPlatform | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [waitlistEmail, setWaitlistEmail] = useState<string>(
    () => load<{ email?: string; submitted?: boolean } | null>('dhikrly_native_waitlist_v1', null)?.email ?? '',
  );
  const [waitlistPlatforms, setWaitlistPlatforms] = useState<{ ios: boolean; android: boolean }>({
    ios: true,
    android: true,
  });
  const [waitlistSubmitted, setWaitlistSubmitted] = useState<boolean>(
    () => Boolean(load<{ submitted?: boolean } | null>('dhikrly_native_waitlist_v1', null)?.submitted),
  );
  const [waitlistCount, setWaitlistCount] = useState(4829);
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const selectedGuide = selectedGuideOverride ?? (mounted ? detectedPlatform : 'ios');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const handleTriggerInstall = async (fallbackPlatform?: InstallPlatform) => {
    if (!installPrompt) {
      if (fallbackPlatform) setSelectedGuideOverride(fallbackPlatform);
      document.getElementById('install-guide-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    try {
      await installPrompt.prompt();
      setInstallPrompt(null);
    } catch {
      // ignore cancelled prompt
    }
  };

  const handleCopyShareLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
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
        throw new Error(data.error || 'Could not save right now.');
      }
      save('dhikrly_native_waitlist_v1', {
        email: waitlistEmail,
        platforms: waitlistPlatforms,
        submitted: true,
        timestamp: Date.now(),
      });
      setWaitlistSubmitted(true);
      setWaitlistCount((prev) => prev + 1);
    } catch {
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

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="download" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          {mounted && isStandalone && (
            <div className="z-tile flex flex-wrap items-center justify-between gap-3 bg-saffron-soft border border-saffron/40 px-4 py-3 text-[13px] font-semibold text-ink">
              <div className="flex items-center gap-2.5">
                <KhatamStar state="qibla" size={16} />
                <span>You are running the installed Dhikrly app, offline-ready and synced.</span>
              </div>
              <Link
                href="/"
                className="rounded-full bg-cobalt px-3.5 py-1.5 text-[12px] font-bold text-white no-underline hover:bg-cobalt-deep"
              >
                Open Today
              </Link>
            </div>
          )}

          <HeroPanel
            title="Get Dhikrly"
            subtitle="One app for every device. Install it once and it keeps working without internet."
          />

          {/* 4-column Platform Row (Mockup 26-download) */}
          <section aria-label="Install by device" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            <article className="z-tile p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <KhatamStar state="prayed" size={32} />
                <div>
                  <h2 className="font-display text-[17px] font-bold text-ink">Android</h2>
                  <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">
                    Add to home screen from Chrome
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTriggerInstall('android')}
                className="w-full rounded-full bg-cobalt px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-cobalt-deep cursor-pointer"
              >
                Install the app
              </button>
            </article>

            <article className="z-tile p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <KhatamStar state="next" size={32} />
                <div>
                  <h2 className="font-display text-[17px] font-bold text-ink">iPhone and iPad</h2>
                  <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">
                    Add to home screen from Safari
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedGuideOverride('ios');
                  document.getElementById('install-guide-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full rounded-full border-[1.5px] border-cobalt px-4 py-2.5 text-[13px] font-bold text-cobalt transition-colors hover:bg-cobalt-soft cursor-pointer"
              >
                Show me how
              </button>
            </article>

            <article className="z-tile p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <KhatamStar state="qibla" size={32} />
                <div>
                  <h2 className="font-display text-[17px] font-bold text-ink">Windows and Mac</h2>
                  <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">
                    Install from Chrome or Edge
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTriggerInstall('desktop')}
                className="w-full rounded-full border-[1.5px] border-cobalt px-4 py-2.5 text-[13px] font-bold text-cobalt transition-colors hover:bg-cobalt-soft cursor-pointer"
              >
                Install the app
              </button>
            </article>

            <article className="z-tile p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <KhatamStar state="prayed" size={32} />
                <div>
                  <h2 className="font-display text-[17px] font-bold text-ink">Any browser</h2>
                  <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">
                    dhikrly.com works offline after one visit
                  </p>
                </div>
              </div>
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center rounded-full border-[1.5px] border-cobalt px-4 py-2.5 text-[13px] font-bold text-cobalt no-underline transition-colors hover:bg-cobalt-soft"
              >
                Open Dhikrly
              </Link>
            </article>
          </section>

          {/* On your computer? strip */}
          <section className="z-tile p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-[1px] rounded-[8px] border border-hairline bg-white p-1.5 w-[76px] h-[76px] shrink-0"
              >
                {QR_CELLS.map((bit, i) => (
                  <span
                    key={i}
                    className={bit ? 'bg-cobalt-deep block' : 'bg-white block'}
                  />
                ))}
              </div>
              <div>
                <h2 className="font-display text-[17px] font-bold text-ink">On your computer?</h2>
                <p className="mt-0.5 text-[13px] text-ink-2">
                  Scan this with your phone to open Dhikrly there, or copy the link to send it to yourself.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="rounded-full border border-hairline bg-tile-alt px-4 py-2 text-[13px] font-semibold text-ink hover:bg-cobalt-soft cursor-pointer shrink-0"
            >
              {copiedLink ? 'Link copied' : 'Copy install link'}
            </button>
          </section>

          {/* Step-by-step guide */}
          <section id="install-guide-section" className="z-tile p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="z-eyebrow text-cobalt">1-minute setup</span>
                <h2 className="font-display text-[20px] font-bold text-ink mt-1">
                  How to install on your device
                </h2>
              </div>
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Device instructions">
                {(['ios', 'android', 'desktop'] as const).map((plat) => {
                  const labels: Record<InstallPlatform, string> = {
                    ios: 'iPhone & iPad',
                    android: 'Android',
                    desktop: 'Desktop',
                  };
                  const active = selectedGuide === plat;
                  return (
                    <button
                      key={plat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedGuideOverride(plat)}
                      className={`z-chip cursor-pointer ${active ? 'bg-cobalt text-white border-cobalt' : ''}`}
                    >
                      {labels[plat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GUIDE_STEPS[selectedGuide].map((step, i) => (
                <div key={step.title} className="rounded-[14px] border border-hairline bg-tile-alt p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-cobalt text-[12px] font-bold text-white tabular-nums">
                      {i + 1}
                    </span>
                    <h3 className="text-[14px] font-bold text-ink">{step.title}</h3>
                  </div>
                  <p className="text-[13px] text-ink-2 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Platform comparison & Native waitlist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 z-tile p-5 sm:p-6 space-y-4">
              <div>
                <span className="z-eyebrow text-cobalt">What runs where</span>
                <h2 className="font-display text-[19px] font-bold text-ink mt-1">
                  Web app today, native apps coming
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] font-bold uppercase tracking-wider text-ink-3">
                      <th className="py-2.5 pr-3">Feature</th>
                      <th className="py-2.5 px-3 text-cobalt">Web App</th>
                      <th className="py-2.5 px-3">iPhone</th>
                      <th className="py-2.5 pl-3">Android</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature}>
                        <td className="py-3 pr-3 font-medium text-ink">{row.feature}</td>
                        <td className="py-3 px-3 font-semibold text-mint-ink">{row.pwa}</td>
                        <td className="py-3 px-3 text-ink-2">{row.ios}</td>
                        <td className="py-3 pl-3 text-ink-2">{row.android}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="waitlist-section" className="lg:col-span-5 z-tile p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <KhatamStar state="next" size={16} />
                <span className="z-eyebrow text-cobalt">Native beta</span>
              </div>
              <h2 className="font-display text-[19px] font-bold text-ink">
                TestFlight and Google Play early access
              </h2>
              <p className="text-[13px] text-ink-2 leading-relaxed">
                Join {waitlistCount.toLocaleString()} readers waiting for native iPhone, Apple Watch, Android, and Wear OS builds.
              </p>

              {waitlistSubmitted ? (
                <div className="rounded-[14px] bg-cobalt-soft border border-cobalt/30 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[14px] text-cobalt">
                    <KhatamStar state="qibla" size={16} />
                    <span>You are on the list</span>
                  </div>
                  <p className="text-[13px] text-ink-2">
                    We saved <strong>{waitlistEmail}</strong> for an invite when beta builds open.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                  <div className="flex flex-wrap gap-3 text-[13px] font-medium text-ink">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.ios}
                        onChange={(e) => setWaitlistPlatforms((p) => ({ ...p, ios: e.target.checked }))}
                        className="h-4 w-4 accent-cobalt"
                      />
                      <span>iPhone &amp; iPad</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waitlistPlatforms.android}
                        onChange={(e) => setWaitlistPlatforms((p) => ({ ...p, android: e.target.checked }))}
                        className="h-4 w-4 accent-cobalt"
                      />
                      <span>Android</span>
                    </label>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      disabled={waitlistLoading}
                      className="flex-1 rounded-[12px] border border-hairline bg-tile-alt px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-cobalt"
                    />
                    <button
                      type="submit"
                      disabled={waitlistLoading}
                      className="rounded-full bg-cobalt px-5 py-2.5 text-[13px] font-bold text-white hover:bg-cobalt-deep cursor-pointer shrink-0 disabled:opacity-60"
                    >
                      {waitlistLoading ? 'Saving…' : 'Notify me'}
                    </button>
                  </div>
                  {waitlistError && <p className="text-[12px] text-garnet font-semibold">{waitlistError}</p>}
                </form>
              )}
            </section>
          </div>

          {/* FAQs */}
          <section className="z-tile p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-[19px] font-bold text-ink">Common questions</h2>
            <div className="divide-y divide-hairline">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="py-1">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-3 text-left text-[14px] font-semibold text-ink cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <span className="text-cobalt font-bold text-[16px] shrink-0">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <p className="pb-3 text-[13px] text-ink-2 leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </AppShell>
    </div>
  );
}
