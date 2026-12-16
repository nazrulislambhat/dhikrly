'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Mail } from 'lucide-react';
import { PublicShell } from '@/components/zellige/PublicShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

const STACKNOTHING_CAREERS_URL = 'https://stacknothing.com/careers';

const VALUES = [
  {
    star: 'prayed' as const,
    title: 'Precision & authenticity',
    desc: 'Every Qur’ānic text, astronomical prayer time, and prophetic narration is verified cleanly from primary sources before release.',
  },
  {
    star: 'next' as const,
    title: 'Calm, deliberate craft',
    desc: 'We design quiet tools without ads, dark patterns, or gamification noise—treating every screen like an architectural tile.',
  },
  {
    star: 'qibla' as const,
    title: 'Offline-first engineering',
    desc: 'Everything essential runs fast on-device in IndexedDB, CacheStorage, and local SQL/WebAssembly without relying on shaky connections.',
  },
];

export default function CareersPage() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });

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
    <PublicShell active="careers" dark={dark} onToggleDark={handleToggleDark}>
      <HeroPanel
        fullBleed
        title="Careers at StackNothing LLC"
        subtitle="Dhikrly is built with care by StackNothing LLC. See open roles, engineering work, and ways to build alongside us."
      />

      <main className="z-content-wrap py-6 sm:py-8 space-y-6">
        <section className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5 items-start">
          <div className="z-tile p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <span className="z-eyebrow text-cobalt">Open Roles · StackNothing LLC</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                Build software people rely on every day
              </h2>
            </div>

            <p className="text-sm sm:text-base text-ink-2 leading-relaxed">
              We publish all active engineering, product, and design openings through StackNothing LLC. If you care deeply about clean architecture, resilient offline experiences, and respectful typography, explore our current roles there.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={STACKNOTHING_CAREERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="z-pill z-pill-primary h-11 px-6 text-xs sm:text-sm no-underline"
              >
                <span>View open roles at stacknothing.com/careers</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <Link href="/about" className="z-pill z-pill-ghost h-11 px-5 text-xs sm:text-sm no-underline">
                About Dhikrly
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            {VALUES.map((val) => (
              <div key={val.title} className="z-tile p-5 flex items-start gap-3.5">
                <KhatamStar state={val.star} size={22} className="mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">{val.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">{val.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="z-tile p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-display text-lg font-semibold text-ink">
              Questions or spontaneous introductions
            </h2>
            <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
              Don’t see a role that matches your background on{' '}
              <a
                href={STACKNOTHING_CAREERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-cobalt hover:underline"
              >
                stacknothing.com/careers
              </a>
              ? Reach out and share what you’ve been building.
            </p>
          </div>
          <Link href="/contact" className="z-pill z-pill-outline h-10 px-5 text-xs shrink-0 no-underline">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contact us</span>
          </Link>
        </section>
      </main>
    </PublicShell>
  );
}
