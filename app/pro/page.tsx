'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Cloud,
  Headphones,
  HelpCircle,
  Layers,
  LineChart,
  Mic,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, SETTINGS_KEY } from '@/lib/storage';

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
      'Exportable high-res infographic cards for personal spiritual journaling.',
    ],
    specs: 'Client-side local compute · Zero cloud harvesting · Exportable encrypted JSON/SVG reports',
  },
  {
    id: 'fiqh_zakat',
    category: 'zakat',
    title: 'Multi-Asset Fiqh-Compliant Zakat Engine',
    tagline: 'Real-time Nisab valuation via gold/silver bullion API with 4-Madhab rulings.',
    stage: 'Vetted by Scholars',
    stageType: 'vetting',
    icon: Scale,
    description:
      'An uncompromising, multi-currency Zakat calculator that handles complex contemporary holdings: 401(k) / pension deductibility, crypto staking rewards, trade merchandise, and debt exemptions.',
    highlights: [
      'Live bullion feed: Automatic spot gold and silver pricing with customizable local karat adjustments.',
      '4-Madhab Fiqh selector: Toggle between Hanafi, Shafi’i, Maliki, and Hanbali calculations.',
      'Stock classification engine: Differentiates between passive dividend investments and short-term trading liquidity.',
      'Zakat al-Fitr local rice/wheat cost estimation by geographic coordinate.',
    ],
    specs: 'Metalprice Live API · AAOIFI Shariah Standard No. 35 · Deterministic client arithmetic',
  },
  {
    id: 'khatm_circles',
    category: 'community',
    title: 'Private Family & Masjid Khatm Circles',
    tagline: 'Collaborative Juz distribution for Ramadan, deceased loved ones, and community goals.',
    stage: 'In Development · Free for All',
    stageType: 'dev',
    icon: Users,
    description:
      'Organize joint Quran completions with family and close friends without ads, social clutter, or noisy chat groups. Simple 1-click Juz claims and peaceful completion countdowns.',
    highlights: [
      'Private shareable invite links with passcode protection.',
      'Real-time Juz claim board: See which parts are being read and which need reader support.',
      'Gentle daily reading pace reminders timed around local Maghrib.',
      'Du’a Khatm al-Quran collective completion celebration screen.',
    ],
    specs: 'Supabase real-time channels · Ephemeral invitation tokens · Zero phone number harvesting',
  },
];

const FAQS = [
  {
    q: 'Will Dhikrly ever place core Islamic worship behind a paywall?',
    a: 'Never. Obligatory prayers (Salah times and Makrooh clocks), Qibla direction, the complete Holy Quran text, and authentic Hisn al-Muslim adhkār will remain 100% free forever for all Muslims worldwide with ZERO ads and ZERO tracking.',
  },
  {
    q: 'Why does Dhikrly offer a Pro membership if core features are free?',
    a: 'Dhikrly Pro funds server infrastructure, real-time voice memorization AI GPU compute, live bullion price feeds, Haramayn field recordings, and continuous independent engineering without commercial venture capital or third-party ads.',
  },
  {
    q: 'Can I cancel my subscription easily?',
    a: 'Yes, anytime with 1 click directly from your Settings or customer billing portal. No dark patterns, no customer service friction, no hidden cancellation penalties.',
  },
  {
    q: 'What is the Waqf / Student Sponsorship initiative?',
    a: 'Every annual subscription sponsors a free lifetime Pro account for a student of knowledge, Madrasah teacher, or worshipper in an under-resourced community who cannot afford cloud services.',
  },
];

export default function DhikrlyProPage() {
  const [dark, setDark] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const s = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    document.documentElement.classList.toggle('dark', s.dark);
    document.documentElement.dataset.theme = s.dark ? 'onyx' : 'marble';
    queueMicrotask(() => setDark(s.dark));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark]);

  return (
    <div className="min-h-dvh text-ink overflow-x-hidden">
      <AppShell active="pro" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8 space-y-8 min-w-0">
          
          {/* Header */}
          <header className="pk-frame pk-frame--raised p-6 sm:p-10 text-center sm:text-left min-w-0">
            <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 min-w-0">
              <div className="space-y-3 max-w-2xl min-w-0">
                <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  <InlayFlower tone="carnelian" size={14} />
                  <span className="truncate">Dhikrly Khidmah · Waqf</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-ink break-words">
                  Elevate Your <span className="text-lapis">Spiritual Journey</span>
                </h1>

                <p className="text-xs sm:text-base text-ink-2 leading-relaxed break-words">
                  100% free, sustainable, ad-free Islamic software. AI Quran memorization coaching, encrypted multi-device sync, studio Haramayn soundscapes, and spiritual analytics — open to the entire Ummah with zero paywalls.
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 pt-2 w-full">
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="pk-btn pk-btn--primary w-full sm:w-auto justify-center"
                  >
                    <span>View Support &amp; Waqf</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>

                  <Link
                    href="/pipeline"
                    className="pk-btn pk-btn--outline w-full sm:w-auto justify-center no-underline"
                  >
                    <span>Technical Pipeline</span>
                  </Link>
                </div>
              </div>

              {/* Trust Badge Card */}
              <div className="w-full sm:w-72 shrink-0 border border-line bg-bg-sunken p-4 sm:p-5 space-y-3 min-w-0 text-left">
                <div className="flex items-center gap-2 font-mono text-[10px] font-medium text-malachite uppercase tracking-[0.12em]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>The Dhikrly Pledge</span>
                </div>
                <p className="text-xs text-ink-2 leading-relaxed">
                  Zero ads, zero data selling, and zero commercial tracking. Ever. All core worship tools remain 100% free forever for Muslims worldwide.
                </p>
                <div className="pt-2 border-t border-line flex items-center justify-between text-[11px] font-mono text-ink-3">
                  <span>Waqf-Backed</span>
                  <span className="text-malachite font-medium">100% Halal</span>
                </div>
              </div>
            </div>
          </header>

          {/* Features Grid */}
          <section className="space-y-6" aria-labelledby="features-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-line pb-4 min-w-0">
              <div className="min-w-0">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis block mb-1">
                  Independent Architecture
                </span>
                <h2 id="features-heading" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink break-words">
                  Advanced Tools in Active Development
                </h2>
              </div>
              <p className="text-xs text-ink-2 max-w-sm sm:text-right break-words">
                Every feature is vetted for Fiqh authenticity, calm focus, and zero distraction.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {PRO_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.id}
                    className="pk-frame p-5 sm:p-6 flex flex-col justify-between hover:border-line-strong transition-colors min-w-0"
                  >
                    <div className="space-y-4 min-w-0">
                      {/* Card Header */}
                      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2.5 min-w-0">
                        <span className="grid h-11 w-11 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="text-left sm:text-right max-w-full">
                          <span className="pk-badge pk-badge--lapis max-w-full">
                            <Clock3 className="h-3 w-3 shrink-0" />
                            <span className="break-words">{feature.stage}</span>
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold text-ink leading-snug break-words">
                          {feature.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-lapis break-words">
                          {feature.tagline}
                        </p>
                      </div>

                      <p className="text-xs text-ink-2 leading-relaxed break-words">
                        {feature.description}
                      </p>

                      {/* Feature Highlights */}
                      <div className="space-y-2 pt-3 border-t border-line min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                          Capabilities
                        </p>
                        <ul className="space-y-1.5 text-xs text-ink">
                          {feature.highlights.map((h, i) => (
                            <li key={i} className="flex items-start gap-2 min-w-0">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-malachite mt-0.5" />
                              <span className="text-xs leading-tight break-words min-w-0 flex-1">{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-line flex items-center justify-between text-[11px] text-ink-3 min-w-0 gap-2">
                      <span className="truncate min-w-0 flex-1">{feature.specs}</span>
                      <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="font-medium text-lapis hover:underline shrink-0 cursor-pointer"
                      >
                        Details →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Architecture Redirect Banner */}
          <section className="pk-frame p-5 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 min-w-0">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-lapis">
                <Layers className="h-4 w-4 shrink-0" />
                <span>Engineering &amp; Mobile Pipeline</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-ink break-words">
                Looking for our Native Apps (iOS, Android, Mac) &amp; Architecture?
              </h2>
              <p className="text-xs text-ink-2 break-words">
                We maintain a dedicated technical roadmap for native mobile engineering, Go/Rust microservices, and Whisper speech models.
              </p>
            </div>

            <Link
              href="/pipeline"
              className="pk-btn pk-btn--primary shrink-0 no-underline w-full sm:w-auto justify-center"
            >
              <span>Explore /pipeline</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </section>

          {/* FAQs */}
          <section className="pk-frame p-6 sm:p-8 space-y-6" aria-labelledby="faq-title">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div>
                <h2 id="faq-title" className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Frequently Asked Questions
                </h2>
                <p className="text-xs text-ink-2">
                  Clear answers about our Khidmah philosophy and development roadmap.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {FAQS.map((faq, i) => (
                <div key={i} className="border border-line bg-bg-sunken p-4 space-y-1.5">
                  <h3 className="text-xs font-medium text-ink">{faq.q}</h3>
                  <p className="text-xs text-ink-2 leading-relaxed">{faq.a}</p>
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
