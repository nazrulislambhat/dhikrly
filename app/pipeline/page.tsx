'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

interface ArchitectureItem {
  id: string;
  category: 'mobile' | 'backend' | 'ai' | 'security';
  title: string;
  status: string;
  tagline: string;
  description: string;
  specs: string;
  highlights: string[];
}

const BOARD_COLUMNS = [
  {
    key: 'shipped',
    title: 'Shipped',
    state: 'qibla' as const,
    items: [
      'Offline Qur’an pack',
      'Quick add in plain words',
      'Live Today cards',
      '10,000 Istighfār tracker',
    ],
  },
  {
    key: 'building',
    title: 'Building now',
    state: 'next' as const,
    items: [
      'Encrypted sync',
      'Zellige redesign',
      'Urdu translation',
    ],
  },
  {
    key: 'next',
    title: 'Next',
    state: 'prayed' as const,
    items: [
      'Native Android and Wear OS app',
      'Ḥifẓ coach',
      'Masjid jamā‘ah from imams',
    ],
  },
  {
    key: 'later',
    title: 'Later',
    state: 'later' as const,
    items: [
      'Native iPhone and Apple Watch app',
      'Family groups',
      'Go and Rust gateway',
    ],
  },
];

const ARCHITECTURE_PIPELINE: ArchitectureItem[] = [
  {
    id: 'ios_native',
    category: 'mobile',
    title: 'Native iOS, iPadOS & watchOS App',
    status: 'UI Prototyping',
    tagline: 'SwiftUI and WidgetKit crafted for daily worship.',
    description:
      'Pure native Swift client with lock screen prayer countdowns, Dynamic Island ifṭār timer, and Apple Watch digital crown tasbīḥ.',
    specs: 'Swift 6 · SwiftUI · ActivityKit · WatchConnectivity',
    highlights: [
      'Lock Screen WidgetKit and Dynamic Island live timers.',
      'Apple Watch digital crown haptic tasbīḥ companion.',
      'Background silent audio for uninterrupted recitation.',
    ],
  },
  {
    id: 'android_native',
    category: 'mobile',
    title: 'Native Android & Wear OS App',
    status: 'Architecture Design',
    tagline: 'Kotlin Compose with exact adhān alarms.',
    description:
      'Native Android client built with Jetpack Compose, reliable exact alarms for prayer alerts, and a standalone Wear OS tasbīḥ tile.',
    specs: 'Kotlin · Jetpack Compose · ExactAlarmManager · Wear OS',
    highlights: [
      'Exact alarm triggers unaffected by background battery limits.',
      'Glance home screen widgets synced with daily progress.',
      'Standalone Wear OS tasbīḥ counter and prayer tile.',
    ],
  },
  {
    id: 'macos_native',
    category: 'mobile',
    title: 'Native macOS Desktop Companion',
    status: 'In Evaluation',
    tagline: 'Lightweight menu bar prayer and adhkār companion.',
    description:
      'Native AppKit menu bar indicator showing live prayer countdowns and keyboard-shortcut adhkār recall without opening a browser tab.',
    specs: 'Swift / AppKit · MenuBarExtra · UserNotifications',
    highlights: [
      'Always-visible menu bar countdown to next prayer.',
      'Global shortcut for instant morning and evening adhkār.',
      'Local audio engine for offline recitation.',
    ],
  },
  {
    id: 'go_rust_backend',
    category: 'backend',
    title: 'Go / Rust Dedicated API Gateway',
    status: 'Specification Drafted',
    tagline: 'Low-latency prayer, masjid, and sync edge cluster.',
    description:
      'Purpose-built Go and Rust services replacing cold serverless calls with persistent Redis caches and PostgreSQL Timescale storage.',
    specs: 'Go 1.24 / Rust · gRPC & HTTP/3 · PostgreSQL · Redis',
    highlights: [
      'Sub-10ms global prayer time and solar math queries.',
      'Zero cold starts with persistent worker pools.',
      'Spatial caching for worldwide masjid jamā‘ah timings.',
    ],
  },
  {
    id: 'whisper_ai',
    category: 'ai',
    title: 'Whisper v3 Speech Inference Pods',
    status: 'Benchmarking',
    tagline: 'Ephemeral Arabic recitation recognition with zero audio retention.',
    description:
      'Dedicated inference workers evaluate recitation flow and verse recall in memory and discard audio frames immediately.',
    specs: 'Whisper v3 · ONNX Runtime · Zero retention',
    highlights: [
      'Sub-150ms alignment for Tadrij ayāh hiding mode.',
      'Arabic hesitation and word recall cues.',
      'Audio frames processed only in RAM, never saved.',
    ],
  },
  {
    id: 'zk_security',
    category: 'security',
    title: 'Zero-Knowledge Client Encryption',
    status: 'Security Review',
    tagline: 'End-to-end encrypted spiritual logs before sync.',
    description:
      'Private du‘ā’ notes and prayer logs are encrypted on-device with Web Crypto AES-256-GCM before leaving your phone or computer.',
    specs: 'Web Crypto API · AES-256-GCM · PBKDF2',
    highlights: [
      'Client-side envelope encryption before upload.',
      'Server stores only ciphertext you control.',
      'Multi-device key pairing between trusted devices.',
    ],
  },
];

export default function EngineeringPipelinePage() {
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

  const filteredItems = ARCHITECTURE_PIPELINE.filter((item) =>
    filter === 'all' ? true : item.category === filter,
  );

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="pipeline" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          <HeroPanel
            title="What we're building"
            subtitle="Our roadmap and the technology behind Dhikrly, in the open."
          />

          {/* 4-column Roadmap Board (Mockup 28-roadmap) */}
          <section aria-label="Roadmap board" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {BOARD_COLUMNS.map((col) => (
              <div
                key={col.key}
                className="rounded-[22px] border border-hairline bg-cobalt-soft p-4 space-y-3"
              >
                <div className="flex items-center gap-2 px-1">
                  <KhatamStar state={col.state} size={16} />
                  <h2 className="font-display text-[15px] font-bold text-ink">{col.title}</h2>
                </div>
                <div className="space-y-2">
                  {col.items.map((item) => (
                    <div
                      key={item}
                      className="rounded-[14px] border border-hairline bg-tile px-3.5 py-2.5 text-[13px] font-semibold text-ink"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* Detailed Architecture Specifications */}
          <section className="z-tile p-5 sm:p-6 space-y-5" aria-labelledby="architecture-items-title">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="z-eyebrow text-cobalt">Architecture specifications</span>
                <h2 id="architecture-items-title" className="font-display text-[20px] font-bold text-ink mt-1">
                  Engineering milestones in detail
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter subsystems">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'mobile', label: 'Native apps' },
                  { id: 'backend', label: 'Backend' },
                  { id: 'ai', label: 'Speech AI' },
                  { id: 'security', label: 'Security' },
                ].map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(tab.id)}
                      className={`z-chip cursor-pointer ${active ? 'bg-cobalt text-white border-cobalt' : ''}`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 sm:gap-4">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[16px] border border-hairline bg-tile-alt p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-cobalt">
                        <KhatamStar state="prayed" size={12} />
                        {item.status}
                      </span>
                      <span className="font-mono text-[11px] text-ink-3 truncate">{item.category}</span>
                    </div>
                    <div>
                      <h3 className="font-display text-[17px] font-bold text-ink">{item.title}</h3>
                      <p className="mt-1 text-[13px] font-medium text-ink-2">{item.tagline}</p>
                    </div>
                    <p className="text-[13px] text-ink-2 leading-relaxed">{item.description}</p>
                    <ul className="space-y-1.5 pt-2 border-t border-hairline text-[12px] text-ink-2">
                      {item.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <KhatamStar state="qibla" size={11} className="mt-1 shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-hairline font-mono text-[11px] text-ink-3 truncate" title={item.specs}>
                    {item.specs}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Bottom links */}
          <div className="z-tile p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[17px] font-bold text-ink">Explore what powers Dhikrly today</h2>
              <p className="text-[13px] text-ink-2 mt-0.5">
                Inspect every open-source library, API, and local-first storage layer.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/tech"
                className="rounded-full bg-cobalt px-4 py-2 text-[13px] font-bold text-white no-underline hover:bg-cobalt-deep"
              >
                View live tech stack
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-hairline bg-tile-alt px-4 py-2 text-[13px] font-semibold text-ink no-underline hover:bg-cobalt-soft"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </main>
      </AppShell>
    </div>
  );
}
