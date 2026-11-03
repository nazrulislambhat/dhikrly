'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Cloud,
  Coffee,
  Crown,
  Headphones,
  HeartHandshake,
  HelpCircle,
  Layers,
  LineChart,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface ProFeature {
  id: string;
  category: 'ai' | 'sync' | 'audio' | 'analytics' | 'zakat' | 'community';
  title: string;
  tagline: string;
  stage: string;
  stageType: 'dev' | 'design' | 'testing' | 'vetting' | 'ready';
  icon: React.ElementType;
  description: string;
  highlights: string[];
  specs: string;
}

const PRO_FEATURES: ProFeature[] = [
  {
    id: 'ai_hifdh',
    category: 'ai',
    title: 'AI Quran Memorization & Hifdh Coach',
    tagline: 'Real-time voice listening checks recitation lapses, hides verses, and builds retention.',
    stage: 'In Development · Free for All',
    stageType: 'dev',
    icon: Mic,
    description:
      'A personal Quran memorization companion that listens through your microphone as you recite. It tracks your pace, identifies hesitation or missed words, and provides gentle instant correction without interrupting your rhythm.',
    highlights: [
      '“Mist Mode” (Tadrij): Ayahs smoothly fade out as you recite from heart, challenging memory retention.',
      'Syllable & word-level voice alignment powered by lightweight on-device speech models.',
      'Spaced Repetition System (SRS): Automatically schedules review for your weakest juz and surahs.',
      'Tajweed hesitation heatmaps showing where your recitation pauses or stumbles.',
    ],
    specs: 'Whisper / Vosk Arabic speech models · Zero recording retention · Private & encrypted',
  },
  {
    id: 'cloud_sync',
    category: 'sync',
    title: 'End-to-End Encrypted Cloud Sync',
    tagline: 'Zero-knowledge AES-256 sync across iPhone, Android, iPad, and desktop.',
    stage: 'Active Architecture',
    stageType: 'design',
    icon: Cloud,
    description:
      'Seamless multi-device synchronization built on zero-knowledge encryption principles. Your daily prayer logs, custom duas, notes, and reading bookmarks stay up to date everywhere you pray.',
    highlights: [
      'Zero-knowledge encryption: Your spiritual logs and duas are encrypted with your key before leaving your device.',
      'Conflict-free offline resolution: Log prayers offline on a flight and sync seamlessly when you land.',
      'Automated daily encrypted cloud snapshots with 1-click JSON restoration.',
      'Cross-platform support: PWA, iOS Safari, Android Chrome, and Desktop.',
    ],
    specs: 'AES-256-GCM client encryption · Supabase secure row-level storage · CRDT conflict resolution',
  },
  {
    id: 'studio_soundscapes',
    category: 'audio',
    title: 'Studio Ambient Soundscape & Reciter Mixer',
    tagline: 'Multi-track studio mixer blending Makkah rain, Madinah winds, and high-bitrate reciter stems.',
    stage: 'Active Feature',
    stageType: 'testing',
    icon: Headphones,
    description:
      'Immersive acoustic environments designed for deep contemplation (Tadabbur), Quran reading, and late-night Tahajjud focus. Mix and layer organic Haramayn field recordings with your favourite reciters.',
    highlights: [
      'Multi-channel studio faders: Independently balance reciter audio, Haramayn ambiance, and gentle rain.',
      'Authentic field captures: Night breeze in Masjid an-Nabawi, Makkah rainfall, and morning birds of Quba.',
      'Binaural focus frequencies calibrated for distraction-free memorization sessions.',
      'Native lock-screen media integration with background playback.',
    ],
    specs: 'Lossless 320kbps audio stems · Web Audio API DSP multi-bus engine · Zero-latency loop points',
  },
  {
    id: 'spiritual_analytics',
    category: 'analytics',
    title: 'Spiritual Analytics & Annual Soul Report',
    tagline: 'Deep consistency analytics, Fajr trends, and shareable Islamic reflections.',
    stage: 'Active Feature',
    stageType: 'design',
    icon: LineChart,
    description:
      'Meaningful, non-judgmental spiritual reflections that help you visualize your progress, celebrate consistency, and identify windows where your practice needs gentle revival.',
    highlights: [
      'Annual Dhikrly Reflections: A beautifully designed summary of completed khatmahs, salawat, and prayers.',
      'Fajr & Tahajjud Punctuality Index: Track wake-up consistency relative to local dawn times.',
      'Weekly Spiritual Balance: Holistic balance between Salah, Quran, morning/evening adhkār, and charity.',
      'Exportable high-resolution cards for sharing milestones with family.',
    ],
    specs: 'Private local aggregation · No ad tracking or third-party telemetry · SVG card export',
  },
  {
    id: 'zakat_screener',
    category: 'zakat',
    title: 'Equity, Crypto & 401(k) Zakat Screener',
    tagline: 'Automated AAOIFI Shariah screening, dividend purification, and modern asset zakat.',
    stage: 'AAOIFI Standard Vetted',
    stageType: 'vetting',
    icon: Scale,
    description:
      'Modern wealth spans ETFs, employer 401(k)s, mutual funds, and crypto tokens. Dhikrly automates the mathematics of zakat on non-traditional assets according to established fiqh standards.',
    highlights: [
      'AAOIFI Standard No. 35 compliant screening for equities, index funds, and REITs.',
      'Automated Dividend Purification: Calculates non-permissible revenue percentages to purify with charity.',
      '401(k) and Pension Net-Asset valuation with liquidity and vested-balance adjustments.',
      'Crypto classification: Differentiates staking yields, long-term holdings, and trading inventory.',
    ],
    specs: 'AAOIFI Standard 35 · Gold/Silver live market oracle · Complete offline computation mode',
  },
  {
    id: 'family_circles',
    category: 'community',
    title: 'Family & Halāqah Khatmah Circles',
    tagline: 'Private circles to complete Ramadan khatmahs together and share encouragement.',
    stage: 'In Development',
    stageType: 'design',
    icon: Users,
    description:
      'A private, noise-free space for your family, study halaqah, or close friends to unite around worship. Coordinate 30-Juz khatmahs during Ramadan and celebrate spiritual milestones.',
    highlights: [
      'Interactive 30-Juz Ramadan & Dhul Hijjah Khatmah board where family members claim and read parts.',
      'Quiet encouragement nudges without toxic leaderboards or vanity metrics.',
      'Private end-to-end encrypted circle tokens: No public directories or discoverability.',
    ],
    specs: 'Zero ads · Private invitation codes · No algorithmic feeds',
  },
  {
    id: 'student_waqf',
    category: 'community',
    title: '100% Free Waqf for the Ummah (Sadaqah Jariyah)',
    tagline: 'Every feature is gifted unconditionally to all seekers of knowledge worldwide.',
    stage: 'Active Waqf',
    stageType: 'ready',
    icon: HeartHandshake,
    description:
      'Dhikrly operates as continuous charity (Sadaqah Jariyah). There are zero paywalls, zero subscriptions, and zero advertisements. Every believer has full access to every companion tool.',
    highlights: [
      '100% Free Access: No credit card or subscription required ever.',
      'Open to students, madrasas, and communities worldwide with zero financial barrier.',
      'Continuous Sadaqah Jariyah: Built solely for the pleasure of Allah.',
      'Supported by voluntary patron donations and sincere prayers.',
    ],
    specs: 'Community supported · Zero corporate sponsors · Zero ads',
  },
];

const FAQS = [
  {
    q: 'Is Dhikrly really 100% free with zero paywalls?',
    a: 'Yes, absolutely. Every single feature in Dhikrly — including AI Quran Voice & Hifdh coaching, encrypted cloud sync, Haramayn studio audio soundscapes, spiritual habit analytics, and AAOIFI Zakat screening — is completely free for all Muslims worldwide.',
  },
  {
    q: 'How is Dhikrly funded and why do you ask for donations?',
    a: 'We work on donations. Currently, we are paying out of our own pocket for everything — cloud server hosting, GPU inference for AI Quran voice coaching, audio streaming CDNs, and real-time database sync. It would be much easier if community members donate to help cover these ongoing infrastructure bills.',
  },
  {
    q: 'Will Dhikrly ever introduce a subscription model?',
    a: 'Our primary goal is to keep Dhikrly 100% free forever for the entire Ummah. Community donations directly prevent us from having to put up a subscription modal. If server bills grow beyond what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model, but your donations today prevent that from ever happening.',
  },
  {
    q: 'Will Dhikrly ever display advertisements?',
    a: 'Never. Dhikrly will never display third-party ads, trackers, or commercial banners. Your sacred worship and contemplation will remain pure, undisturbed, and privacy-respecting forever.',
  },
  {
    q: 'How can I support Dhikrly?',
    a: 'If you are able, donating on Buy Me a Coffee (https://buymeacoffee.com/nazrulislambhat) directly covers our server and GPU bills. If you cannot donate financially, your sincere du’ā for our team and families in Sujud or Tahajjud is priceless to us, as is sharing Dhikrly with your loved ones.',
  },
];

export default function DhikrlyProPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);

  /* ── Dark mode persistence & HTML class toggle ── */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    const existing = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark: false,
      sound: true,
    });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  const filteredFeatures = PRO_FEATURES.filter((f) => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'ai') return f.category === 'ai';
    if (activeCategory === 'sync') return f.category === 'sync';
    if (activeCategory === 'audio') return f.category === 'audio';
    if (activeCategory === 'finance') return f.category === 'zakat';
    if (activeCategory === 'community') return f.category === 'community';
    return true;
  });

  return (
    <div className="min-h-dvh text-[var(--app-ink)] overflow-x-hidden">
      <AppShell active="pro" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10 min-w-0">
          {/* Header */}
          <header className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-teal-950/20 to-transparent p-4 sm:p-10 text-center sm:text-left min-w-0">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 min-w-0">
              <div className="space-y-3 max-w-2xl min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span className="truncate">DHIKRLY KHIDMAH · 100% FREE WAQF</span>
                </div>

                <h1 className="text-2xl sm:text-5xl font-black tracking-tight text-[var(--app-ink)] font-serif break-words">
                  Elevate Your <span className="text-emerald-600 dark:text-emerald-400 font-sans">Spiritual Journey</span>
                </h1>

                <p className="text-xs sm:text-base text-[var(--app-muted)] leading-relaxed break-words">
                  100% free, sustainable, ad-free Islamic software. AI Quran memorization coaching, encrypted multi-device sync, studio Haramayn soundscapes, and spiritual analytics — open to the entire Ummah with zero paywalls.
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 pt-2 w-full">
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 px-4 py-3 text-xs font-black text-white shadow-lg shadow-emerald-900/15 hover:brightness-110 active:scale-95 transition-all text-center cursor-pointer"
                  >
                    <Crown className="h-4 w-4 shrink-0" />
                    <span>Explore Unlocked Sanctuary</span>
                  </button>

                  <Link
                    href="/pipeline"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] px-4 py-3 text-xs font-bold text-[var(--app-ink)] hover:border-emerald-500/40 transition-colors no-underline text-center"
                  >
                    <Layers className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Engineering Pipeline</span>
                    <ArrowRight className="h-3 w-3 shrink-0" />
                  </Link>

                  <a
                    href="https://buymeacoffee.com/nazrulislambhat"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-500/40 bg-[#FFDD00]/25 px-4 py-3 text-xs font-bold text-amber-950 dark:bg-amber-400/20 dark:text-amber-200 hover:bg-[#FFDD00]/40 transition-colors shadow-xs no-underline text-center"
                  >
                    <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Support Dhikrly</span>
                  </a>
                </div>
              </div>

              {/* Status Badge Box */}
              <div className="rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-5 shadow-sm text-center sm:text-right shrink-0 w-full sm:w-auto sm:min-w-[220px] space-y-2">
                <div className="flex items-center justify-center sm:justify-end gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>Free Waqf</span>
                </div>
                <p className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-300">
                  100% Unlocked
                </p>
                <p className="text-xs text-[var(--app-muted)]">Zero Ads · Zero Subscriptions</p>
                <div className="pt-2 border-t border-[var(--app-line)] text-[11px] text-[var(--app-muted)]">
                  Active for Every Believer
                </div>
              </div>
            </div>
          </header>

          {/* Halal Khidmah Covenant */}
          <section className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-7 relative overflow-hidden min-w-0">
            <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 min-w-0">
              <span className="grid h-11 w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-md">
                <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    The Dhikrly Khidmah Covenant
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    Unbreakable Promise
                  </span>
                </div>
                <h2 className="text-base sm:text-xl font-bold text-[var(--app-ink)] break-words">
                  Every Feature is 100% Free Forever. Zero Ads. Zero Tracking.
                </h2>
                <p className="text-xs sm:text-sm text-[var(--app-muted)] leading-relaxed break-words">
                  No Muslim should ever have their prayer times, Qibla direction, Quran recitation, or spiritual reflection gated behind paywalls or disrupted by commercials. Dhikrly is operated purely as Waqf and Sadaqah Jariyah for the sake of Allah.
                </p>
              </div>
            </div>
          </section>

          {/* We Work on Donations: The Out-of-Pocket Sustainability Model */}
          <section className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-amber-950/5 to-transparent p-4 sm:p-8 space-y-5 min-w-0">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/20 px-3 py-0.5 text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
                  <span>Sustained by Community Donations</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-[var(--app-ink)] font-serif">
                  We Work on Donations & Pay Out of Pocket
                </h2>
                <p className="text-xs sm:text-sm text-[var(--app-muted)] leading-relaxed">
                  We are paying out of our own pocket for everything — high-memory GPU inference for Quran voice coaching, encrypted database replication, high-bitrate Haramayn soundscape CDNs, and edge servers.
                </p>
                <p className="text-xs sm:text-sm text-[var(--app-muted)] leading-relaxed">
                  <strong>It would be much easier if you donate.</strong> Your contributions directly prevent us from having to put up a subscription modal. We want everything to stay 100% free forever for all believers. If server bills outpace what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model, but your donations right now keep that from ever happening.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
                <a
                  href="https://buymeacoffee.com/nazrulislambhat"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-500/50 bg-[#FFDD00] hover:bg-[#ffe533] px-5 py-3 text-xs font-black text-stone-950 shadow-md transition-all active:scale-95 no-underline"
                >
                  <Coffee className="h-4 w-4 text-stone-900 shrink-0" />
                  <span>Support on Buy Me a Coffee</span>
                </a>

                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] px-4 py-3 text-xs font-bold text-[var(--app-ink)] hover:border-amber-500/40 transition-colors cursor-pointer"
                >
                  <span>Read Sustainability Story</span>
                </button>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section className="space-y-5 min-w-0" aria-labelledby="pro-features-title">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0">
              <div className="min-w-0">
                <h2 id="pro-features-title" className="text-xl sm:text-2xl font-black tracking-tight">
                  Dhikrly Features & Capabilities
                </h2>
                <p className="text-xs text-[var(--app-muted)] mt-0.5">
                  Explore each unlocked feature built to strengthen your daily spiritual connection.
                </p>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 p-1 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] text-xs font-bold overflow-x-auto max-w-full pb-1.5 sm:pb-1">
                {[
                  { id: 'all', label: 'All Features (7)' },
                  { id: 'ai', label: 'AI & Hifdh' },
                  { id: 'sync', label: 'Cloud Sync' },
                  { id: 'audio', label: 'Soundscapes' },
                  { id: 'finance', label: 'Zakat & Waqf' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      activeCategory === tab.id
                        ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-xs'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:gap-6 md:grid-cols-2 min-w-0">
              {filteredFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.id}
                    className="flex flex-col justify-between rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-6 shadow-sm hover:border-emerald-500/40 transition-all group min-w-0 overflow-hidden"
                  >
                    <div className="space-y-4 min-w-0">
                      {/* Card Header */}
                      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2.5 min-w-0">
                        <span className="grid h-11 w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
                          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                        </span>
                        <div className="text-left sm:text-right max-w-full">
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 max-w-full">
                            <Clock3 className="h-3 w-3 shrink-0" />
                            <span className="break-words">{feature.stage}</span>
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-[var(--app-ink)] leading-snug break-words">
                          {feature.title}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 break-words">
                          {feature.tagline}
                        </p>
                      </div>

                      <p className="text-xs text-[var(--app-muted)] leading-relaxed break-words">
                        {feature.description}
                      </p>

                      {/* Feature Highlights */}
                      <div className="space-y-2 pt-2 border-t border-[var(--app-line)] min-w-0">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                          Capabilities
                        </p>
                        <ul className="space-y-1.5 text-xs text-[var(--app-ink)]">
                          {feature.highlights.map((h, i) => (
                            <li key={i} className="flex items-start gap-2 min-w-0">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                              <span className="text-[11px] leading-tight break-words min-w-0 flex-1">{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[var(--app-line)] flex items-center justify-between text-[10px] text-[var(--app-muted)] min-w-0 gap-2">
                      <span className="truncate min-w-0 flex-1">{feature.specs}</span>
                      <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="font-bold text-emerald-800 dark:text-emerald-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Details &rarr;
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Architecture Redirect Banner */}
          <section className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 min-w-0">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Layers className="h-4 w-4 shrink-0" />
                <span>Engineering & Mobile Pipeline</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--app-ink)] break-words">
                Looking for our Native Apps (iOS, Android, Mac) & Architecture?
              </h2>
              <p className="text-xs text-[var(--app-muted)] break-words">
                We maintain a dedicated technical roadmap for native mobile engineering, Go/Rust microservices, and Whisper speech models.
              </p>
            </div>

            <Link
              href="/pipeline"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 px-5 py-3 text-xs font-bold hover:brightness-110 shrink-0 no-underline w-full sm:w-auto text-center"
            >
              <span>Explore /pipeline</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </section>

          {/* FAQs */}
          <section className="rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6 sm:p-8 space-y-6" aria-labelledby="faq-title">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div>
                <h2 id="faq-title" className="text-xl sm:text-2xl font-black tracking-tight">
                  Frequently Asked Questions
                </h2>
                <p className="text-xs text-[var(--app-muted)]">
                  Clear answers about our Khidmah philosophy and development roadmap.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {FAQS.map((faq, i) => (
                <div key={i} className="rounded-2xl border border-[var(--app-line)] p-4 space-y-1.5">
                  <h3 className="text-xs font-bold text-[var(--app-ink)]">{faq.q}</h3>
                  <p className="text-xs text-[var(--app-muted)] leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </AppShell>

      {showModal && (
        <DhikrlyProModal
          dark={dark}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
