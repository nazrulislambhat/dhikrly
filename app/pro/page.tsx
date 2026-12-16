'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Cloud,
  Headphones,
  LineChart,
  Mic,
  Scale,
  Users,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface ProFeature {
  id: string;
  category: 'ai' | 'sync' | 'audio' | 'analytics' | 'zakat' | 'community';
  title: string;
  tagline: string;
  stage: string;
  icon: React.ElementType;
  description: string;
  highlights: string[];
  specs: string;
}

const PRO_FEATURES: ProFeature[] = [
  {
    id: 'ai_hifdh',
    category: 'ai',
    title: 'AI Qur’ān Memorization & Hifẓ Coach',
    tagline: 'Real-time voice listening checks recitation lapses and guides revision.',
    stage: 'In Development · Free for All',
    icon: Mic,
    description:
      'A quiet memorization companion that listens as you recite, tracks hesitation, and schedules spaced review.',
    highlights: [
      'Ayah veiling (Hifẓ mode) with instant recall reveal.',
      'Spaced review across weak sūrahs and juz’.',
      'Private local audio processing.',
    ],
    specs: 'On-device speech alignment · Zero audio storage',
  },
  {
    id: 'cloud_sync',
    category: 'sync',
    title: 'Encrypted Cloud Sync',
    tagline: 'Sync prayers, bookmarks, and notes cleanly across phone and computer.',
    stage: 'Active',
    icon: Cloud,
    description:
      'Optional multi-device synchronization that respects offline-first speed and merges changes safely.',
    highlights: [
      'Offline-first conflict resolution.',
      '1-click JSON export and restore.',
      'Works across web, mobile PWA, and macOS.',
    ],
    specs: 'Supabase row-level storage · Local-first merge',
  },
  {
    id: 'studio_soundscapes',
    category: 'audio',
    title: 'Calm Soundscapes & Recitation',
    tagline: 'Rain, courtyard wind, and offline reciter playback without ads.',
    stage: 'Active',
    icon: Headphones,
    description:
      'Procedural soundscapes generated right on your device for late-night tahajjud and reading focus.',
    highlights: [
      'Independent layer mixing and timer chimes.',
      'Works completely offline without audio downloads.',
      'Lock-screen media controls.',
    ],
    specs: 'Web Audio API synthesis · Zero bandwidth',
  },
  {
    id: 'spiritual_analytics',
    category: 'analytics',
    title: 'Quiet Weekly & Monthly Insights',
    tagline: 'Calm prayer trends without loud badges or streaks.',
    stage: 'Active',
    icon: LineChart,
    description:
      'Observe patterns across the 5 daily prayers, morning/evening adhkār, and Qur’ān reading.',
    highlights: [
      'Monthly on-time prayer percentages.',
      '26-week and 52-week prayer rhythm grids.',
      'Private local analytics with JSON export.',
    ],
    specs: 'Local-only computation',
  },
  {
    id: 'fiqh_zakat',
    category: 'zakat',
    title: 'Zakāt & Niṣāb Calculator',
    tagline: 'Silver and gold niṣāb baselines across cash, bullion, shares, and debt.',
    stage: 'Active',
    icon: Scale,
    description:
      'Work out zakatable wealth clearly with scholar guidance and local calculation.',
    highlights: [
      'Toggle niṣāb by silver (595 g) or gold (85 g).',
      'Instant 2.5% calculation and net asset summary.',
      'Saved safely on your device.',
    ],
    specs: 'Deterministic client calculation',
  },
  {
    id: 'khatm_circles',
    category: 'community',
    title: 'Private Khatm Groups',
    tagline: 'Coordinate family Qur’ān completions peacefully.',
    stage: 'In Development',
    icon: Users,
    description:
      'Simple Juz’ sharing for family and friends without social feeds or clutter.',
    highlights: [
      'No public feeds or noisy chat.',
      'Clear Juz’ progress overview.',
      'Works without harvesting contacts.',
    ],
    specs: 'Ephemeral invite links',
  },
];

const FAQS = [
  {
    q: 'Will core worship tools ever go behind a paywall?',
    a: 'No. Prayer times, Qibla, Qur’ān reading, adhkār, and tasbīḥ remain free with zero ads.',
  },
  {
    q: 'Why invite voluntary support?',
    a: 'Voluntary donations pay for hosting, sync infrastructure, offline Qur’ān audio mirrors, and ongoing upkeep.',
  },
  {
    q: 'Can I use Dhikrly completely offline without an account?',
    a: 'Yes. Everything works locally on your device by default.',
  },
  {
    q: 'How is Dhikrly sustained?',
    a: 'Through community Waqf donations with zero venture pressure and zero ad networks.',
  },
];

export default function DhikrlyProPage() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });
  const [showModal, setShowModal] = useState(false);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
      save(SETTINGS_KEY, { ...existing, dark: next });
      return next;
    });
  };

  return (
    <div className="min-h-dvh bg-page text-ink overflow-x-hidden">
      <AppShell active="pro" dark={dark} onToggleDark={handleToggleDark}>
        <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8 space-y-6">
          {/* HeroPanel matching 23-pro mockup */}
          <HeroPanel
            title="Dhikrly Khidmah"
            subtitle="The core of Dhikrly is free and stays free. Community support pays for sync servers, offline audio delivery, and maintenance."
          />

          {/* Two Comparison Tiles + Support Info (matching 23-pro mockup) */}
          <section className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_0.9fr] gap-4 items-stretch">
            {/* Free Tile */}
            <div className="z-tile p-6 flex flex-col justify-between gap-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Free</h2>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold text-ink">$0</span>
                  <span className="text-xs text-ink-3">forever</span>
                </div>
                <ul className="mt-5 space-y-3 text-sm text-ink-2">
                  {[
                    'Prayer times and adhān',
                    'Adhkār and du‘ā’ library',
                    'Qur’ān with offline audio',
                    'Tasbīḥ, qibla, and qadā’',
                    'Works completely offline',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <KhatamStar state="prayed" size={16} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link href="/salah" className="z-pill z-pill-ghost h-11 justify-center text-xs">
                Keep using Free
              </Link>
            </div>

            {/* Cobalt Support Tile */}
            <div className="rounded-[22px] bg-cobalt text-white p-6 flex flex-col justify-between gap-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Waqf Supporter</h2>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold text-white">Any gift</span>
                  <span className="text-xs text-white/80">100% voluntary</span>
                </div>
                <ul className="mt-5 space-y-3 text-sm text-white/90">
                  {[
                    'Everything stays free for all',
                    'Funds encrypted cloud sync',
                    'Covers Qur’ān audio CDN & mirrors',
                    'Sustains zero ads forever',
                    'Supports ongoing native apps',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <KhatamStar state="next" size={16} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="z-pill bg-saffron text-on-saffron h-11 justify-center text-xs font-semibold"
              >
                Support Dhikrly
              </button>
            </div>

            {/* Side Info Tiles */}
            <div className="flex flex-col gap-4">
              <div className="z-tile p-5 flex-1">
                <h3 className="font-display text-base font-semibold text-ink">
                  Every feature stays open
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  There is no paywall on any worship feature. If you can contribute toward hosting costs, we’re deeply grateful; if not, keep us in your du‘ā’.
                </p>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="mt-3 text-xs font-medium text-cobalt hover:underline cursor-pointer"
                >
                  Read expense breakdown →
                </button>
              </div>

              <div className="z-tile p-5">
                <h3 className="font-display text-base font-semibold text-ink">
                  Roadmap & architecture
                </h3>
                <p className="mt-1 text-xs text-ink-2 leading-relaxed">
                  See what is shipped, what is being built now, and how native apps are structured.
                </p>
                <Link href="/pipeline" className="mt-2.5 inline-block text-xs font-medium text-cobalt hover:underline">
                  View roadmap →
                </Link>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
              Capabilities sustained by Waqf
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PRO_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.id} className="z-tile p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-hairline bg-page px-2.5 py-0.5 text-[11px] font-medium text-ink-2">
                          {feature.stage}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-base font-semibold text-ink">
                          {feature.title}
                        </h3>
                        <p className="mt-1 text-xs text-cobalt font-medium">{feature.tagline}</p>
                      </div>

                      <p className="text-xs text-ink-2 leading-relaxed">{feature.description}</p>

                      <ul className="space-y-1.5 pt-2 border-t border-hairline text-xs text-ink-2">
                        {feature.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <KhatamStar state="qibla" size={14} className="mt-0.5 shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-3 gap-2">
                      <span className="truncate">{feature.specs}</span>
                      <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="font-medium text-cobalt hover:underline shrink-0 cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* FAQs */}
          <section className="z-tile p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-ink">
              Questions
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {FAQS.map((faq, i) => (
                <div key={i} className="rounded-[14px] border border-hairline bg-page p-4 space-y-1">
                  <h3 className="font-display text-sm font-semibold text-ink">{faq.q}</h3>
                  <p className="text-xs text-ink-2 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <Link href="/pipeline" className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:underline">
                <span>Explore technical pipeline</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </AppShell>

      {showModal && <DhikrlyProModal dark={dark} onClose={() => setShowModal(false)} />}
    </div>
  );
}
