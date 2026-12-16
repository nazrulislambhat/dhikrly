'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Clock3, Heart, Mail } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

export default function AboutPage() {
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
    <div className="min-h-screen bg-page text-ink antialiased">
      <AppShell active="about" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8 space-y-6">
          {/* HeroPanel matching 24-about mockup */}
          <HeroPanel
            title="Why we made Dhikrly"
            subtitle="Accurate, private, and quiet — built for daily prayer, authentic adhkār, and the Holy Qur’ān without clutter."
          />

          {/* Narrative + 3 Value Star Tiles (matching 24-about mockup) */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5 items-start">
            <div className="z-tile p-6 sm:p-8 space-y-4 text-sm sm:text-base text-ink-2 leading-relaxed">
              <p>
                Most prayer apps are loud. They are full of ads, ask for your location and contacts continuously, and turn worship into points. We wanted something closer to the masjid: you come in, you pray, you remember, and nothing pulls at you.
              </p>
              <p>
                Dhikrly is independent and offline-first. Every text, vowel mark, and reference is checked against its classical source before it ships. Core worship stays free with zero ads.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  star: 'prayed' as const,
                  title: 'Authentic',
                  desc: 'Every du‘ā’ and ḥadīth carries its source from Ḥiṣn al-Muslim, al-Bukhārī, and Muslim.',
                },
                {
                  star: 'qibla' as const,
                  title: 'Private',
                  desc: 'No ads, no trackers. Prayer times and worship records stay on your device unless you choose sync.',
                },
                {
                  star: 'next' as const,
                  title: 'Calm',
                  desc: 'No streak flames, leaderboards, or noise — just a steady place to remember Allah.',
                },
              ].map((val) => (
                <div key={val.title} className="z-tile p-5 flex items-start gap-3.5">
                  <KhatamStar state={val.star} size={22} className="mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink">{val.title}</h2>
                    <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">{val.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Hadith Tile */}
          <section className="z-tile p-6 sm:p-8 text-center">
            <p className="font-quran text-2xl sm:text-3xl text-ink leading-relaxed mb-3" dir="rtl" lang="ar">
              «مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ»
            </p>
            <blockquote className="text-sm text-ink-2 max-w-2xl mx-auto leading-relaxed">
              “Whoever recites Āyat al-Kursī after every obligatory prayer, nothing stands between him and Paradise except death.”
            </blockquote>
            <cite className="block mt-2 text-xs text-ink-3 not-italic">
              an-Nasā’ī, as-Sunan al-Kubrā
            </cite>
          </section>

          {/* Scholarly Corrections & CTA */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="z-tile p-6 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Commitment to accuracy
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  If you ever notice a vowel mark, meaning, or source reference that needs correction, let us know and we verify it immediately.
                </p>
              </div>
              <div>
                <Link href="/contact" className="z-pill z-pill-ghost h-10 text-xs">
                  <Mail className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
                  <span>Send a correction</span>
                </Link>
              </div>
            </div>

            <div className="z-tile p-6 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Begin without an account
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Open Ṣalāh times, read morning adhkār, or explore the Qur’ān offline right away.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/salah" className="z-pill z-pill-primary h-10 text-xs">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Today’s Ṣalāh</span>
                </Link>
                <Link href="/adhkar" className="z-pill z-pill-ghost h-10 text-xs">
                  <Heart className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
                  <span>Adhkār</span>
                </Link>
              </div>
            </div>
          </section>
        </main>
      </AppShell>
    </div>
  );
}
