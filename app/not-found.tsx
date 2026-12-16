'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock3, Compass, Heart, Home } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, SETTINGS_KEY } from '@/lib/storage';

export default function NotFoundPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const quickLinks = [
    {
      title: 'Today',
      desc: 'Morning and evening adhkār and prayer reminders',
      href: '/',
      icon: Heart,
    },
    {
      title: 'The Holy Qur’ān',
      desc: 'Read, listen, and track your daily reading',
      href: '/quran',
      icon: BookOpen,
    },
    {
      title: 'Ṣalāh',
      desc: 'Prayer times and daily prayer log',
      href: '/salah',
      icon: Clock3,
    },
    {
      title: 'Qibla',
      desc: 'Direction of the Ka‘bah from where you stand',
      href: '/qibla',
      icon: Compass,
    },
  ];

  return (
    <AppShell active="home" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto flex min-h-[75vh] w-[min(calc(100%-1.5rem),48rem)] flex-col items-center justify-center py-12 text-center">
        <KhatamStar state="next" size={44} className="mb-4" />

        <p className="font-quran text-3xl text-ink" dir="rtl" lang="ar">
          وَوَجَدَكَ ضَالًّا فَهَدَىٰ
        </p>
        <p className="mt-1 text-xs text-ink-2">
          “And He found you lost and guided you.” (Aḍ-Ḍuḥā 93:7)
        </p>

        <h1 className="mt-6 font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-2">
          The page you’re looking for isn’t here. Return to Today or jump straight to a tool below.
        </p>

        <div className="mt-6">
          <Link href="/" className="z-pill z-pill-primary h-11 px-6 text-sm">
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Today</span>
          </Link>
        </div>

        <div className="mt-10 grid w-full grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="z-tile group flex items-start gap-4 p-4 hover:border-cobalt transition-colors"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-ink">
                      {item.title}
                    </h2>
                    <ArrowRight className="h-4 w-4 text-ink-3 transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-2 line-clamp-2">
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
