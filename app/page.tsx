'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PWAProvider from '@/components/PWAProvider';
import { SiteShell, SITE_WRAP } from '@/components/site/SiteShell';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings, saveSalahSettings } from '@/lib/salahStorage';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import {
  calculatePrayerTimes,
  formatTime,
  getCurrentAndNextPrayer,
} from '@/lib/prayerTimes';
import { getHijriDayMonthYear } from '@/lib/dates';
import { formatCountdown } from '@/lib/todayView';
import type { PrayerTimesResult, SalahLocation } from '@/types/salah';

type BandKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
const BAND: BandKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const FEATURES = [
  {
    title: 'Read the Qur’an where you left off.',
    body: 'Arabic in Amiri with the meaning under every verse, and recitation on tap. Dhikrly remembers your place and reminds you of al-Kahf on Fridays.',
    src: '/site/quran.webp',
    alt: 'The Qur’an reader in Dhikrly, showing Sūrat al-Ikhlāṣ with its translation',
  },
  {
    title: 'Adhkār that count with you.',
    body: 'Morning, evening, after prayer and before sleep. Each one shows its meaning, and a counter keeps track of the repetitions so your eyes can stay on the words.',
    src: '/site/adhkar.webp',
    alt: 'The adhkār reader in Dhikrly, with the Arabic, its meaning and a round counter',
  },
  {
    title: 'Make up missed prayers, one at a time.',
    body: 'Note what you owe once, add one each time you pray it, and see the date you will finish at the pace you choose.',
    src: '/site/qada.webp',
    alt: 'The qaḍāʾ tracker in Dhikrly, with prayers owed and a finish date',
  },
];

const PRIVACY = [
  ['No ads, ever.', 'There is no advertising in Dhikrly, and none is planned.'],
  ['Nothing you read or pray is tracked.', 'Prayers, readings and counts are not sent anywhere unless you sign in.'],
  ['Yours to keep.', 'Everything is stored on your phone first. Signing in only adds sync between your devices.'],
] as const;

const FREE = [
  'Prayer times for any city, with your calculation method',
  'The Qur’an with translation and recitation',
  'Adhkār and duʿāʾ, each with its source',
  'Qibla, tasbīḥ and qaḍāʾ',
  'Works offline once installed',
];

const SUPPORT = [
  'Pays for sync servers and Qur’an audio delivery',
  'Keeps the app free for people who can’t give',
  'Funds the native apps',
];

function bandLabel(key: BandKey, friday: boolean) {
  if (key === 'dhuhr' && friday) return 'Jumuʿah';
  return { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }[key];
}

function splitTime(label: string) {
  const [clock, meridiem = ''] = label.split(' ');
  return { clock, meridiem };
}

function Phone({
  src,
  alt,
  priority = false,
  className = 'w-[260px] md:w-[300px]',
}: {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`shrink-0 rounded-[38px] bg-[var(--device)] p-[7px] shadow-[0_30px_60px_rgba(10,12,18,0.18)] ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={780}
        height={1688}
        priority={priority}
        sizes="(min-width: 768px) 300px, 260px"
        className="block h-auto w-full rounded-[31px]"
      />
    </div>
  );
}

export default function HomePage() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');

  const showTimesFor = useCallback((loc: SalahLocation) => {
    const settings = getSalahSettings();
    setLocation(loc);
    calculatePrayerTimes(loc, new Date(), settings.calcMethod, settings.asrMethod)
      .then(setTimes)
      .catch(() => setTimes(null));
  }, []);

  useEffect(() => {
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    queueMicrotask(() => {
      setMounted(true);
      setDark(saved.dark);
      showTimesFor(getEffectiveLocation());
    });
    const tick = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(tick);
  }, [showTimesFor]);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: next });
      save(SETTINGS_KEY, { ...existing, dark: next });
      return next;
    });
  };

  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNote('This browser can’t share your location. Choose a city in the app instead.');
      return;
    }
    setLocating(true);
    setLocationNote('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        let city = 'your location';
        let country = '';
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
          );
          if (res.ok) {
            const data = await res.json();
            city = data.city || data.locality || data.principalSubdivision || city;
            country = data.countryName || '';
          }
        } catch {
          // Keep the generic label; the times are still right for the coordinates.
        }
        const loc: SalahLocation = { lat, lng, city, country, timezone };
        saveSalahSettings({ ...getSalahSettings(), location: loc });
        showTimesFor(loc);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationNote('Location wasn’t shared. You can choose a city in the app.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  };

  const tz = location?.timezone;
  const friday = mounted && new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: tz }).format(now) === 'Friday';
  const next = times ? getCurrentAndNextPrayer(times, now) : null;
  const minutesToNext = next ? Math.max(0, Math.round((next.nextTime.getTime() - now.getTime()) / 60_000)) : 0;
  const dateLine = mounted
    ? `${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(now)}, ${getHijriDayMonthYear(now, tz)}`
    : '';

  return (
    <SiteShell active="home" dark={dark} onToggleDark={toggleDark}>
      <PWAProvider dark={dark} />

      {/* Hero */}
      <section className={`${SITE_WRAP} grid items-start gap-10 pt-10 md:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:pt-20`}>
        <div className="lg:pt-10">
          <h1 className="text-[44px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink md:text-[68px] lg:text-[80px] lg:leading-[0.98]">
            Prayer times, the Qur’an and your adhkār, in one app.
          </h1>
          <p className="mt-4 max-w-[34ch] text-[18px] leading-relaxed text-ink-2 md:mt-6 md:text-[21px]">
            Free, without ads, and it works offline. On your phone, and in any browser.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row md:mt-8">
            <Link
              href="/download"
              className="inline-flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-tint px-6 text-[17px] font-semibold text-on-tint no-underline"
            >
              Install on your phone
            </Link>
            <Link
              href="/today"
              className="inline-flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-tint-soft px-6 text-[17px] font-semibold text-tint no-underline"
            >
              Use it in your browser
            </Link>
          </div>
        </div>
        <div className="relative flex h-[470px] justify-center overflow-hidden md:h-[600px]">
          <Phone
            src="/site/today-light.webp"
            alt="Today in Dhikrly: the next prayer, a countdown and the day’s prayers"
            priority
            className="relative z-[1] w-[260px] md:w-[270px]"
          />
          <Phone
            src="/site/today-dark.webp"
            alt=""
            priority
            className="-ml-20 mt-20 hidden w-[270px] sm:block"
          />
        </div>
      </section>

      {/* Today's times */}
      <section aria-labelledby="today-times" className={`${SITE_WRAP} pt-12 md:pt-24`}>
        <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-8">
          <h2 id="today-times" className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.035em] md:text-[44px]">
            {location ? `Today in ${location.city}` : 'Today'}
          </h2>
          <p suppressHydrationWarning className="text-[15px] text-ink-2 md:text-right md:text-[17px]">
            {dateLine}
            {dateLine && '. '}
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="cursor-pointer font-semibold text-tint disabled:text-ink-3"
            >
              {locating ? 'Finding you…' : 'Use my location'}
            </button>
          </p>
        </div>
        {locationNote && (
          <p role="status" className="mt-2 text-[15px] text-ink-2">
            {locationNote}
          </p>
        )}
        <ol className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {BAND.map((key) => {
            const isNext = next?.next === key;
            const time = times ? splitTime(formatTime(times[key], tz)) : null;
            return (
              <li
                key={key}
                className={`px-4 py-4 md:py-5 ${isNext ? 'border-t-[3px] border-tint bg-tint-soft' : 'border-t border-ink'}`}
              >
                <p className={`text-[14px] font-medium ${isNext ? 'text-tint' : 'text-ink-2'}`}>
                  {bandLabel(key, friday)}
                  {isNext && <>, next in {formatCountdown(minutesToNext)}</>}
                </p>
                <p
                  suppressHydrationWarning
                  className={`s-number mt-1 text-[34px] leading-[1.1] md:text-[40px] ${key === 'sunrise' ? 'text-ink-3' : 'text-ink'}`}
                >
                  {time ? time.clock : '–'}
                  {time && <span className="ml-1 text-[14px] font-medium tracking-normal text-ink-2">{time.meridiem}</span>}
                </p>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[14px] text-ink-2">
          Worked out on your device. In the app you can pick your city, method and Asr reckoning.
        </p>
      </section>

      {/* Features */}
      <section id="features" aria-label="What Dhikrly does" className="scroll-mt-24">
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            className={`${SITE_WRAP} grid items-center gap-7 pt-16 md:pt-28 lg:grid-cols-2 lg:gap-20`}
          >
            <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
              <div className="flex h-[440px] justify-center overflow-hidden rounded-[28px] bg-alt pt-10 md:h-[560px] md:pt-14">
                <Phone src={f.src} alt={f.alt} />
              </div>
            </div>
            <div className={i % 2 === 1 ? 'lg:order-1' : ''}>
              <h2 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.035em] md:text-[52px] md:leading-[1.04]">
                {f.title}
              </h2>
              <p className="mt-3 max-w-[44ch] text-[17px] leading-relaxed text-ink-2 md:mt-5 md:text-[20px]">
                {f.body}
              </p>
            </div>
          </div>
        ))}
        <p className={`${SITE_WRAP} mt-4 text-[14px] text-ink-3`}>
          Screens are from the app. The counts on them are examples.
        </p>
      </section>

      {/* Privacy */}
      <section aria-labelledby="privacy" className="mx-auto mt-16 w-full max-w-[1280px] md:mt-28 md:px-10 lg:px-20">
        <div className="bg-ink px-5 py-10 text-bg md:rounded-[32px] md:px-16 md:py-16">
          <h2 id="privacy" className="max-w-[20ch] text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] md:text-[52px]">
            Your prayers are between you and Allah. The app keeps it that way.
          </h2>
          <div className="mt-7 grid gap-5 md:mt-12 md:grid-cols-3 md:gap-10">
            {PRIVACY.map(([title, body]) => (
              <div key={title} className="border-t border-bg/30 pt-3.5">
                <p className="text-[19px] font-bold">{title}</p>
                <p className="mt-1.5 text-[16px] leading-relaxed text-bg/75">{body}</p>
              </div>
            ))}
          </div>
          <Link href="/privacy-policy" className="mt-8 inline-block text-[16px] font-semibold text-bg underline underline-offset-4">
            Read the privacy policy
          </Link>
        </div>
      </section>

      {/* Price */}
      <section aria-labelledby="price" className={`${SITE_WRAP} pt-16 md:pt-28`}>
        <h2 id="price" className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.04em] md:text-[52px]">
          Free, and it stays free.
        </h2>
        <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-ink-2 md:text-[19px]">
          Prayer, the Qur’an and adhkār are never behind a paywall. If you can give, your gift pays for what it costs to run.
        </p>
        <div className="mt-7 grid gap-10 md:mt-11 md:grid-cols-2 md:gap-16">
          <div className="border-t border-ink pt-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[28px] font-extrabold tracking-[-0.03em]">Free</h3>
              <span className="text-[18px] font-semibold">For everyone</span>
            </div>
            <ul className="mt-2">
              {FREE.map((item) => (
                <li key={item} className="border-b border-line py-3 text-[16.5px] leading-snug">{item}</li>
              ))}
            </ul>
            <Link
              href="/today"
              className="mt-5 inline-flex h-11 items-center rounded-[var(--radius-button)] bg-tint-soft px-[18px] text-[15px] font-semibold text-tint no-underline"
            >
              Start using Dhikrly
            </Link>
          </div>
          <div className="border-t-[3px] border-tint pt-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[28px] font-extrabold tracking-[-0.03em]">Support</h3>
              <span className="text-[18px] font-semibold text-tint">Any amount</span>
            </div>
            <ul className="mt-2">
              {SUPPORT.map((item) => (
                <li key={item} className="border-b border-line py-3 text-[16.5px] leading-snug">{item}</li>
              ))}
            </ul>
            <Link
              href="/pro"
              className="mt-5 inline-flex h-11 items-center rounded-[var(--radius-button)] bg-tint px-[18px] text-[15px] font-semibold text-on-tint no-underline"
            >
              Support Dhikrly
            </Link>
          </div>
        </div>
        <p className="mt-5 text-[15px] text-ink-2">
          Can’t give? Use it anyway, and keep us in your duʿāʾ.
        </p>
      </section>
    </SiteShell>
  );
}
