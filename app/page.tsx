'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicShell } from '@/components/zellige/PublicShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings } from '@/lib/salahStorage';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { getHijriDate } from '@/lib/dates';
import type { PrayerName, PrayerTimesResult, SalahLocation } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';

const HERO_PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const FALLBACK_ROWS: { key: PrayerName; label: string; time: string }[] = [
  { key: 'fajr', label: 'Fajr', time: '05:12' },
  { key: 'dhuhr', label: 'Dhuhr', time: '12:15' },
  { key: 'asr', label: 'Asr', time: '03:34' },
  { key: 'maghrib', label: 'Maghrib', time: '05:56' },
  { key: 'isha', label: 'Isha', time: '07:13' },
];

const FEATURE_TILES = [
  {
    href: '/salah',
    title: 'Prayer times',
    desc: 'Exact times for your city, with your masjid’s jamā‘ah.',
    star: 'prayed' as const,
  },
  {
    href: '/adhkar',
    title: 'Adhkār',
    desc: 'Morning, evening and after-prayer, one reading at a time.',
    star: 'qibla' as const,
  },
  {
    href: '/quran',
    title: 'Qur’an',
    desc: 'Read and listen offline, pick up where you stopped.',
    star: 'next' as const,
  },
  {
    href: '/tasbeeh',
    title: 'Tasbīḥ',
    desc: 'Tap the star. It counts, vibrates on 33 and moves on.',
    star: 'prayed' as const,
  },
  {
    href: '/qibla',
    title: 'Qibla',
    desc: 'A compass that works without signal.',
    star: 'qibla' as const,
  },
  {
    href: '/qada',
    title: 'Qaḍā’',
    desc: 'Keep count of missed prayers and make them up.',
    star: 'missed' as const,
  },
];

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);

  useEffect(() => {
    let active = true;
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    queueMicrotask(() => {
      if (!active) return;
      setMounted(true);
      setDark(saved.dark);
    });

    const loc = getEffectiveLocation();
    const settings = getSalahSettings();
    const today = new Date();
    queueMicrotask(() => {
      if (active) setLocation(loc);
    });

    calculatePrayerTimes(loc, today, settings.calcMethod, settings.asrMethod)
      .then((res) => {
        if (active) setTimes(res);
      })
      .catch(() => {});

    const ticker = setInterval(() => {
      setNow(new Date());
    }, 30000);

    return () => {
      active = false;
      clearInterval(ticker);
    };
  }, []);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      const existing = load<Record<string, unknown>>(SETTINGS_KEY, {});
      save(SETTINGS_KEY, { ...existing, dark: next });
      return next;
    });
  };

  const { next, nextTime } = times
    ? getCurrentAndNextPrayer(times, now)
    : { next: 'asr' as PrayerName, nextTime: null as Date | null };

  const nextPrayerHeading =
    mounted && times && nextTime
      ? `${PRAYER_LABELS[next].en} at ${formatTime(nextTime, location?.timezone).replace(/\s?(AM|PM)$/i, '')}`
      : 'Every prayer on time';

  const prayerRows =
    mounted && times
      ? HERO_PRAYERS.map((pKey, idx) => {
          const pDate = times[pKey];
          const nextIdx = HERO_PRAYERS.indexOf(next);
          const isNext = pKey === next;
          const isPast = nextIdx === -1 ? false : idx < nextIdx;
          const starState = isNext ? ('next' as const) : isPast ? ('prayed' as const) : ('later' as const);
          return {
            key: pKey,
            label: PRAYER_LABELS[pKey].en,
            time: formatTime(pDate, location?.timezone).replace(/\s?(AM|PM)$/i, ''),
            starState,
          };
        })
      : FALLBACK_ROWS.map((row) => ({
          ...row,
          starState:
            row.key === 'fajr' || row.key === 'dhuhr'
              ? ('prayed' as const)
              : row.key === 'asr'
                ? ('next' as const)
                : ('later' as const),
        }));

  return (
    <PublicShell active="home" dark={dark} onToggleDark={toggleDark} footerFlush>
      {/* ── Hero Split Band matching Zellige 01-landing mockup ── */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-[1.06fr_0.94fr] border-b border-hairline">
        {/* Left Cobalt Statement Panel */}
        <div className="bg-cobalt text-on-cobalt px-6 sm:px-10 lg:px-14 xl:px-20 py-12 sm:py-16 lg:py-20 flex flex-col justify-between">
          <div className="max-w-xl">
            <h1 className="font-display text-[44px] sm:text-[56px] lg:text-[68px] font-bold leading-[1.02] tracking-tight text-on-cobalt">
              Every prayer in its place.
            </h1>
            <p className="mt-5 text-[16px] sm:text-[18px] leading-relaxed text-on-cobalt/85 max-w-md">
              Prayer times, adhkār, the Qur’ān and a tasbīḥ that keep your day in order, the way a tiled wall keeps its pattern.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/salah"
                className="z-pill z-pill-saffron h-11 px-6 text-[14px] font-semibold no-underline"
              >
                Open Dhikrly
              </Link>
              <Link
                href="/download"
                className="z-pill h-11 px-6 text-[14px] border-[1.5px] border-on-cobalt/55 bg-transparent text-on-cobalt hover:bg-on-cobalt/10 no-underline"
              >
                Install on your phone
              </Link>
            </div>
          </div>

          <div className="mt-10 pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-medium text-on-cobalt/80">
            <span>Free, no ads</span>
            <span>Works offline</span>
            <span>Arabic, English, Urdu</span>
          </div>
        </div>

        {/* Right Zellige Tile Wall + Live Framed Worship Preview */}
        <div className="z-pattern-cobalt px-6 py-10 sm:p-12 lg:p-14 flex items-center justify-center">
          <Link
            href="/salah"
            aria-label="Open live Ṣalāh times"
            className="block w-full max-w-[440px] rounded-[26px] bg-cobalt-deep p-[8px] sm:p-[10px] no-underline hover:opacity-98 transition-opacity"
          >
            <div className="rounded-[18px] bg-page p-5 sm:p-6 text-ink space-y-5">
              <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-ink-3">
                <span suppressHydrationWarning className="truncate">
                  {mounted && location?.city ? location.city : 'Makkah'}
                </span>
                <span suppressHydrationWarning className="shrink-0">
                  {mounted ? getHijriDate() : 'Rajab 1448 AH'}
                </span>
              </div>

              <div
                suppressHydrationWarning
                className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-none"
              >
                {nextPrayerHeading}
              </div>

              <div className="grid grid-cols-5 gap-2 pt-1 text-center">
                {prayerRows.map((row) => (
                  <div key={row.key} className="flex flex-col items-center">
                    <KhatamStar state={row.starState} size={36} />
                    <span className="mt-2 text-[12px] font-semibold text-ink">
                      {row.label}
                    </span>
                    <span
                      suppressHydrationWarning
                      className="mt-0.5 text-[11px] text-ink-3 tabular-nums"
                    >
                      {row.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ── "Everything for the day, in one place" 3×2 Feature Grid ── */}
      <section id="features" className="mx-auto w-[min(calc(100%-24px),1120px)] py-14 sm:py-20 space-y-8">
        <div className="max-w-xl">
          <h2 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-tight">
            Everything for the day, in one place
          </h2>
          <p className="mt-2 text-[14px] sm:text-[15px] text-ink-2">
            Six things most people open every day. Twenty more when you need them.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURE_TILES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="z-tile p-5 sm:p-6 flex items-start gap-4 no-underline hover:border-cobalt transition-colors"
            >
              <KhatamStar state={item.star} size={28} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-[18px] font-bold text-ink leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1 text-[13px] sm:text-[14px] text-ink-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Private-by-design Zellige Pattern Band ── */}
      <section className="w-full z-pattern-deep py-10 sm:py-14">
        <div className="mx-auto w-[min(calc(100%-24px),1120px)]">
          <div className="rounded-[26px] bg-cobalt-deep p-[8px] sm:p-[10px]">
            <div className="rounded-[18px] bg-page px-6 py-7 sm:px-10 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-ink">
              <div className="max-w-xl">
                <h2 className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight text-ink leading-tight">
                  Private by design. Your worship stays on your phone.
                </h2>
                <p className="mt-2 text-[14px] sm:text-[15px] text-ink-2 leading-relaxed">
                  No account needed. If you choose to sync, your data is encrypted before it leaves your device.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/download?platform=android"
                  className="z-pill z-pill-primary h-11 px-6 text-[13px] no-underline"
                >
                  Install on Android
                </Link>
                <Link
                  href="/download?platform=ios"
                  className="z-pill z-pill-outline h-11 px-6 text-[13px] no-underline"
                >
                  Install on iPhone
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
