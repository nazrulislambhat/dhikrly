'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead } from '@/components/site/SiteShell';
import { Mark } from '@/components/ui/Mark';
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
      'Live Today cards',
      '10,000 Istighfār tracker',
      'Swiss redesign and Horizon icon',
      'Accent colours',
      'Halal scanner with ingredient check',
      'Nearest masjids, closest first',
    ],
  },
  {
    key: 'building',
    title: 'Building now',
    state: 'next' as const,
    items: [
      'Reminders that arrive with the app closed',
      'Supabase Pro and a versioned API',
      'Urdu translation',
    ],
  },
  {
    key: 'next',
    title: 'Next',
    state: 'prayed' as const,
    items: [
      'iPhone and Android apps',
      'Website releases reach the apps the same day',
      'Ḥifẓ coach',
      'Masjid jamā‘ah from imams',
    ],
  },
  {
    key: 'later',
    title: 'Later',
    state: 'later' as const,
    items: [
      'Encrypted sync',
      'Apple Watch and Wear OS',
      'Family groups',
    ],
  },
];

/** The four phases from the technical plan, in order. Each starts when the one before it passes its check. */
const PHASES = [
  {
    title: 'Reminders that work with the app closed',
    body: 'The server plans each device’s prayer and adhkār reminders 48 hours ahead and sends them the minute they are due, through Web Push.',
    done: 'Reminders arrive with Dhikrly closed on Android, on a computer and on an iPhone that added it to the Home Screen.',
  },
  {
    title: 'A backend built to grow',
    body: 'Supabase Pro with connection pooling and indexes, migrations run from the repository, and a versioned API between the apps and the database.',
    done: 'New features use the API instead of tables, and a backup restores cleanly.',
  },
  {
    title: 'iPhone and Android apps',
    body: 'The same app in a native shell, with reminders and the adhān scheduled on the phone, a home screen widget for the next prayer, a native Qibla compass and haptic tasbīḥ.',
    done: 'Test builds on TestFlight and Google Play pass a week of daily use.',
  },
  {
    title: 'One release for web, iPhone and Android',
    body: 'Every website release is sent to the installed apps as a live update, with automatic rollback. Only changes to native code wait for store review.',
    done: 'One website release reaches both store apps as a live update.',
  },
];

const ARCHITECTURE_PIPELINE: ArchitectureItem[] = [
  {
    id: 'reminders',
    category: 'backend',
    title: 'Reminders that arrive with the app closed',
    status: 'Building now',
    tagline: 'Prayer and adhkār reminders planned on the server and sent the minute they are due.',
    description:
      'Each device saves its place, calculation method and reminder choices. The server works out the next 48 hours of reminders with the same prayer-time library the app uses, and a worker sends what is due every minute.',
    specs: 'Postgres queue, pg_cron, Web Push (VAPID), APNs, FCM',
    highlights: [
      'Works with Dhikrly closed, on phones and computers.',
      'Reminders expire after 30 minutes, so a late phone never shows a stale Fajr.',
      'Dead subscriptions are removed automatically.',
    ],
  },
  {
    id: 'backend_growth',
    category: 'backend',
    title: 'A backend built to grow',
    status: 'Building now',
    tagline: 'Postgres on Supabase Pro, with a versioned API in front.',
    description:
      'Server code connects through a pooler, every per-user table is indexed, and migrations run from the repository. Apps talk to a versioned API instead of tables, so the database can change without breaking installed apps.',
    specs: 'Supabase Pro, Supavisor pooler, /api/v1, migrations in CI',
    highlights: [
      'No pausing, daily backups, room for 100,000 monthly users.',
      'One data layer, so the database can move later without a rewrite.',
      'Backups kept in our own storage and test-restored.',
    ],
  },
  {
    id: 'mobile_apps',
    category: 'mobile',
    title: 'iPhone and Android apps',
    status: 'Next',
    tagline: 'One codebase: every website release reaches the apps the same day.',
    description:
      'The Dhikrly web app runs inside a native shell with its files bundled, so it works offline. Website releases arrive as live updates; native features go through store review.',
    specs: 'Capacitor, live updates, StoreKit and Play Billing through RevenueCat',
    highlights: [
      'Prayer reminders and the adhān scheduled on the phone, even offline.',
      'Home screen widget with the next prayer.',
      'Native compass for Qibla and haptics for the tasbīḥ.',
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
    specs: 'Swift / AppKit, MenuBarExtra, UserNotifications',
    highlights: [
      'Always-visible menu bar countdown to next prayer.',
      'Global shortcut for instant morning and evening adhkār.',
      'Local audio engine for offline recitation.',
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
    specs: 'Whisper v3, ONNX Runtime, Zero retention',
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
    specs: 'Web Crypto API, AES-256-GCM, PBKDF2',
    highlights: [
      'Client-side envelope encryption before upload.',
      'Server stores only ciphertext you control.',
      'Multi-device key pairing between trusted devices.',
    ],
  },
];

export default function EngineeringPipelinePage() {
  const [dark, toggleDark] = useTheme();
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
    <SiteShell active="pipeline" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        fullBleed
        title="What we're building"
        subtitle="Our roadmap and the technology behind Dhikrly, in the open."
      />
      <main className="z-content-wrap py-6 sm:py-8 space-y-5">

          {/* 4-column Roadmap Board (Mockup 28-roadmap) */}
          <section aria-label="Roadmap board" className="grid [&>*]:min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {BOARD_COLUMNS.map((col) => (
              <div
                key={col.key}
                className="rounded-[22px] border border-line bg-tint-soft p-4 space-y-3"
              >
                <div className="flex items-center gap-2 px-1">
                  <Mark state={col.state} size={16} />
                  <h2 className="font-sans text-[15px] font-bold text-ink">{col.title}</h2>
                </div>
                <div className="space-y-2">
                  {col.items.map((item) => (
                    <div
                      key={item}
                      className="rounded-[14px] border border-line bg-alt px-3.5 py-2.5 text-[13px] font-semibold text-ink"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* The plan, in order */}
          <section className="z-tile p-5 sm:p-6" aria-labelledby="plan-title">
            <h2 id="plan-title" className="font-sans text-[20px] font-bold text-ink">The plan, in order</h2>
            <p className="mt-1 text-[13px] text-ink-2">Each step starts when the one before it passes its check.</p>
            <ol className="mt-5 grid list-none gap-3 p-0 md:grid-cols-2 sm:gap-4">
              {PHASES.map((phase, i) => (
                <li key={phase.title} className="flex gap-4 rounded-[16px] bg-bg p-4 sm:p-5">
                  <Mark state={i === 0 ? 'next' : 'later'} size={30}>
                    {i + 1}
                  </Mark>
                  <div className="min-w-0">
                    <h3 className="font-sans text-[16px] font-bold leading-snug text-ink">{phase.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{phase.body}</p>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-ink">
                      <span className="font-semibold">Done when: </span>
                      {phase.done}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Detailed Architecture Specifications */}
          <section className="z-tile p-5 sm:p-6 space-y-5" aria-labelledby="architecture-items-title">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="z-eyebrow text-tint">Architecture specifications</span>
                <h2 id="architecture-items-title" className="font-sans text-[20px] font-bold text-ink mt-1">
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
                      className={`z-chip ${active ? 'is-on' : ''}`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid [&>*]:min-w-0 gap-3 md:grid-cols-2 sm:gap-4">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[16px] border border-line bg-fill p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-tint">
                        <Mark state="prayed" size={12} />
                        {item.status}
                      </span>
                      <span className="font-mono text-[11px] text-ink-3 truncate">{item.category}</span>
                    </div>
                    <div>
                      <h3 className="font-sans text-[17px] font-bold text-ink">{item.title}</h3>
                      <p className="mt-1 text-[13px] font-medium text-ink-2">{item.tagline}</p>
                    </div>
                    <p className="text-[13px] text-ink-2 leading-relaxed">{item.description}</p>
                    <ul className="space-y-1.5 pt-2 border-t border-line text-[12px] text-ink-2">
                      {item.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Mark state="qibla" size={11} className="mt-1 shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-line font-mono text-[11px] text-ink-3 truncate" title={item.specs}>
                    {item.specs}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Bottom links */}
          <div className="z-tile p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-[17px] font-bold text-ink">Explore what powers Dhikrly today</h2>
              <p className="text-[13px] text-ink-2 mt-0.5">
                Inspect every open-source library, API, and local-first storage layer.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/tech"
                className="s-btn s-btn--primary px-4 py-2 text-[13px] no-underline"
              >
                View live tech stack
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-line bg-fill px-4 py-2 text-[13px] font-semibold text-ink no-underline hover:bg-tint-soft"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </main>
    </SiteShell>
  );
}
