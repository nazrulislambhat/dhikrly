'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { PublicShell } from '@/components/zellige/PublicShell';
import {
  KhatamStar,
  type StarStateVariant,
} from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings, isPrayed } from '@/lib/salahStorage';
import { useSalahLog } from '@/hooks/useSalahLog';
import { useAuth } from '@/hooks/useAuth';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import {
  calculatePrayerTimes,
  formatTime,
  getCurrentAndNextPrayer,
} from '@/lib/prayerTimes';
import { getDateKey, getHijriDate } from '@/lib/dates';
import type {
  PrayerName,
  PrayerTimesResult,
  SalahLocation,
} from '@/types/salah';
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

type ShowcaseTab = 'tasbeeh' | 'quran' | 'adhkar' | 'qibla';

const SHOWCASE_TABS: {
  id: ShowcaseTab;
  label: string;
  sub: string;
  star: StarStateVariant;
}[] = [
  {
    id: 'tasbeeh',
    label: 'Live Tasbīḥ',
    sub: 'Tactile dhikr counter & 33-bead cycle',
    star: 'next',
  },
  {
    id: 'quran',
    label: 'Word-by-word Qur’ān',
    sub: 'Tap any word for root meaning & recitation',
    star: 'prayed',
  },
  {
    id: 'adhkar',
    label: 'Authentic Adhkār',
    sub: 'Morning & evening remembrances with sources',
    star: 'qibla',
  },
  {
    id: 'qibla',
    label: 'Offline Qibla',
    sub: 'Precision Kaʿbah bearing without signal',
    star: 'qibla',
  },
];

const QURAN_SHOWCASE_WORDS = [
  { ar: 'أَلَا', tr: 'Alā', en: 'Unquestionably', root: 'أ ل ا' },
  { ar: 'بِذِكْرِ', tr: 'bi-dhikri', en: 'in the remembrance', root: 'ذ ك ر' },
  { ar: 'اللَّهِ', tr: 'Allāhi', en: 'of Allah', root: 'أ ل ه' },
  {
    ar: 'تَطْمَئِنُّ',
    tr: 'taṭma’innu',
    en: 'do find assured rest',
    root: 'ط م أ ن',
  },
  { ar: 'الْقُلُوبُ', tr: 'al-qulūb', en: 'the hearts', root: 'ق ل ب' },
];

const ADHKAR_SHOWCASE_ITEMS = [
  {
    id: 'tasbih-100',
    ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    en: 'Glory be to Allah and praise Him.',
    source: 'Ṣaḥīḥ Muslim 2692',
    count: '100×',
  },
  {
    id: 'rida',
    ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ نَبِيًّا',
    en: 'I am pleased with Allah as my Lord, with Islam as my religion, and with Muḥammad as my Prophet.',
    source: 'Sunan Abī Dāwūd 5072',
    count: '3×',
  },
  {
    id: 'sayyid',
    ar: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ',
    en: 'Allah is sufficient for me; there is none worthy of worship besides Him, in Him I place my trust.',
    source: 'Sunan Abī Dāwūd 5081',
    count: '7×',
  },
];

type ToolCategory = 'all' | 'worship' | 'study' | 'seasons';

const ECOSYSTEM_TOOLS: {
  href: string;
  title: string;
  desc: string;
  category: Exclude<ToolCategory, 'all'>;
  star: StarStateVariant;
}[] = [
  {
    href: '/tadabbur',
    title: 'Tadabbur Notes',
    desc: 'Journal personal reflections beside any verse.',
    category: 'study',
    star: 'next',
  },
  {
    href: '/names',
    title: 'The 99 Names',
    desc: 'Contemplate Asmāʾ Allāh al-Ḥusnā with meanings.',
    category: 'study',
    star: 'prayed',
  },
  {
    href: '/sunnah',
    title: 'Daily Sunnah',
    desc: 'Calm checklists for Friday & daily prophetic habits.',
    category: 'worship',
    star: 'qibla',
  },
  {
    href: '/masjids',
    title: 'Local Masjids',
    desc: 'Store jamāʿah timings for your neighbourhood mosques.',
    category: 'worship',
    star: 'prayed',
  },
  {
    href: '/insights',
    title: 'Worship Insights',
    desc: 'Calm prayer and Qur’ān continuity without streak anxiety.',
    category: 'worship',
    star: 'prayed',
  },
  {
    href: '/ramadan',
    title: 'Ramaḍān Hub',
    desc: 'Suḥūr, Ifṭār countdowns, and Khatmah pacing.',
    category: 'seasons',
    star: 'next',
  },
  {
    href: '/umrah',
    title: 'Ḥajj & ʿUmrah',
    desc: 'Step-by-step Ṭawāf & Saʿī tracker with authentic duʿāʾ.',
    category: 'seasons',
    star: 'qibla',
  },
  {
    href: '/zakat',
    title: 'Zakāt Estimator',
    desc: 'Private local calculations from current gold & silver niṣāb.',
    category: 'seasons',
    star: 'next',
  },
  {
    href: '/halal',
    title: 'Halal Scanner',
    desc: 'Instant barcode and E-number additive lookups.',
    category: 'study',
    star: 'prayed',
  },
  {
    href: '/books',
    title: 'Sacred Library',
    desc: 'Curated classical texts, Seerah, and ḥadīth collections.',
    category: 'study',
    star: 'later',
  },
  {
    href: '/ambient',
    title: 'Ambient Focus',
    desc: 'Procedural rain, desert wind, and breathing pacers.',
    category: 'worship',
    star: 'qibla',
  },
  {
    href: '/settings',
    title: 'Sync & Offline Vault',
    desc: 'Manage encrypted Supabase sync and offline Qur’ān packs.',
    category: 'seasons',
    star: 'later',
  },
];

const ARCHITECTURAL_PILLARS = [
  {
    star: 'prayed' as const,
    label: 'Calibrated timing',
    title: 'Every masjid, every city',
    body: 'Astronomical ephemeris calculates Fajr through ʿIshāʾ locally for MWL, ISNA, Umm al-Qura and Karachi, with custom jamāʿah offsets saved on your phone.',
  },
  {
    star: 'next' as const,
    label: 'Offline first engine',
    title: 'Built for flights and basement musallās',
    body: 'Download full Sūrah text, word-by-word meanings, and multi-reciter audio directly into IndexedDB and CacheStorage. Nothing depends on cell reception.',
  },
  {
    star: 'qibla' as const,
    label: '100% Free Waqf',
    title: 'Zero ads. Zero paywalls.',
    body: 'Every Qur’ān tool, 10k Istighfār focus mode, and cloud sync feature is free forever for the Ummah—with authentic sources cited beside every Arabic text.',
  },
];

const REFLECTION_QUOTES = [
  {
    ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    en: 'Unquestionably, by the remembrance of Allah do hearts find rest.',
    source: 'Sūrah Ar-Raʿd 13:28',
  },
  {
    ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    source: 'Sūrah Al-Baqarah 2:152',
  },
  {
    ar: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    en: 'The most beloved of deeds to Allah are those that are most consistent, even if they are small.',
    source: 'Ṣaḥīḥ Muslim 782',
  },
];

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');

  const todayKey = useMemo(() => getDateKey(now), [now]);
  const {
    log: salahLog,
    updatePrayer,
    updateSettings: updateSalahSettings,
  } = useSalahLog(todayKey);

  // Interactive landing states
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseTab>('tasbeeh');
  const [demoTasbihCount, setDemoTasbihCount] = useState(7);
  const [selectedQuranWordIdx, setSelectedQuranWordIdx] = useState(1);
  const [checkedAdhkarIds, setCheckedAdhkarIds] = useState<string[]>([
    'tasbih-100',
  ]);
  const [demoHeading, setDemoHeading] = useState(134);
  const [toolFilter, setToolFilter] = useState<ToolCategory>('all');
  const [quoteIndex, setQuoteIndex] = useState(0);

  const { user } = useAuth();
  const pageRef = useRef<HTMLDivElement>(null);

  const openAuthPrompt = (view: 'signin' | 'signup') => {
    window.dispatchEvent(
      new CustomEvent('dhikrly:open-auth', { detail: view }),
    );
  };

  const applyResolvedLocation = useCallback(
    (loc: SalahLocation, persist = false) => {
      setLocation(loc);
      const settings = getSalahSettings();
      if (persist) {
        updateSalahSettings({ location: loc });
      }
      calculatePrayerTimes(
        loc,
        new Date(),
        settings.calcMethod,
        settings.asrMethod,
      )
        .then((res) => setTimes(res))
        .catch(() => {});
    },
    [updateSalahSettings],
  );

  const detectCurrentLocation = useCallback(
    (silent = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (!silent) setLocationStatus('Geolocation unavailable');
        return;
      }
      if (!silent) {
        setLocating(true);
        setLocationStatus('');
      }
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          let city = 'Current location';
          let country = '';

          try {
            const bdcRes = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            );
            if (bdcRes.ok) {
              const bdcData = await bdcRes.json();
              city =
                bdcData.city ||
                bdcData.locality ||
                bdcData.principalSubdivision ||
                city;
              country = bdcData.countryName || '';
            }
          } catch {
            // Fall back cleanly to resolved timezone city label
          }

          applyResolvedLocation({ lat, lng, city, country, timezone }, true);
          setLocating(false);
          setLocationStatus('');
        },
        () => {
          setLocating(false);
          if (!silent) {
            setLocationStatus('Location permission denied');
          }
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
      );
    },
    [applyResolvedLocation],
  );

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

    // Silently refresh exact GPS city when geolocation permission is already granted
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (active && perm.state === 'granted') {
            detectCurrentLocation(true);
          }
        })
        .catch(() => {});
    }

    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      active = false;
      clearInterval(ticker);
    };
  }, [detectCurrentLocation]);

  // Progressive scroll-reveal observer across page sections
  useEffect(() => {
    const container = pageRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    container.setAttribute('data-reveal-ready', 'true');
    const targets = Array.from(
      container.querySelectorAll<HTMLElement>('.z-reveal'),
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, []);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      const existing = load<Record<string, unknown>>(SETTINGS_KEY, {});
      save(SETTINGS_KEY, { ...existing, dark: next });
      return next;
    });
  };

  const { current, next, nextTime } = times
    ? getCurrentAndNextPrayer(times, now)
    : {
        current: null as PrayerName | null,
        next: 'asr' as PrayerName,
        nextTime: null as Date | null,
      };

  const nextPrayerHeading =
    mounted && times && nextTime
      ? `${PRAYER_LABELS[next].en} at ${formatTime(nextTime, location?.timezone)}`
      : 'Every prayer on time';

  const liveClockLabel = mounted
    ? now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZone: location?.timezone,
      })
    : '';

  let countdownLabel = '';
  if (mounted && times && nextTime) {
    const diffSec = Math.max(
      0,
      Math.floor((nextTime.getTime() - now.getTime()) / 1000),
    );
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    countdownLabel =
      hrs > 0
        ? `in ${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
        : `in ${mins}m ${String(secs).padStart(2, '0')}s`;
  }

  const prayedCount = mounted
    ? HERO_PRAYERS.filter((pKey) => isPrayed(salahLog.prayers[pKey])).length
    : 2;

  const prayerRows =
    mounted && times
      ? HERO_PRAYERS.map((pKey, idx) => {
          const pDate = times[pKey];
          const checked = isPrayed(salahLog.prayers[pKey]);
          const nextIdx = HERO_PRAYERS.indexOf(next);
          const isNextOrCurrent =
            pKey === next || (pKey === current && !checked);
          const isPassed =
            (nextIdx === -1 ? true : idx < nextIdx) && pKey !== current;
          const starState: StarStateVariant = checked
            ? 'prayed'
            : isNextOrCurrent
              ? 'next'
              : isPassed
                ? 'missed'
                : 'later';
          return {
            key: pKey,
            label: PRAYER_LABELS[pKey].en,
            time: formatTime(pDate, location?.timezone).replace(
              /\s?(AM|PM)$/i,
              '',
            ),
            checked,
            starState,
          };
        })
      : FALLBACK_ROWS.map((row) => ({
          ...row,
          checked: row.key === 'fajr' || row.key === 'dhuhr',
          starState:
            row.key === 'fajr' || row.key === 'dhuhr'
              ? ('prayed' as const)
              : row.key === 'asr'
                ? ('next' as const)
                : ('later' as const),
        }));

  const filteredTools =
    toolFilter === 'all'
      ? ECOSYSTEM_TOOLS
      : ECOSYSTEM_TOOLS.filter((tool) => tool.category === toolFilter);

  const qiblaTargetBearing = 136;
  const qiblaDiff = Math.abs(
    ((demoHeading - qiblaTargetBearing + 540) % 360) - 180,
  );
  const demoQiblaAligned = qiblaDiff <= 6;
  const activeQuote = REFLECTION_QUOTES[quoteIndex] ?? REFLECTION_QUOTES[0];

  const toggleAdhkarShowcase = (id: string) => {
    setCheckedAdhkarIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <PublicShell
      active="home"
      dark={dark}
      onToggleDark={toggleDark}
      footerFlush
    >
      <div ref={pageRef}>
        {/* ── 1. Hero Split Band matching Zellige 01-landing mockup (full-bleed backgrounds, 1920px content max) ── */}
        <section className="relative w-full border-b border-hairline bg-cobalt overflow-hidden">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-1/2 right-0 z-pattern-cobalt z-pattern-drift"
          />
          <div className="relative z-10 mx-auto w-full max-w-[1920px] grid grid-cols-1 lg:grid-cols-2 lg:min-h-[calc(100svh-4rem)] lg:items-center">
            {/* Left Cobalt Statement Panel */}
            <div className="bg-cobalt text-on-cobalt px-4 sm:px-10 lg:pl-20 lg:pr-12 min-[1440px]:pl-[135px] min-[1440px]:pr-14 py-12 sm:py-16 lg:py-20 flex flex-col justify-between">
              <div className="max-w-xl">
                <h1 className="z-hero-rise font-display text-[44px] sm:text-[56px] lg:text-[68px] font-bold leading-[1.02] tracking-tight text-on-cobalt">
                  Every prayer in its place.
                </h1>
                <p className="z-hero-rise z-hero-delay-1 mt-5 text-[16px] sm:text-[18px] leading-relaxed text-on-cobalt/85 max-w-md">
                  Prayer times, adhkār, the Qur’ān and a tasbīḥ that keep your
                  day in order, the way a tiled wall keeps its pattern.
                </p>

                <div className="z-hero-rise z-hero-delay-2 mt-8 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/salah"
                      className="z-pill z-pill-saffron h-11 px-6 text-[14px] font-semibold no-underline transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <span>Start for free</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                    <Link
                      href="/download"
                      className="z-pill h-11 px-6 text-[14px] border-[1.5px] border-on-cobalt/55 bg-transparent text-on-cobalt hover:bg-on-cobalt/10 no-underline transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Install on your phone
                    </Link>
                  </div>
                  <p className="text-[12px] font-medium text-on-cobalt/85">
                    {user ? (
                      <span>
                        Signed in and syncing across your devices.{' '}
                        <Link
                          href="/settings"
                          className="underline underline-offset-4 text-saffron hover:text-white"
                        >
                          Manage sync
                        </Link>
                      </span>
                    ) : (
                      <span>
                        Full web app inside —{' '}
                        <button
                          type="button"
                          onClick={() => openAuthPrompt('signup')}
                          className="underline underline-offset-4 text-saffron hover:text-white bg-transparent border-0 p-0 cursor-pointer font-semibold"
                        >
                          create a free account to save your progress
                        </button>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="z-hero-rise z-hero-delay-4 mt-8 pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-medium text-on-cobalt/80">
                <span>Free, no ads</span>
                <span>Works offline</span>
                <span>Arabic, English, Urdu</span>
              </div>
            </div>

            {/* Right Zellige Tile Wall + Live Interactive Framed Worship Card */}
            <div className="relative px-4 sm:px-10 lg:pr-20 lg:pl-12 min-[1440px]:pr-[135px] min-[1440px]:pl-14 py-8 sm:py-10 lg:py-14 flex items-center justify-center lg:justify-end">
              <div
                aria-hidden="true"
                className="lg:hidden absolute inset-0 z-pattern-cobalt z-pattern-drift"
              />
              <div
                role="region"
                aria-label="Live Ṣalāh times and daily prayer tracker"
                className="relative z-10 z-hero-rise z-hero-delay-2 w-full max-w-[460px] rounded-[24px] sm:rounded-[26px] bg-cobalt-deep p-[7px] sm:p-[10px]"
              >
                <div className="rounded-[18px] bg-page p-4 sm:p-6 text-ink space-y-4 sm:space-y-5">
                  {/* Top Meta Bar: Live GPS Location Button + Live Clock & Hijri Date */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <button
                      type="button"
                      onClick={() => detectCurrentLocation(false)}
                      disabled={locating}
                      title="Detect current GPS location"
                      aria-label="Update current location using GPS"
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-tile px-2.5 py-1 text-[11px] sm:text-[12px] font-semibold text-ink hover:border-cobalt hover:text-cobalt transition-colors cursor-pointer disabled:opacity-60 min-w-0 max-w-full"
                    >
                      {locating ? (
                        <Loader2
                          className="h-3 w-3 animate-spin text-cobalt shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <LocateFixed
                          className="h-3 w-3 text-cobalt shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span suppressHydrationWarning className="truncate">
                        {mounted && location?.city ? location.city : 'Makkah'}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 text-ink-3 font-medium">
                      {liveClockLabel && (
                        <span
                          suppressHydrationWarning
                          data-testid="hero-live-clock"
                          className="font-mono text-[11px] sm:text-[12px] font-semibold text-ink tabular-nums"
                        >
                          {liveClockLabel}
                        </span>
                      )}
                      <span className="text-ink-3/60">·</span>
                      <span
                        suppressHydrationWarning
                        className="text-[11px] sm:text-[12px] truncate"
                      >
                        {mounted ? getHijriDate() : 'Rajab 1448 AH'}
                      </span>
                    </div>
                  </div>

                  {locationStatus && (
                    <p
                      role="status"
                      className="text-[11px] text-garnet font-medium"
                    >
                      {locationStatus}
                    </p>
                  )}

                  {/* Next Prayer Heading + Live Second Countdown */}
                  <div className="space-y-1">
                    <div
                      suppressHydrationWarning
                      className="font-display text-[24px] sm:text-[32px] font-bold tracking-tight text-ink leading-tight"
                    >
                      {nextPrayerHeading}
                    </div>
                    {countdownLabel && (
                      <p
                        suppressHydrationWarning
                        className="text-[12px] sm:text-[13px] font-medium text-cobalt tabular-nums"
                      >
                        {PRAYER_LABELS[next].en} starts {countdownLabel}
                      </p>
                    )}
                  </div>

                  {/* Responsive Interactive 5-Prayer Checklist Grid */}
                  <div className="grid grid-cols-5 gap-1 sm:gap-2 pt-0.5 text-center">
                    {prayerRows.map((row) => (
                      <button
                        key={row.key}
                        type="button"
                        onClick={() =>
                          updatePrayer(row.key, row.checked ? null : 'prayed')
                        }
                        aria-pressed={row.checked}
                        aria-label={`${row.checked ? 'Unmark' : 'Mark'} ${row.label} (${row.time}) as prayed`}
                        data-testid={`hero-prayer-btn-${row.key}`}
                        className={`group flex flex-col items-center justify-center min-h-[72px] rounded-[14px] px-1 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron ${
                          row.checked
                            ? 'bg-cobalt-soft/75'
                            : 'hover:bg-tile active:scale-95'
                        }`}
                      >
                        <KhatamStar
                          state={row.starState}
                          size={32}
                          className={`transition-transform duration-200 group-hover:scale-105 ${
                            row.starState === 'next' ? 'z-star-breathe' : ''
                          }`}
                        />
                        <span className="mt-1.5 text-[11px] sm:text-[12px] font-semibold text-ink truncate max-w-full">
                          {row.label}
                        </span>
                        <span
                          suppressHydrationWarning
                          className="mt-0.5 text-[10px] sm:text-[11px] text-ink-3 tabular-nums"
                        >
                          {row.time}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Live Summary + Direct Full-Ṣalāh Link */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-hairline text-[11px] sm:text-[12px]">
                    <span
                      suppressHydrationWarning
                      className="text-ink-2 font-medium tabular-nums"
                    >
                      {prayedCount} of 5 prayed · Tap a star
                    </span>
                    <Link
                      href="/salah"
                      className="font-semibold text-cobalt hover:underline no-underline whitespace-nowrap"
                    >
                      Open Ṣalāh →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. "Everything for the day, in one place" 3×2 Feature Grid ── */}
        <section
          id="features"
          className="z-content-wrap py-14 sm:py-20 space-y-8"
        >
          <div className="z-reveal max-w-xl">
            <h2 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-tight">
              Everything for the day, in one place
            </h2>
            <p className="mt-2 text-[14px] sm:text-[15px] text-ink-2">
              Six things most people open every day. Twenty more when you need
              them.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURE_TILES.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                className={`z-reveal z-reveal-d${(idx % 6) + 1} group z-tile p-5 sm:p-6 flex items-start gap-4 no-underline hover:border-cobalt transition-all duration-200 hover:-translate-y-0.5`}
              >
                <KhatamStar
                  state={item.star}
                  size={28}
                  className="mt-0.5 shrink-0 transition-transform duration-300 group-hover:rotate-[22.5deg]"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-[18px] font-bold text-ink leading-snug group-hover:text-cobalt transition-colors">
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

        {/* ── 3. Interactive Sanctuary Showcase ("Try a calm moment, right here") ── */}
        <section className="border-y border-hairline bg-sunken/55 py-14 sm:py-20">
          <div className="z-content-wrap space-y-8">
            <div className="z-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-xl">
                <span className="z-eyebrow text-cobalt">
                  Interactive preview
                </span>
                <h2 className="mt-1.5 font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-tight">
                  One calm surface for every act of worship
                </h2>
              </div>
              <Link
                href="/salah"
                className="z-pill z-pill-ghost h-10 px-4 text-xs self-start sm:self-auto"
              >
                <span>Open full app</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="z-reveal z-reveal-d2 grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-stretch">
              {/* Left Tab Rail */}
              <div
                className="flex flex-col gap-2.5"
                role="tablist"
                aria-label="Interactive Dhikrly workspace preview"
              >
                {SHOWCASE_TABS.map((tab) => {
                  const isActive = activeShowcase === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveShowcase(tab.id)}
                      className={`z-tile p-4 text-left flex items-center gap-3.5 cursor-pointer transition-all duration-200 ${
                        isActive
                          ? 'border-cobalt bg-cobalt-soft'
                          : 'hover:border-cobalt/50'
                      }`}
                    >
                      <KhatamStar
                        state={isActive ? 'next' : tab.star}
                        size={26}
                        className={`shrink-0 transition-transform duration-300 ${
                          isActive ? 'rotate-[22.5deg]' : ''
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`font-display text-[16px] font-bold ${isActive ? 'text-cobalt' : 'text-ink'}`}
                        >
                          {tab.label}
                        </div>
                        <div className="text-[12px] text-ink-2 mt-0.5 leading-snug">
                          {tab.sub}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Interactive Preview Stage */}
              <div className="z-tile p-6 sm:p-8 flex flex-col justify-between min-h-[340px]">
                {activeShowcase === 'tasbeeh' && (
                  <div
                    key="tasbeeh"
                    className="z-stage-swap flex flex-col justify-between h-full gap-6"
                  >
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <span className="z-eyebrow text-ink-3">
                          Tasbīḥ · After Ṣalāh
                        </span>
                        <p
                          className="font-quran text-2xl sm:text-3xl text-ink mt-2"
                          dir="rtl"
                          lang="ar"
                        >
                          سُبْحَانَ اللَّهِ
                        </p>
                        <p className="text-xs text-ink-2 mt-1">
                          Subḥānallāh · “Glory be to Allah” (Ṣaḥīḥ Muslim 597)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDemoTasbihCount(0)}
                        className="z-pill z-pill-ghost h-9 px-3 text-xs"
                        aria-label="Reset demo tasbih count"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDemoTasbihCount((c) => (c >= 33 ? 1 : c + 1))
                        }
                        aria-label="Tap to count Subhanallah"
                        className="inline-flex h-36 w-36 shrink-0 items-center justify-center cursor-pointer transition-transform active:scale-90 hover:scale-[1.03]"
                      >
                        <KhatamStar state="next" size={140}>
                          <span className="font-display text-4xl font-bold text-on-saffron tabular-nums">
                            {demoTasbihCount}
                          </span>
                        </KhatamStar>
                      </button>

                      <div className="flex-1 w-full space-y-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-ink">
                          <span>Cycle progress</span>
                          <span className="tabular-nums text-cobalt">
                            {demoTasbihCount} / 33
                          </span>
                        </div>
                        <div className="z-bar h-2.5">
                          <span
                            style={{
                              width: `${Math.round((demoTasbihCount / 33) * 100)}%`,
                            }}
                          />
                        </div>
                        <p className="text-xs text-ink-2">
                          Tap the saffron star to count. Full tasbīḥ mode adds
                          physical 3D wooden, amber and turquoise beads plus 10k
                          Istighfār focus locks.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                      <span className="text-ink-3">
                        Supports Spacebar, haptics &amp; 10k focus mode
                      </span>
                      <Link
                        href="/tasbeeh"
                        className="font-semibold text-cobalt hover:underline no-underline"
                      >
                        Open full Tasbīḥ →
                      </Link>
                    </div>
                  </div>
                )}

                {activeShowcase === 'quran' && (
                  <div
                    key="quran"
                    className="z-stage-swap flex flex-col justify-between h-full gap-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="z-eyebrow text-ink-3">
                        Sūrah Ar-Raʿd · Verse 28 · Tap any word
                      </span>
                      <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-semibold text-cobalt">
                        Word-by-word
                      </span>
                    </div>

                    <div className="rounded-[18px] bg-page border border-hairline p-5 text-center space-y-4">
                      <div
                        className="flex flex-row-reverse flex-wrap items-center justify-center gap-x-3 gap-y-2"
                        dir="rtl"
                        lang="ar"
                      >
                        {QURAN_SHOWCASE_WORDS.map((word, idx) => {
                          const isPicked = selectedQuranWordIdx === idx;
                          return (
                            <button
                              key={word.ar}
                              type="button"
                              onClick={() => setSelectedQuranWordIdx(idx)}
                              className={`font-quran text-2xl sm:text-3xl px-2.5 py-1 rounded-[12px] transition-colors cursor-pointer ${
                                isPicked
                                  ? 'bg-saffron text-on-saffron'
                                  : 'text-ink hover:bg-cobalt-soft'
                              }`}
                            >
                              {word.ar}
                            </button>
                          );
                        })}
                      </div>

                      {QURAN_SHOWCASE_WORDS[selectedQuranWordIdx] && (
                        <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-[14px] border border-hairline bg-tile px-4 py-2 text-xs">
                          <span className="font-semibold text-cobalt">
                            {QURAN_SHOWCASE_WORDS[selectedQuranWordIdx].tr}
                          </span>
                          <span className="text-ink-3">·</span>
                          <span className="font-semibold text-ink">
                            “{QURAN_SHOWCASE_WORDS[selectedQuranWordIdx].en}”
                          </span>
                          <span className="text-ink-3">·</span>
                          <span className="text-ink-3" dir="rtl">
                            Root:{' '}
                            {QURAN_SHOWCASE_WORDS[selectedQuranWordIdx].root}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                      <span className="text-ink-2">
                        Aligned Uthmānī &amp; Indopak word audio sync
                      </span>
                      <Link
                        href="/quran"
                        className="font-semibold text-cobalt hover:underline no-underline"
                      >
                        Open Qur’ān Reader →
                      </Link>
                    </div>
                  </div>
                )}

                {activeShowcase === 'adhkar' && (
                  <div
                    key="adhkar"
                    className="z-stage-swap flex flex-col justify-between h-full gap-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="z-eyebrow text-ink-3">
                        Morning Adhkār · Tap to mark read
                      </span>
                      <span className="text-xs font-semibold text-cobalt tabular-nums">
                        {checkedAdhkarIds.length} of{' '}
                        {ADHKAR_SHOWCASE_ITEMS.length} marked
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {ADHKAR_SHOWCASE_ITEMS.map((item) => {
                        const isDone = checkedAdhkarIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleAdhkarShowcase(item.id)}
                            className={`w-full rounded-[16px] border p-3.5 text-left flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                              isDone
                                ? 'border-cobalt/40 bg-cobalt-soft'
                                : 'border-hairline bg-page hover:border-cobalt/40'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <KhatamStar
                                state={isDone ? 'prayed' : 'later'}
                                size={22}
                                className="mt-1 shrink-0"
                              />
                              <div className="min-w-0 space-y-1">
                                <p
                                  className="font-quran text-lg text-ink leading-relaxed"
                                  dir="rtl"
                                  lang="ar"
                                >
                                  {item.ar}
                                </p>
                                <p className="text-xs text-ink-2">{item.en}</p>
                                <p className="text-[11px] text-ink-3">
                                  {item.source}
                                </p>
                              </div>
                            </div>
                            <span className="rounded-full bg-tile border border-hairline px-2 py-0.5 text-[11px] font-semibold text-ink tabular-nums shrink-0">
                              {item.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-hairline text-xs">
                      <span className="text-ink-3">
                        With audio playback, morning/evening sets &amp; duʿāʾ
                        library
                      </span>
                      <Link
                        href="/adhkar"
                        className="font-semibold text-cobalt hover:underline no-underline"
                      >
                        Open Adhkār →
                      </Link>
                    </div>
                  </div>
                )}

                {activeShowcase === 'qibla' && (
                  <div
                    key="qibla"
                    className="z-stage-swap flex flex-col justify-between h-full gap-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="z-eyebrow text-ink-3">
                        Offline Compass Preview · Drag slider
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          demoQiblaAligned
                            ? 'bg-mint-soft text-mint-ink'
                            : 'bg-sunken text-ink-2'
                        }`}
                      >
                        {demoQiblaAligned
                          ? 'Aligned with Kaʿbah'
                          : `${qiblaDiff}° off bearing`}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                      <div className="relative grid h-40 w-40 shrink-0 place-items-center rounded-full border-2 border-hairline z-pattern-glaze">
                        <div
                          className="transition-transform duration-150"
                          style={{
                            transform: `rotate(${qiblaTargetBearing - demoHeading}deg)`,
                          }}
                        >
                          <KhatamStar
                            state={demoQiblaAligned ? 'qibla' : 'next'}
                            size={56}
                          />
                        </div>
                      </div>

                      <div className="flex-1 w-full space-y-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-ink">
                          <span>Device heading preview</span>
                          <span className="tabular-nums text-cobalt">
                            {demoHeading}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={359}
                          value={demoHeading}
                          aria-label="Preview compass heading"
                          onChange={(e) =>
                            setDemoHeading(Number(e.target.value))
                          }
                          className="w-full accent-cobalt cursor-pointer"
                        />
                        <p className="text-xs text-ink-2">
                          Great-circle Qibla geometry computes the exact Kaʿbah
                          bearing anywhere on earth without GPS network calls.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                      <span className="text-ink-3">
                        Supports magnetometer sensors &amp; manual bearing dial
                      </span>
                      <Link
                        href="/qibla"
                        className="font-semibold text-cobalt hover:underline no-underline"
                      >
                        Open Qibla Compass →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Categorized Ecosystem Directory ("Tools & seasons") ── */}
        <section className="z-content-wrap py-14 sm:py-20 space-y-7">
          <div className="z-reveal flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <span className="z-eyebrow text-cobalt">Twenty tools inside</span>
              <h2 className="mt-1.5 font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-tight">
                A quiet companion for every season &amp; obligation
              </h2>
            </div>

            <div
              className="inline-flex flex-wrap gap-1 rounded-[14px] border border-hairline bg-tile p-1 self-start"
              role="group"
              aria-label="Filter Dhikrly tools"
            >
              {(
                [
                  { id: 'all', label: 'All tools' },
                  { id: 'worship', label: 'Worship' },
                  { id: 'study', label: 'Study' },
                  { id: 'seasons', label: 'Seasons & Life' },
                ] as { id: ToolCategory; label: string }[]
              ).map((tab) => {
                const isSelected = toolFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setToolFilter(tab.id)}
                    className={`rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cobalt text-on-cobalt'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredTools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="group z-tile p-5 flex flex-col justify-between gap-3 no-underline hover:border-cobalt transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <KhatamStar
                    state={tool.star}
                    size={22}
                    className="transition-transform duration-300 group-hover:rotate-[22.5deg]"
                  />
                  <span className="text-[11px] font-medium capitalize text-ink-3">
                    {tool.category}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[17px] font-bold text-ink group-hover:text-cobalt transition-colors">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-[13px] text-ink-2 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── 5. Architectural Pillars ("Built for calm daily practice") ── */}
        <section className="z-content-wrap pb-14 sm:pb-20">
          <div className="z-reveal grid grid-cols-1 md:grid-cols-3 gap-4">
            {ARCHITECTURAL_PILLARS.map((pillar, idx) => (
              <article
                key={pillar.title}
                className={`z-reveal z-reveal-d${idx + 1} z-tile p-6 space-y-3`}
              >
                <div className="flex items-center gap-2.5">
                  <KhatamStar state={pillar.star} size={22} />
                  <span className="z-eyebrow text-cobalt">{pillar.label}</span>
                </div>
                <h3 className="font-display text-[20px] font-bold text-ink leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-[14px] text-ink-2 leading-relaxed">
                  {pillar.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ── 6. Reflective Wisdom Plaque over Glaze Zellige Pattern ── */}
        <section className="w-full z-pattern-glaze border-y border-hairline py-12 sm:py-16">
          <div className="z-content-wrap z-reveal">
            <div className="z-tile mx-auto max-w-[860px] p-6 sm:p-10 text-center space-y-5">
              <div className="flex items-center justify-center gap-2">
                {REFLECTION_QUOTES.map((q, idx) => (
                  <button
                    key={q.source}
                    type="button"
                    aria-label={`View quote ${idx + 1}: ${q.source}`}
                    onClick={() => setQuoteIndex(idx)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                  >
                    <KhatamStar
                      state={idx === quoteIndex ? 'next' : 'later'}
                      size={18}
                    />
                  </button>
                ))}
              </div>

              <div key={activeQuote.source} className="z-stage-swap space-y-3">
                <p
                  className="font-quran text-2xl sm:text-4xl text-ink leading-[1.9]"
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {activeQuote.ar}
                </p>
                <p className="text-[15px] sm:text-[17px] text-ink-2 max-w-xl mx-auto leading-relaxed">
                  “{activeQuote.en}”
                </p>
                <p className="text-xs font-semibold text-cobalt">
                  {activeQuote.source}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setQuoteIndex(
                      (i) =>
                        (i - 1 + REFLECTION_QUOTES.length) %
                        REFLECTION_QUOTES.length,
                    )
                  }
                  aria-label="Previous reflection"
                  className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-cobalt hover:border-cobalt transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuoteIndex((i) => (i + 1) % REFLECTION_QUOTES.length)
                  }
                  aria-label="Next reflection"
                  className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-cobalt hover:border-cobalt transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── 7. Private-by-design Zellige Pattern Band ── */}
        <section className="w-full z-pattern-cobalt py-16 lg:py-24 ">
          <div className="z-shell-wrap z-reveal">
            <div className="rounded-[26px] bg-cobalt-deep p-[8px] sm:p-[10px]">
              <div className="rounded-[18px] bg-page px-6 py-7 sm:px-10 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-ink">
                <div className="max-w-xl">
                  <h2 className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight text-ink leading-tight">
                    Private by design. Ready whenever you sync.
                  </h2>
                  <p className="mt-2 text-[14px] sm:text-[15px] text-ink-2 leading-relaxed">
                    Start offline right away, or sign in with a free account to
                    back up your prayers, Qur’ān bookmarks, and goals across all
                    your devices.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {user ? (
                    <Link
                      href="/settings"
                      className="z-pill z-pill-primary h-11 px-6 text-[13px] no-underline transition-transform hover:-translate-y-0.5"
                    >
                      Manage sync
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAuthPrompt('signup')}
                      className="z-pill z-pill-primary h-11 px-6 text-[13px] cursor-pointer transition-transform hover:-translate-y-0.5"
                    >
                      Create free account
                    </button>
                  )}
                  <Link
                    href="/download?platform=android"
                    className="z-pill z-pill-outline h-11 px-6 text-[13px] no-underline transition-transform hover:-translate-y-0.5"
                  >
                    Install on Android
                  </Link>
                  <Link
                    href="/download?platform=ios"
                    className="z-pill z-pill-outline h-11 px-6 text-[13px] no-underline transition-transform hover:-translate-y-0.5"
                  >
                    Install on iPhone
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
