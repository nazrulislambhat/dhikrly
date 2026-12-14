'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import { btnGold, btnSecondary } from '@/components/sanctuary/ui';
import { useDarkMode } from '@/hooks/useDarkMode';
import { minutesLabel, useMounted, useNow } from '@/hooks/useClock';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { getCurrentAndNextPrayer, formatTime } from '@/lib/prayerTimes';
import { checkMakroohStatus } from '@/lib/makroohTimes';
import { getSalahSettings } from '@/lib/salahStorage';
import { getHijriDate } from '@/lib/dates';
import { getDailyQuranVerse, getEffectiveLocation } from '@/lib/dailySanctuary';
import { DIAL_PRAYERS, PRAYER_LABELS } from '@/lib/prayerDial';
import { calculateQiblaBearing, getCompassDirection } from '@/lib/qibla';
import { playCheck } from '@/lib/sounds';
import { BrandLogo } from '@/components/BrandLogo';
import Image from 'next/image';

const NAV = [
  { href: '/salah', label: 'Ṣalāh' },
  { href: '/adhkar', label: 'Adhkār' },
  { href: '/quran', label: 'Qur’an' },
  { href: '/download', label: 'Install' },
];

const FEATURES: { href: string; glyph: SanctuaryGlyph; title: string; body: string }[] = [
  {
    href: '/salah',
    glyph: 'salah',
    title: 'Ṣalāh times',
    body: 'Accurate times for your city, Makrūh windows, your masjid’s iqāmah and a simple daily log.',
  },
  {
    href: '/adhkar',
    glyph: 'adhkar',
    title: 'Morning & evening adhkār',
    body: 'Authentic remembrances from Ḥiṣn al-Muslim with counts, audio and a quiet focus mode.',
  },
  {
    href: '/quran',
    glyph: 'quran',
    title: 'The Qur’an',
    body: 'Read and listen with word-by-word meaning, loops for memorisation and offline sūrahs.',
  },
  {
    href: '/tasbeeh',
    glyph: 'tasbih',
    title: 'Tasbīḥ',
    body: 'A tactile bead loop with sound and the post-ṣalāh sets counted for you.',
  },
  {
    href: '/qibla',
    glyph: 'qibla',
    title: 'Qibla & masjids',
    body: 'Find the Qibla from anywhere and the masjids around you.',
  },
  {
    href: '/halal',
    glyph: 'halal',
    title: 'Halal scanner',
    body: 'Scan a barcode or look up an E-number to check its ingredients.',
  },
];

const SEASONS: { href: string; glyph: SanctuaryGlyph; title: string }[] = [
  { href: '/ramadan', glyph: 'ramadan', title: 'Ramadan' },
  { href: '/zakat', glyph: 'zakat', title: 'Zakāt' },
  { href: '/umrah', glyph: 'umrah', title: 'Ḥajj & ʿUmrah' },
  { href: '/qada', glyph: 'qada', title: 'Qaḍāʾ' },
  { href: '/names', glyph: 'names', title: '99 Names' },
  { href: '/sunnah', glyph: 'sunnah', title: 'Daily Sunnah' },
];

const PROMISES: { glyph: SanctuaryGlyph; title: string; body: string }[] = [
  { glyph: 'offline', title: 'Works offline', body: 'Save the whole app to your device once and use it anywhere.' },
  { glyph: 'unsure', title: 'No ads or trackers', body: 'Nothing is sold, profiled or shown to you between prayers.' },
  { glyph: 'sync', title: 'Sync only if you want', body: 'Your logs stay on this device unless you sign in to sync them.' },
];

/** Live preview of the app's Today screen, using the visitor's own city when set. */
function LivePreview() {
  const mounted = useMounted();
  const now = useNow(1000);
  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted]);
  const location = useMemo(() => (mounted ? getEffectiveLocation() : null), [mounted]);
  const { times } = usePrayerTimes(location, settings?.calcMethod ?? 'MuslimWorldLeague', settings?.asrMethod ?? 'Standard');
  const [count, setCount] = useState(0);

  const next = times ? getCurrentAndNextPrayer(times, now) : null;
  const makrooh = times ? checkMakroohStatus(times, now, settings?.asrMethod ?? 'Standard') : null;
  const qibla = location ? calculateQiblaBearing(location.lat, location.lng) : null;

  return (
    <div className="mx-auto w-full max-w-[22rem] rounded-[2rem] border border-deep-line bg-canvas p-3 text-ink shadow-xl">
      <div className="rounded-3xl bg-deep p-5 text-deep-fg">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-deep-muted">
            {location ? `Next prayer · ${location.city}` : 'Next prayer'}
          </span>
          {next ? (
            <span lang="ar" dir="rtl" className="font-arabic text-xl leading-none text-gold">
              {PRAYER_LABELS[next.next].ar}
            </span>
          ) : null}
        </div>
        <p className="mt-3 font-display text-[28px] font-bold leading-tight tracking-tight" suppressHydrationWarning>
          {next ? `${PRAYER_LABELS[next.next].en} in ${minutesLabel(next.minutesUntilNext)}` : 'Calculating…'}
        </p>
        <div className="mt-1 flex items-center justify-between text-[13px] text-deep-muted" suppressHydrationWarning>
          <span>{next && location ? formatTime(next.nextTime, location.timezone) : ' '}</span>
          {times ? (
            <span className="flex gap-1.5" aria-hidden="true">
              {DIAL_PRAYERS.map((p) => (
                <span
                  key={p}
                  className={`h-2.5 w-2.5 rounded-full ${p === next?.next ? 'border-2 border-gold' : 'border-2 border-deep-line'}`}
                />
              ))}
            </span>
          ) : null}
        </div>
        {makrooh?.isMakrooh ? (
          <p className="mt-3 rounded-xl bg-deep-raised px-3 py-2 text-xs text-gold">
            Makrūh time now · {makrooh.minutesRemaining} min left
          </p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setCount((c) => c + 1);
            try {
              playCheck();
            } catch {
              // Sound is optional.
            }
          }}
          className="flex min-h-[132px] flex-col justify-between rounded-3xl bg-gold-soft p-4 text-left text-gold-ink"
          aria-label={`Tasbīḥ, ${count} of 33. Tap to count.`}
        >
          <span className="flex w-full items-center justify-between text-[13px] font-bold">
            Tasbīḥ <SanctuaryIcon glyph="tasbih" size={20} />
          </span>
          <span lang="ar" dir="rtl" className="font-arabic text-xl leading-7">
            سُبْحَانَ اللَّهِ
          </span>
          <span className="font-display text-2xl font-bold tabular-nums">
            {count}
            <span className="text-[13px] font-semibold"> of 33 · tap</span>
          </span>
        </button>
        <div className="flex min-h-[132px] flex-col justify-between rounded-3xl bg-deep p-4 text-deep-fg">
          <span className="flex items-center justify-between text-[13px] font-bold">
            Qibla <SanctuaryIcon glyph="qibla" size={20} className="text-gold" />
          </span>
          <svg width="44" height="44" viewBox="0 0 52 52" aria-hidden="true">
            <circle cx="26" cy="26" r="24" fill="none" stroke="var(--app-deep-line)" strokeWidth="2" />
            <path d="M26 6l5 20-5-3-5 3z" fill="var(--app-gold)" transform={`rotate(${qibla ?? 0} 26 26)`} />
            <circle cx="26" cy="26" r="3" fill="var(--app-deep-fg)" />
          </svg>
          <span className="text-[15px] font-bold" suppressHydrationWarning>
            {qibla !== null ? (
              <>
                {Math.round(qibla)}° <span className="text-xs text-deep-muted">{getCompassDirection(qibla).en}</span>
              </>
            ) : (
              ' '
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [dark, toggleDark] = useDarkMode();
  const mounted = useMounted();
  const verse = useMemo(() => (mounted ? getDailyQuranVerse(new Date()) : null), [mounted]);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-[min(calc(100%-2rem),72rem)] items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center no-underline transition-transform hover:scale-[1.02]" aria-label="Dhikrly home">
            <BrandLogo size="md" />
          </Link>
          <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-2 text-sm font-medium text-muted no-underline transition-colors hover:bg-surface-hover hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDark}
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
              className="grid h-11 w-11 place-items-center rounded-2xl border border-border bg-surface text-icon transition-colors hover:bg-surface-hover"
            >
              <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={20} />
            </button>
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-fg no-underline transition-colors hover:bg-primary-hover"
            >
              Open app
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-deep text-deep-fg">
          <div className="mx-auto grid w-[min(calc(100%-2rem),72rem)] items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-20">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                <SanctuaryIcon glyph="today" size={16} />
                Ṣalāh · Adhkār · Qur’an
              </p>
              <h1 className="mt-3 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[56px]">
                The quiet room for your heart.
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-deep-muted sm:text-lg">
                Prayer times with Makrūh windows, morning and evening adhkār, the Qur’an, tasbīḥ, Qibla and a halal
                scanner. Private, ad-free and works offline.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/today" className={`${btnGold} no-underline`}>
                  Open Dhikrly
                  <SanctuaryIcon glyph="chevron" size={18} />
                </Link>
                <Link
                  href="/download"
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-deep-line px-4 text-sm font-semibold text-deep-fg no-underline transition-colors hover:bg-deep-raised"
                >
                  <SanctuaryIcon glyph="download" size={18} />
                  Install on your device
                </Link>
              </div>
              <p className="mt-6 text-sm text-deep-muted" suppressHydrationWarning>
                {mounted ? getHijriDate() : ' '}
              </p>
            </div>
            <LivePreview />
          </div>
        </section>

        {/* Promises */}
        <section aria-label="What you can count on" className="border-b border-border">
          <div className="mx-auto grid w-[min(calc(100%-2rem),72rem)] gap-6 py-10 sm:grid-cols-3">
            {PROMISES.map((p) => (
              <div key={p.title} className="flex gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-mint-ink">
                  <SanctuaryIcon glyph={p.glyph} size={22} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold">{p.title}</h2>
                  <p className="mt-0.5 text-sm text-muted">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto w-[min(calc(100%-2rem),72rem)] py-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-icon">Everything in one place</p>
          <h2 className="mt-2 max-w-xl font-display text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
            Built around the five prayers, and the moments between them.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Link
                key={f.href}
                href={f.href}
                className="group flex flex-col gap-3 rounded-3xl border border-border bg-surface p-6 text-ink no-underline shadow-xs transition-colors hover:bg-surface-hover"
              >
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mint text-mint-ink">
                  <SanctuaryIcon glyph={f.glyph} size={24} />
                </span>
                <span className="text-lg font-bold">{f.title}</span>
                <span className="text-sm leading-relaxed text-muted">{f.body}</span>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-icon">
                  Open <SanctuaryIcon glyph="chevron" size={16} />
                </span>
              </Link>
            ))}
          </div>

          <h3 className="mt-12 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Seasons & pillars</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {SEASONS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-border bg-surface px-4 text-sm font-semibold text-ink no-underline transition-colors hover:bg-surface-hover"
              >
                <SanctuaryIcon glyph={s.glyph} size={18} className="text-icon" />
                {s.title}
              </Link>
            ))}
          </div>
        </section>

        {/* Today's verse */}
        <section className="mx-auto w-[min(calc(100%-2rem),72rem)] pb-14">
          <div className="rounded-3xl bg-gold-soft p-6 text-gold-ink sm:p-10">
            <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em]">Today’s verse</p>
                {verse ? (
                  <>
                    <p lang="ar" dir="rtl" className="mt-4 font-arabic text-2xl leading-[2.1] sm:text-3xl">
                      {verse.arabic}
                    </p>
                    <p className="mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">“{verse.translation}”</p>
                    <p className="mt-2 text-sm font-semibold">
                      {verse.surahName} · {verse.reference}
                    </p>
                    <Link href="/quran" className={`${btnSecondary} mt-6 no-underline`}>
                      <SanctuaryIcon glyph="quran" size={18} className="text-icon" />
                      Read the Qur’an
                    </Link>
                  </>
                ) : (
                  <p className="mt-4 h-24" aria-hidden="true" />
                )}
              </div>
              <div className="mx-auto w-fit rounded-2xl border border-border/60 bg-[#F8FAF6] p-4 shadow-xs">
                <Image
                  src="/illustration/dhikrly-dawn-prayer.svg"
                  alt="Dhikrly Dawn Prayer Sanctuary"
                  width={220}
                  height={143}
                  className="h-auto w-48 sm:w-56"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-[min(calc(100%-2rem),72rem)] flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>· v2.4.6</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              ['/about', 'About'],
              ['/privacy-policy', 'Privacy'],
              ['/terms', 'Terms'],
              ['/contact', 'Contact'],
              ['/tech', 'How it’s built'],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="text-muted no-underline hover:text-ink">
                {label}
              </Link>
            ))}
            <a href="https://github.com/nazrulislambhat/dhikrly" className="text-muted no-underline hover:text-ink">
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
