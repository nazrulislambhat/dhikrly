'use client';

import { appHref } from '@/lib/hosts';
import { COMMON_ADDITIVES, type HalalStatus } from '@/lib/halalData';
import type { MasjidItem } from '@/lib/masjids/types';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import { Tick } from '@/components/ui/Check';
import { Mark } from '@/components/ui/Mark';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PWAProvider from '@/components/PWAProvider';
import { SiteShell, SITE_WRAP } from '@/components/site/SiteShell';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { setThemeMode } from '@/lib/appearance';
import { getSalahSettings, saveSalahSettings } from '@/lib/salahStorage';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { getHijriDayMonthYear } from '@/lib/dates';
import type { PrayerTimesResult, SalahLocation } from '@/types/salah';

/*
 * The homepage is the visitor's own day. The hero is the next prayer where
 * they are, with the day drawn as a line and "now" on it. The rest of the
 * page walks from Fajr to the last third of the night, showing the part of
 * Dhikrly that belongs to each moment. Every time on the page is real.
 */

type Moment = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
const LINE: Moment[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const LABEL: Record<Moment, string> = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const CHAPTERS: { at: Moment; lead: string; title: string; body: string; src: string; alt: string }[] = [
  {
    at: 'fajr',
    lead: 'After Fajr',
    title: 'The morning adhkār, one at a time.',
    body: 'Each reading shows its Arabic and its meaning. Tap the circle as you recite and Dhikrly keeps count, so your eyes can stay on the words.',
    src: '/site/adhkar-3.webp',
    alt: 'The adhkār reader in Dhikrly, with the Arabic, its meaning and a round counter',
  },
  {
    at: 'dhuhr',
    lead: 'Through the day',
    title: 'The Qur’an, where you left off.',
    body: 'Arabic in Amiri with the meaning under every verse and recitation on tap. Close it mid-sūrah and it opens on the same verse next time.',
    src: '/site/quran.webp',
    alt: 'The Qur’an reader in Dhikrly, showing Sūrat al-Ikhlāṣ with its translation',
  },
  {
    at: 'asr',
    lead: 'If one was missed',
    title: 'Make it up, one prayer at a time.',
    body: 'Note what you owe once. Add one each time you pray it, and Dhikrly shows the date you will finish at the pace you choose.',
    src: '/site/qada-3.webp',
    alt: 'The qaḍāʾ tracker in Dhikrly, with prayers owed and a finish date',
  },
  {
    at: 'maghrib',
    lead: 'On Fridays',
    title: 'Sūrat al-Kahf, remembered for you.',
    body: 'Today shows the next prayer, how long until it, and the prayers you have kept. On Fridays it adds al-Kahf and the ṣalawāt until the sun sets.',
    src: '/site/today-light-3.webp',
    alt: 'Today in Dhikrly: the next prayer, a countdown and the day’s prayers',
  },
];

/** Splits a headline into words that rise one after another. */
function Words({ text }: { text: string }) {
  const words = text.split(' ');
  return (
    <span className="words">
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className="w" style={{ ['--i' as string]: i }}>
            <span>{w}</span>
          </span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </span>
  );
}

function Phone({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="reveal-phone w-[248px] shrink-0 rounded-[36px] bg-[var(--device)] p-[7px] md:w-[290px]">
      <Image src={src} alt={alt} width={780} height={1688} sizes="(min-width: 768px) 290px, 248px" className="block h-auto w-full rounded-[29px]" />
    </div>
  );
}

function untilWords(mins: number) {
  if (mins < 1) return 'now';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `in ${m} ${m === 1 ? 'minute' : 'minutes'}`;
  if (m === 0) return `in ${h} ${h === 1 ? 'hour' : 'hours'}`;
  return `in ${h} hr ${m} min`;
}

function Marker({ state, className = '' }: { state: 'next' | 'done' | 'later'; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-[5px] ${
        state === 'next' ? 'bg-tint' : state === 'done' ? 'bg-ink' : 'bg-fill'
      } ${className}`}
    />
  );
}

/**
 * The day line down the features section draws itself as you scroll, and each
 * moment's square lands as the line reaches it. Writes straight to the DOM, so
 * scrolling never re-renders the page. Off under reduced motion: the line is drawn.
 */
function useDayRail() {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>(':scope > li'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      list.style.setProperty('--rail', '1');
      items.forEach((li) => li.setAttribute('data-passed', ''));
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      // The pen sits a little below the middle of the screen.
      const pen = window.innerHeight * 0.6 - box.top;
      const progress = Math.min(1, Math.max(0, pen / box.height));
      list.style.setProperty('--rail', progress.toFixed(4));
      for (const li of items) {
        if (li.offsetTop + 8 <= pen) li.setAttribute('data-passed', '');
        else li.removeAttribute('data-passed');
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

const HALAL_EXAMPLES = [COMMON_ADDITIVES.e322, COMMON_ADDITIVES.e471, COMMON_ADDITIVES.e120];
const VERDICT: Record<HalalStatus, string> = { halal: 'Usually plant', mushbooh: 'Ask the maker', haram: 'Insect or harām' };

const FEATURES: { icon: DhikrlyIconName; title: string; body: string; href: string }[] = [
  { icon: 'mat', title: 'Prayer times', body: 'Worked out for where you are, with the time to the next prayer.', href: '/salah' },
  { icon: 'bell', title: 'Reminders', body: 'A chime for each prayer and the adhkār at the times you choose.', href: '/settings?tab=prayer' },
  { icon: 'book', title: 'The Qur’an', body: 'Arabic with its meaning, recitation, and where you left off.', href: '/quran' },
  { icon: 'beads', title: 'Adhkār and tasbīḥ', body: 'Morning and evening adhkār with sources, and a counter.', href: '/adhkar' },
  { icon: 'masjid', title: 'Masjid finder', body: 'The nearest mosques on a map, with directions.', href: '/masjids' },
  { icon: 'halal', title: 'Halal check', body: 'Scan a barcode or paste ingredients to see what’s in it.', href: '/halal' },
  { icon: 'qada', title: 'Qaḍāʾ', body: 'Count the prayers you owe and the date you’ll finish.', href: '/qada' },
  { icon: 'qibla', title: 'Qibla', body: 'The direction of the Kaaba from wherever you are.', href: '/qibla' },
];

const primaryLink = 's-btn s-btn--primary min-h-[52px] px-6 no-underline';
const secondaryLink = 's-btn s-btn--secondary min-h-[52px] px-6 no-underline';

export default function HomePage() {
  const railRef = useDayRail();
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [nearbyMasjids, setNearbyMasjids] = useState<MasjidItem[]>([]);
  const [masjidsLoading, setMasjidsLoading] = useState(true);
  const [masjidsError, setMasjidsError] = useState(false);

  const showTimesFor = useCallback((loc: SalahLocation) => {
    const settings = getSalahSettings();
    setLocation(loc);
    calculatePrayerTimes(loc, new Date(), settings.calcMethod, settings.asrMethod)
      .then(setTimes)
      .catch(() => setTimes(null));
  }, []);

  useEffect(() => {
    if (!mounted || !location) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      setMasjidsLoading(true);
      setMasjidsError(false);
    });
    fetch(`/api/masjids?lat=${location.lat}&lng=${location.lng}&rad=10000&min=5&widen=1`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { masjids?: MasjidItem[] };
        setNearbyMasjids(Array.isArray(data.masjids) ? data.masjids.slice(0, 3) : []);
        setMasjidsLoading(false);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setNearbyMasjids([]);
        setMasjidsError(true);
        setMasjidsLoading(false);
      });
    return () => controller.abort();
  }, [mounted, location]);

  useEffect(() => {
    const saved = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    queueMicrotask(() => {
      setMounted(true);
      setDark(saved.dark);
      showTimesFor(getEffectiveLocation());
    });
    const tick = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(tick);
  }, [showTimesFor]);

  const toggleDark = () => {
    setDark((prev) => setThemeMode(prev ? 'glaze' : 'night'));
  };

  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNote('This browser can’t share your location. You can choose a city in the app.');
      return;
    }
    setLocating(true);
    setLocationNote('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        let city = 'where you are';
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
          // The times are right for the coordinates even without a city name.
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
  const ready = mounted && !!times;
  const friday =
    mounted && new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: tz }).format(now) === 'Friday';
  const next = times ? getCurrentAndNextPrayer(times, now) : null;
  const minsToNext = next ? Math.max(0, Math.round((next.nextTime.getTime() - now.getTime()) / 60_000)) : 0;
  const nameOf = (m: Moment) => (m === 'dhuhr' && friday ? 'Jumuʿah' : LABEL[m]);
  const nextName = next ? nameOf(next.next as Moment) : '';
  const t = (m: Moment) => (times ? formatTime(times[m], tz) : '');
  const dateLine = mounted
    ? `${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(now)}, ${getHijriDayMonthYear(now, tz)}`
    : '';

  // The day line runs from half an hour before Fajr to an hour after Isha.
  const span = times ? { start: times.fajr.getTime() - 30 * 60_000, end: times.isha.getTime() + 60 * 60_000 } : null;
  const pos = (d: Date) => (span ? Math.min(1, Math.max(0, (d.getTime() - span.start) / (span.end - span.start))) : 0);
  const nowPos = pos(now);
  const stateOf = (m: Moment): 'next' | 'done' | 'later' =>
    !ready ? 'later' : next?.next === m ? 'next' : times![m].getTime() <= now.getTime() ? 'done' : 'later';

  return (
    <SiteShell active="home" dark={dark} onToggleDark={toggleDark}>
      <PWAProvider dark={dark} />

      {/* Hero: what Dhikrly is, what to do next, and the app itself. */}
      <section className={`${SITE_WRAP} pt-10 md:pt-20`} aria-labelledby="home-title">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16 [&>*]:min-w-0">
          <div>
            <h1
              id="home-title"
              className="max-w-[14ch] text-[44px] font-extrabold leading-[1] tracking-[-0.045em] text-ink md:text-[76px]"
            >
              <Words text="Prayer, the Qur’an and your adhkār, in one calm app." />
            </h1>
            <p className="mt-6 max-w-[44ch] text-[18px] leading-relaxed text-ink-2 md:text-[20px]">
              Prayer times with reminders, the Qur’an with its meaning and recitation, morning and evening adhkār, a masjid
              finder and a halal check. Free, without ads, and it works offline.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={appHref('/today')} className={primaryLink}>
                Open Dhikrly
              </Link>
              <Link href="/download" className={secondaryLink}>
                Get the Android app
              </Link>
            </div>
            <p className="mt-4 text-[15px] text-ink-2">
              Already use Dhikrly?{' '}
              <a href={appHref('/today?signin=1')} className="font-semibold text-tint no-underline">
                Sign in
              </a>{' '}
              and your prayers, Qur’an and counts follow you between the web and your phone.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end">
            <Phone src={dark ? '/site/today-dark-3.webp' : '/site/today-light-3.webp'} alt="Today in Dhikrly: the next prayer, a countdown and the tools" />
          </div>
        </div>
      </section>

      {/* A live taste of the app: the visitor's next prayer, worked out here. */}
      <section className={`${SITE_WRAP} pt-16 md:pt-24`} aria-labelledby="next-prayer">
        <div className="rounded-[var(--radius-card)] bg-alt px-6 py-7 md:px-10 md:py-9">
          <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between">
            <h2 id="next-prayer" className="text-[15px] font-semibold text-ink-2">
              Next prayer{location && mounted ? ` in ${location.city}` : ''}
            </h2>
            <p suppressHydrationWarning className="text-[14px] text-ink-2">
              {dateLine ? `${dateLine}. ` : ''}
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                className="cursor-pointer font-semibold text-tint disabled:text-ink-3"
              >
                {locating ? 'Finding you' : 'Use my location'}
              </button>
            </p>
          </div>
          {locationNote && (
            <p role="status" className="mt-1 text-[14px] text-ink-2">
              {locationNote}
            </p>
          )}
          <div className="mt-2 min-h-[64px] md:min-h-[80px]" aria-live="polite">
            {ready && next && (
              <p className="text-[36px] font-extrabold leading-tight tracking-[-0.04em] text-ink md:text-[56px]">
                {nextName}{' '}
                <span key={minsToNext} className="num-roll text-tint">
                  {untilWords(minsToNext)}
                </span>
                <span className="mt-1 block text-[16px] font-medium tracking-normal text-ink-2 md:ml-3 md:mt-0 md:inline md:text-[20px]">
                  at {formatTime(next.nextTime, tz)}
                </span>
              </p>
            )}
          </div>
        {/* The day as a line, with now on it. */}
        <div className="relative mt-12 pb-[86px] md:mt-12 md:pb-12" aria-hidden="true">
          <div className="h-[2px] rounded-full bg-line-2" />
          {ready && (
            <>
              <div className="bar-fill absolute left-0 top-0 h-[2px] rounded-full bg-ink" style={{ width: `${nowPos * 100}%` }} />
              {LINE.map((m, idx) => {
                const s = stateOf(m);
                // On narrow screens alternate label rows so close times don't collide.
                const low = idx % 2 === 1;
                return (
                  <div key={m} className="absolute top-0" style={{ left: `${pos(times![m]) * 100}%` }}>
                    <Marker state={m === 'sunrise' && s === 'later' ? 'later' : s} className="absolute -left-[6px] -top-[5px] h-3 w-3 !rounded-[4px]" />
                    <span
                      className={`absolute -translate-x-1/2 whitespace-nowrap text-center text-[11px] leading-tight md:top-4 md:text-[14px] ${low ? 'top-[46px]' : 'top-4'} ${
                        s === 'next' ? 'font-semibold text-tint' : m === 'sunrise' ? 'text-ink-3' : 'text-ink-2'
                      } ${m === 'sunrise' ? 'hidden sm:block' : ''}`}
                    >
                      {nameOf(m)}
                      <span className="block tabular-nums">{t(m).replace(/ [AP]M$/, '')}</span>
                    </span>
                  </div>
                );
              })}
              <div className="absolute top-0" style={{ left: `${nowPos * 100}%` }}>
                <span className="now-dot absolute -left-[9px] -top-[8px] block h-[18px] w-[18px] rounded-full border-[3px] border-bg bg-tint" />
                <span className="absolute -top-9 -translate-x-1/2 whitespace-nowrap rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-on-tint md:text-[12px]">
                  Now
                </span>
              </div>
            </>
          )}
        </div>

        </div>
      </section>

      {/* What it does, at a glance. */}
      <section id="features" className={`${SITE_WRAP} scroll-mt-24 pt-16 md:pt-24`} aria-labelledby="features-title">
        <h2 id="features-title" className="max-w-[20ch] text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] text-ink md:text-[48px]">
          Everything for the day, in one place.
        </h2>
        <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Link
                href={appHref(f.href)}
                className="tool-tile flex h-full flex-col gap-4 rounded-[var(--radius-card)] bg-alt p-5 text-ink no-underline"
              >
                <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-[12px] bg-bg text-tint">
                  <DhikrlyIcon name={f.icon} size={24} />
                </span>
                <span>
                  <span className="block text-[17px] font-bold tracking-[-0.01em]">{f.title}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-ink-2">{f.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Pro: the Halal scanner. */}
      <section id="halal" className={`${SITE_WRAP} scroll-mt-24 pt-16 md:pt-24`} aria-labelledby="halal-scanner">
        <div className="tint-panel overflow-hidden rounded-[32px]">
          <div className="grid grid-cols-1 gap-10 px-6 py-12 md:px-16 md:py-20 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 [&>*]:min-w-0">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-fill px-3 py-1 text-[13px] font-semibold text-ink">
                Dhikrly Pro
              </p>
              <h2 id="halal-scanner" className="mt-4 max-w-[16ch] text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink md:text-[64px]">
                Know what’s in it before you eat it.
              </h2>
              <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-ink-2 md:text-[19px]">
                Point your camera at a barcode, upload a photo, or type an E-number. The Halal scanner reads the ingredients and
                tells you, in plain words, which additives are plant based, which come from insects or animals, and which to ask
                the maker about.
              </p>
              <ul className="mt-6 grid max-w-[520px] gap-2.5 text-[16px] text-ink">
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-ink" />Barcode, photo or E-number</li>
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-ink" />The source and the reason for every flag</li>
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-ink" />Works in the shop, on your phone</li>
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={appHref('/halal')} className="s-btn s-btn--primary min-h-[52px] px-6 no-underline">
                  Try the scanner
                </Link>
                <Link href="/pro" className="s-quiet text-[16px] text-ink no-underline">
                  What Pro includes
                </Link>
              </div>
            </div>

            {/* A scan result, drawn from the scanner's own additive list. */}
            <div aria-hidden="true" className="reveal-scan mx-auto w-full max-w-[400px] rounded-[28px] bg-alt p-4">
              <div className="relative grid h-[150px] place-items-center rounded-[20px] border-2 border-line-2">
                <div className="flex h-[62px] items-end gap-[3px]">
                  {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2].map((w, i) => (
                    <span key={i} className="h-full bg-ink" style={{ width: w * 2 }} />
                  ))}
                </div>
                <span className="reveal-scan-line absolute inset-x-6 top-1/2 h-[2px] -translate-y-1/2 bg-ink opacity-80" />
              </div>
              <ul className="mt-3 grid grid-cols-1 gap-2">
                {HALAL_EXAMPLES.map((a) => (
                  <li key={a.code} className="reveal-scan-row flex min-w-0 items-center justify-between gap-3 rounded-[14px] bg-bg px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold text-ink">{a.code}</span>
                      <span className="block truncate text-[13px] text-ink-2">{a.name}</span>
                    </span>
                    <span className="shrink-0 text-[13px] font-semibold text-ink">{VERDICT[a.status]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Masjid finder: nearby mosques verified and sorted nearest first. */}
      <section id="masjids" className={`${SITE_WRAP} scroll-mt-24 pt-12 md:pt-16`} aria-labelledby="masjid-finder">
        <div className="rounded-[32px] bg-alt px-6 py-12 md:px-16 md:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 [&>*]:min-w-0">
            <div>
              <p className="text-[15px] font-semibold text-tint md:text-[17px]">
                Masjid finder
              </p>
              <h2 id="masjid-finder" className="mt-3 max-w-[16ch] text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink md:text-[64px]">
                Find the nearest masjid wherever you land.
              </h2>
              <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-ink-2 md:text-[19px]">
                Searches Masjid Near Me and OpenStreetMap around your location, checks coordinates and radius limits, and lists verified mosques sorted nearest first.
              </p>
              <ul className="mt-6 grid max-w-[520px] gap-2.5 text-[16px] text-ink">
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-tint" />Straight-line distances sorted nearest first</li>
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-tint" />Combined results from Masjid Near Me and OpenStreetMap</li>
                <li className="flex items-start gap-3"><Tick size={18} className="mt-1 text-tint" />Walking and driving directions in Google Maps or Apple Maps</li>
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={appHref('/masjids')} className={primaryLink}>
                  Find masjids nearby
                </Link>
                <Link href={appHref('/salah')} className="s-quiet text-[16px] text-ink no-underline">
                  See prayer times
                </Link>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[420px]">
              <div className="flex items-center justify-between gap-3 px-1 pb-3">
                <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                  <DhikrlyIcon name="masjid" size={18} className="text-tint" />
                  <span suppressHydrationWarning>
                    {ready && location ? `Nearest to ${location.city}` : 'Nearest masjids'}
                  </span>
                </span>
                <span suppressHydrationWarning className="text-[13px] font-medium text-ink-2">
                  {masjidsLoading ? 'Checking…' : nearbyMasjids.length > 0 ? 'Sorted by distance' : 'Live lookup'}
                </span>
              </div>

              {masjidsLoading ? (
                <ul className="grid grid-cols-1 gap-2.5" aria-hidden="true">
                  {[0, 1, 2].map((slot) => (
                    <li key={slot} className="flex items-center gap-3.5 rounded-[16px] bg-bg px-4 py-3.5">
                      <span className="h-[26px] w-[26px] shrink-0 rounded-[8px] bg-fill" />
                      <span className="min-w-0 flex-1 space-y-2">
                        <span className="block h-3.5 w-3/4 rounded bg-fill" />
                        <span className="block h-3 w-1/2 rounded bg-fill" />
                      </span>
                      <span className="h-3.5 w-12 shrink-0 rounded bg-fill" />
                    </li>
                  ))}
                </ul>
              ) : masjidsError || nearbyMasjids.length === 0 ? (
                <div className="rounded-[16px] bg-bg px-5 py-6 text-[14px] leading-relaxed text-ink-2">
                  Open the Masjid Finder to detect your location or choose a city and view nearby mosques on the map.
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-2.5">
                  {nearbyMasjids.map((m, idx) => (
                    <li key={m.id} className="flex min-w-0 items-center gap-3.5 rounded-[16px] bg-bg px-4 py-3.5">
                      <Mark size={26} state={idx === 0 ? 'next' : 'later'}>
                        {idx + 1}
                      </Mark>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold text-ink">{m.name}</span>
                        <span className="block truncate text-[13px] text-ink-2">{m.address}</span>
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <span className={`block text-[14px] font-bold ${idx === 0 ? 'text-tint' : 'text-ink'}`}>
                          {m.distance < 1 ? `${m.distance.toFixed(2)} km` : `${m.distance.toFixed(1)} km`}
                        </span>
                        {m.cardinal && (
                          <span className="block text-[12px] text-ink-2">{m.cardinal}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* The day, chapter by chapter, on a line down the page. */}
      <section id="through-the-day" aria-label="What Dhikrly does through the day" className={`${SITE_WRAP} scroll-mt-24 pt-20 md:pt-32`}>
        <ol ref={railRef} className="day-rail relative">
          <span aria-hidden="true" className="absolute bottom-0 left-[7px] top-2 w-[2px] bg-line md:left-[9px]" />
          <span aria-hidden="true" className="day-rail-fill absolute bottom-0 left-[7px] top-2 w-[2px] bg-ink md:left-[9px]" />
          {CHAPTERS.map((c, i) => {
            const s = stateOf(c.at);
            return (
              <li key={c.at} className={`reveal-chapter relative grid gap-8 pl-10 md:pl-16 lg:grid-cols-[1fr_auto] lg:gap-20 ${i > 0 ? 'mt-20 md:mt-32' : ''}`}>
                <Marker state={s} className="rail-marker absolute left-0 top-1.5 h-4 w-4 md:h-5 md:w-5" />
                <div className="max-w-[560px] lg:pt-1">
                  <p suppressHydrationWarning className={`reveal-lead text-[15px] font-semibold md:text-[17px] ${s === 'next' ? 'text-tint' : 'text-ink-2'}`}>
                    {c.lead}
                    {ready && (
                      <span className="tabular-nums">
                        {c.at === 'maghrib' ? `, until ${t('maghrib')}` : `, from ${t(c.at)}`}
                      </span>
                    )}
                  </p>
                  <h2 className="mt-2 text-[32px] font-extrabold leading-[1.04] tracking-[-0.04em] text-ink md:text-[56px]">{c.title}</h2>
                  <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-ink-2 md:text-[19px]">{c.body}</p>
                </div>
                <div className="flex h-[420px] justify-center overflow-hidden rounded-[28px] bg-alt pt-9 md:h-[520px] lg:w-[460px] md:pt-12">
                  <Phone src={c.src} alt={c.alt} />
                </div>
              </li>
            );
          })}

          {/* Night: what Dhikrly doesn't do, said plainly. */}
          <li className="relative mt-20 pl-10 md:mt-32 md:pl-16">
            <Marker state={stateOf('isha')} className="rail-marker absolute left-0 top-1.5 h-4 w-4 md:h-5 md:w-5" />
            <p suppressHydrationWarning className="text-[15px] font-semibold text-ink-2 md:text-[17px]">
              After Isha{ready && <span className="tabular-nums">, from {t('isha')}</span>}
            </p>
            <h2 className="mt-2 max-w-[18ch] text-[32px] font-extrabold leading-[1.04] tracking-[-0.04em] text-ink md:text-[56px]">
              Your prayers stay between you and Allah.
            </h2>
            <dl className="mt-8 grid max-w-[920px] gap-x-10 gap-y-6 md:grid-cols-3">
              {[
                ['No ads', 'Not now, and none planned.'],
                ['Nothing watched', 'What you read, count and pray isn’t sent anywhere unless you sign in to sync.'],
                ['Free for everyone', 'Prayer, the Qur’an and adhkār are never behind a paywall. People who can give keep it running.'],
              ].map(([k, v]) => (
                <div key={k} className="reveal-rule border-t border-ink pt-3">
                  <dt className="text-[17px] font-bold text-ink">{k}</dt>
                  <dd className="mt-1 text-[16px] leading-relaxed text-ink-2">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <Link href="/privacy-policy" className="reveal-link font-semibold text-tint no-underline">
                Read the privacy policy
              </Link>
              <Link href="/pro" className="reveal-link font-semibold text-tint no-underline">
                Support Dhikrly
              </Link>
            </p>
          </li>
        </ol>
      </section>

      {/* Close on the last third of the night. */}
      <section className={`${SITE_WRAP} pt-24 md:pt-36`} aria-labelledby="last-third">
        <div className="rounded-[32px] bg-alt px-6 py-12 md:px-16 md:py-20">
          <p suppressHydrationWarning className="text-[15px] font-semibold text-ink-2 md:text-[17px]">
            {ready && location ? `Tonight in ${location.city}` : 'Tonight'}
          </p>
          <h2 id="last-third" suppressHydrationWarning className="mt-2 max-w-[20ch] text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink md:text-[72px]">
            {ready ? (
              <>
                The last third of the night begins at{' '}
                <span className="text-tint">{formatTime(times!.lastThirdOfNight, tz)}</span>.
              </>
            ) : (
              'The last third of the night.'
            )}
          </h2>
          <p className="mt-5 max-w-[48ch] text-[17px] leading-relaxed text-ink-2 md:text-[19px]">
            Dhikrly knows the time wherever you are, and keeps the next thing to remember close.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Link href={appHref('/today')} className={primaryLink}>
              Open Dhikrly
            </Link>
            <Link href="/download" className={secondaryLink}>
              Install on your phone
            </Link>
          </div>
        </div>
        <p className="mt-4 text-[14px] text-ink-3">
          Screens are from the app, and the counts on them are examples. Times are worked out on your device.
        </p>
      </section>
    </SiteShell>
  );
}
