'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { ButtonLink, Row, SectionHead } from '@/components/ui';
import { load, SETTINGS_KEY } from '@/lib/storage';

const PLACES = [
  { title: 'Today', sub: 'Next prayer and today’s readings', href: '/today' },
  { title: 'Prayer times', sub: 'Today, this week and this month', href: '/salah' },
  { title: 'Qur’an', sub: 'Carry on where you left off', href: '/quran' },
  { title: 'Adhkār', sub: 'Morning, evening and after prayer', href: '/adhkar' },
  { title: 'Qibla', sub: 'The direction of the Kaʿbah from here', href: '/qibla' },
];

export default function NotFoundPage() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
    queueMicrotask(() => setDark(saved));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  return (
    <AppShell active="home" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto max-w-[640px] px-[var(--gutter)] pt-14 md:pt-24">
        <p className="s-number text-[64px] leading-none text-ink-3 md:text-[88px]">404</p>
        <h1 className="mt-4 text-[32px] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink md:text-[44px]">
          This page isn’t here.
        </h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-2">
          The link may be old, or the address may have a typo. Everything you’ve saved is still on this device.
        </p>
        <div className="mt-6">
          <ButtonLink href="/today" size="lg">
            Go to Today
          </ButtonLink>
        </div>

        <div className="mt-10">
          <SectionHead>Or go straight to</SectionHead>
          <div className="-mx-[var(--gutter)]">
            {PLACES.map((p) => (
              <Row key={p.href} title={p.title} sub={p.sub} href={p.href} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
