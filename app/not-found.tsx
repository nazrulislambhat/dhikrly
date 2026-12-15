'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Compass,
  BookOpen,
  Heart,
  Clock3,
  Home,
  ArrowRight,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

export default function NotFoundPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  const quickLinks = [
    {
      title: 'Daily Adhkār',
      desc: 'Morning and evening remembrances & Fortress of the Muslim',
      href: '/',
      icon: Heart,
      badge: 'Home',
    },
    {
      title: 'The Holy Qur’an',
      desc: 'Read, listen, and track your daily verse recitation',
      href: '/quran',
      icon: BookOpen,
      badge: 'Reader',
    },
    {
      title: 'Ṣalāh Tracker',
      desc: 'Check prayer times and log your daily prayers',
      href: '/salah',
      icon: Clock3,
      badge: 'Prayer',
    },
    {
      title: 'Qibla Direction',
      desc: 'Accurate compass pointing directly to the Ka’bah',
      href: '/qibla',
      icon: Compass,
      badge: 'Compass',
    },
  ];

  return (
    <AppShell active="home" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto flex min-h-[75vh] w-[min(calc(100%-2rem),48rem)] flex-col items-center justify-center py-12 text-center">
        {/* Quranic Ayah of Guidance */}
        <div className="mb-4 pk-badge pk-badge--next">
          <InlayFlower tone="lapis" size={14} />
          <span>Sūrah aḍ-Ḍuḥā · 93:7</span>
        </div>

        <p className="pk-ar text-2xl sm:text-3xl leading-[1.9] text-ink" dir="rtl" lang="ar">
          وَوَجَدَكَ ضَالًّا فَهَدَىٰ
        </p>
        <p className="mt-1 text-xs italic text-ink-subtle">
          “And He found you lost and guided you.”
        </p>

        {/* 404 Headline */}
        <h1 className="pk-display mt-6 text-4xl sm:text-5xl font-normal tracking-tight text-ink">
          Page Not Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-muted">
          The path you are seeking does not exist or may have been relocated.
          Return to remembrance, prayer, or your Qur’an recitation.
        </p>

        {/* Quick Back Home button */}
        <div className="mt-6">
          <Link
            href="/"
            className="pk-btn pk-btn--primary !py-3 !px-6 text-sm"
          >
            <Home className="h-4 w-4" />
            <span>Return to Home</span>
          </Link>
        </div>

        {/* Destination Grid */}
        <div className="mt-10 grid w-full grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-4 border border-frame bg-bg-raised p-4 transition-colors hover:border-lapis no-underline"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center border border-lapis bg-lapis-tint text-lapis">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-ink group-hover:text-lapis transition-colors">
                      {item.title}
                    </h2>
                    <ArrowRight className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted line-clamp-2">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
