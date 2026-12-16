'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface TechItem {
  name: string;
  category: 'core' | 'api' | 'audio' | 'sync' | 'security' | 'planned';
  role: string;
  description: string;
  specs: string;
  link?: string;
  badge: string;
}

const TECH_STACK: TechItem[] = [
  {
    name: 'Next.js 16 (App Router)',
    category: 'core',
    role: 'Full-Stack Web Framework',
    description:
      'React application framework with Turbopack, static site generation, and edge route handlers.',
    specs: 'Next.js 16 · Turbopack · Static & dynamic routes',
    link: 'https://nextjs.org',
    badge: 'Core Runtime',
  },
  {
    name: 'React 19',
    category: 'core',
    role: 'UI Engine',
    description:
      'Concurrent rendering, modern hooks, and deterministic client state synchronization.',
    specs: 'React 19 · Strict client/server boundaries',
    link: 'https://react.dev',
    badge: 'UI Engine',
  },
  {
    name: 'TypeScript 5',
    category: 'core',
    role: 'Type Safety',
    description:
      'Strict typing across spiritual data models, prayer calculations, storage keys, and APIs.',
    specs: 'TypeScript 5 · Strict mode',
    link: 'https://www.typescriptlang.org',
    badge: 'Language',
  },
  {
    name: 'Zellige Design System',
    category: 'core',
    role: 'Styling & Tokens',
    description:
      'Flat glazed surfaces, Glaze and Night themes, Amiri Qur’anic typography, and khātam geometry.',
    specs: 'Tailwind v4 · CSS tokens · Glaze & Night themes',
    badge: 'Design System',
  },
  {
    name: 'Progressive Web App (PWA)',
    category: 'core',
    role: 'Offline-First Runtime',
    description:
      'Installable app with service worker caching, IndexedDB Qur’an storage, and full-screen offline mode.',
    specs: 'CacheStorage · IndexedDB · Web App Manifest',
    badge: 'Offline',
  },
  {
    name: 'Web Audio API',
    category: 'audio',
    role: 'Audio & Soundscape Mixer',
    description:
      'Multi-channel GainNode DSP mixer for ambient soundscapes, tasbīḥ acoustics, and Qur’an recitation.',
    specs: 'AudioContext · GainNode buses · MediaSession',
    badge: 'Audio',
  },
  {
    name: 'Quran.com API v4',
    category: 'api',
    role: 'Scripture & Word Analysis',
    description:
      'Authentic Uthmānī script, translations, verse metadata, and word-by-word morphology.',
    specs: 'API v4 · Uthmānī Ḥafṣ · Word timestamps',
    link: 'https://api.quran.com',
    badge: 'Qur’an',
  },
  {
    name: 'EveryAyah Audio CDN',
    category: 'api',
    role: 'Recitation Streaming & Packs',
    description:
      'Verse-by-verse audio recitations cached locally for offline playback during travel.',
    specs: 'MP3 128kbps · Local pack download',
    link: 'https://everyayah.com',
    badge: 'Recitation',
  },
  {
    name: 'Adhan.js',
    category: 'api',
    role: 'Astronomical Prayer Math',
    description:
      'Client-side solar calculations for Fajr, Sunrise, Ẓuhr, ‘Aṣr, Maghrib, and ‘Ishāʾ with high-latitude rules.',
    specs: 'ISNA, MWL, Umm al-Qura · Standard & Ḥanafī ‘Aṣr',
    link: 'https://github.com/batoulapps/adhan-js',
    badge: 'Astronomy',
  },
  {
    name: 'OpenStreetMap Nominatim & Overpass',
    category: 'api',
    role: 'Privacy-First Masjid Discovery',
    description:
      'Finds nearby masjids and city coordinates without tracking cookies or third-party ad SDKs.',
    specs: 'Nominatim · Overpass QL · Zero profiling',
    link: 'https://overpass-api.de',
    badge: 'Maps',
  },
  {
    name: 'Open Food Facts & EFSA Catalog',
    category: 'api',
    role: 'Halal E-Number Checker',
    description:
      'Barcode lookup combined with an offline E-number catalog highlighting clear ratings and scholarly notes.',
    specs: 'Open Food Facts · Local additive dictionary',
    link: 'https://world.openfoodfacts.org',
    badge: 'Halal',
  },
  {
    name: 'Supabase PostgreSQL',
    category: 'sync',
    role: 'Optional Cloud Sync',
    description:
      'Row-level security database synchronizing prayer logs, adhkār, tasbīḥ, and bookmarks across devices.',
    specs: 'PostgreSQL · Row Level Security · Optional account',
    link: 'https://supabase.com',
    badge: 'Cloud Sync',
  },
  {
    name: 'Planned: Dedicated Go / Rust Gateway',
    category: 'planned',
    role: 'Native App Backend',
    description:
      'High-throughput service backing native iOS, Android, watchOS, and Wear OS clients.',
    specs: 'Go / Rust · HTTP/3 · Redis & TimescaleDB',
    badge: 'Planned',
  },
  {
    name: 'Planned: Zero-Knowledge Encryption',
    category: 'security',
    role: 'Client Cryptography',
    description:
      'AES-256-GCM encryption on device before optional backup leaves your phone.',
    specs: 'Web Crypto API · AES-256-GCM',
    badge: 'Security',
  },
];

export default function TechStackPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
    const existing = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark: false,
      sound: true,
    });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  const filteredItems = TECH_STACK.filter((item) =>
    filter === 'all' ? true : item.category === filter,
  );

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="tech" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          <HeroPanel
            title="Under the hood"
            subtitle="Every open-source library, astronomical formula, audio engine, and API powering Dhikrly."
          />

          {/* Privacy Manifesto */}
          <section className="z-tile p-5 sm:p-6 bg-cobalt-soft border-cobalt/30 flex flex-col sm:flex-row items-start gap-4">
            <KhatamStar state="qibla" size={28} className="shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <span className="z-eyebrow text-mint-ink">Privacy architecture</span>
              <h2 className="font-display text-[19px] font-bold text-ink">
                Zero trackers. Offline capable. Local-first data.
              </h2>
              <p className="text-[13px] text-ink-2 leading-relaxed">
                Dhikrly contains zero ad networks, zero analytics trackers, and zero data brokers. Prayer math, tasbīḥ counts, and Qur’an audio packs run directly on your device.
              </p>
            </div>
          </section>

          {/* 4 Architecture Layers */}
          <section aria-label="Architecture layers" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {[
              {
                title: 'Frontend & PWA',
                state: 'prayed' as const,
                desc: 'Next.js, React 19, TypeScript, Zellige CSS tokens, and service worker offline caching.',
              },
              {
                title: 'Audio & Solar Engine',
                state: 'next' as const,
                desc: 'Web Audio API mixer, MediaSession lock-screen controls, and Adhan.js astronomy.',
              },
              {
                title: 'External APIs',
                state: 'qibla' as const,
                desc: 'Quran.com v4, EveryAyah audio stems, OpenStreetMap Nominatim & Overpass.',
              },
              {
                title: 'Optional Sync',
                state: 'later' as const,
                desc: 'Supabase PostgreSQL with Row Level Security and future native client sync.',
              },
            ].map((layer) => (
              <div key={layer.title} className="z-tile p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <KhatamStar state={layer.state} size={14} />
                  <h2 className="font-display text-[15px] font-bold text-ink">{layer.title}</h2>
                </div>
                <p className="text-[13px] text-ink-2 leading-relaxed">{layer.desc}</p>
              </div>
            ))}
          </section>

          {/* Technologies Directory */}
          <section className="z-tile p-5 sm:p-6 space-y-5" aria-labelledby="catalog-title">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 id="catalog-title" className="font-display text-[20px] font-bold text-ink">
                  Technologies and APIs
                </h2>
                <p className="text-[13px] text-ink-2 mt-0.5">
                  Filter by subsystem to inspect specifications and official references.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter technologies">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'core', label: 'Frontend' },
                  { id: 'api', label: 'APIs' },
                  { id: 'audio', label: 'Audio' },
                  { id: 'sync', label: 'Sync' },
                  { id: 'planned', label: 'Planned' },
                ].map((t) => {
                  const active = filter === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(t.id)}
                      className={`z-chip cursor-pointer ${active ? 'bg-cobalt text-white border-cobalt' : ''}`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
              {filteredItems.map((item) => (
                <article
                  key={item.name}
                  className="rounded-[16px] border border-hairline bg-tile-alt p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cobalt">
                        <KhatamStar state="prayed" size={11} />
                        {item.badge}
                      </span>
                      <span className="font-mono text-[11px] text-ink-3 truncate">{item.role}</span>
                    </div>
                    <h3 className="font-display text-[16px] font-bold text-ink">{item.name}</h3>
                    <p className="text-[13px] text-ink-2 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-ink-3 truncate" title={item.specs}>
                      {item.specs}
                    </span>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-cobalt hover:underline shrink-0"
                      >
                        Docs →
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="z-tile p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[17px] font-bold text-ink">See what comes next</h2>
              <p className="text-[13px] text-ink-2 mt-0.5">
                View upcoming native apps, Whisper coaching, and community milestones.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/pipeline"
                className="rounded-full bg-cobalt px-4 py-2 text-[13px] font-bold text-white no-underline hover:bg-cobalt-deep"
              >
                Open roadmap board
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-hairline bg-tile-alt px-4 py-2 text-[13px] font-semibold text-ink no-underline hover:bg-cobalt-soft"
              >
                About Dhikrly
              </Link>
            </div>
          </div>
        </main>
      </AppShell>
    </div>
  );
}
