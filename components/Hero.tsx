'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlarmClock, ArrowRight, ChevronDown, Download } from 'lucide-react';
import { playCheck } from '@/lib/sounds';
import type { DayLog, PrayerName, PrayerTimesResult } from '@/types/salah';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { checkMakroohStatus } from '@/lib/makroohTimes';
import { getDayLog, getSalahSettings, isPrayed, saveDayLog } from '@/lib/salahStorage';
import { getHijriDate, getTodayKey } from '@/lib/dates';
import { useDayPeriod } from '@/hooks/useDayPeriod';
import { PrayerTileRow } from '@/components/zellige/PrayerTileRow';
import { TasbihStarCard } from '@/components/zellige/TasbihStarCard';
import { AfterPrayerPanel } from '@/components/zellige/AfterPrayerPanel';
import { WeekStarGridTile } from '@/components/zellige/WeekStarGridTile';
import { ZelligeRemindersTile } from '@/components/zellige/ZelligeRemindersTile';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface DhikrOption {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
}

const FREQUENT_ADHKAR: DhikrOption[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥān Allāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'All praise is for Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar',
    meaning: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    id: 'lailahaillallah',
    arabic: 'لَا إِلٰهَ إِلَّا اللهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no god worthy of worship except Allah',
    defaultTarget: 100,
  },
  {
    id: 'astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    meaning: 'I seek the forgiveness of Allah',
    defaultTarget: 100,
  },
  {
    id: 'subhanallah-wa-bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥān Allāhi wa biḥamdih',
    meaning: 'Glory and praise be to Allah',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Ṣallallāhu ‘alā Muḥammad',
    meaning: 'O Allah, send blessings upon Prophet Muhammad',
    defaultTarget: 100,
  },
];

export default function Hero() {
  const dayPeriod = useDayPeriod();
  const { location, todayTimes: periodTodayTimes } = dayPeriod;
  const [now, setNow] = useState<Date>(() => new Date());
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  const [dayLog, setDayLog] = useState<DayLog>(() =>
    typeof window !== 'undefined'
      ? getDayLog(getTodayKey())
      : {
          date: '',
          prayers: { fajr: null, dhuhr: null, asr: null, maghrib: null, isha: null },
          sunnah: { fajrPre: false, dhuhrPre: false, dhuhrPost: false, asrPre: false, maghribPost: false, ishaPost: false },
          tahajjud: { prayed: false, rakats: 0, durationMinutes: 0 },
          nafl: { ishraq: false, duha: false, awwabin: false },
        },
  );

  const [selectedDhikrId, setSelectedDhikrId] = useState<string>('subhanallah');
  const [count, setCount] = useState<number>(0);
  const [maxCount, setMaxCount] = useState<number>(33);

  useEffect(() => {
    if (periodTodayTimes) {
      queueMicrotask(() => setTimes(periodTodayTimes));
      return;
    }
    const settings = getSalahSettings();
    const today = new Date();

    calculatePrayerTimes(location, today, settings.calcMethod, settings.asrMethod)
      .then((res) => setTimes(res))
      .catch(() => {});
  }, [location, periodTodayTimes]);

  useEffect(() => {
    const refreshLog = () => {
      setDayLog(getDayLog(getTodayKey()));
    };
    window.addEventListener('dhikrly:salah-logs-updated', refreshLog);

    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      clearInterval(ticker);
      window.removeEventListener('dhikrly:salah-logs-updated', refreshLog);
    };
  }, []);

  const { current, next, nextTime } = times
    ? getCurrentAndNextPrayer(times, now)
    : {
        current: null,
        next: 'fajr' as PrayerName,
        nextTime: new Date(now.getTime() + 1_800_000),
      };

  const makrooh = times
    ? checkMakroohStatus(times, now, getSalahSettings().asrMethod)
    : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  const nextTimeStr = times ? formatTime(nextTime, location.timezone) : '—';

  const activeDhikr =
    FREQUENT_ADHKAR.find((d) => d.id === selectedDhikrId) || FREQUENT_ADHKAR[0];

  const handleTogglePrayer = (prayer: PrayerName) => {
    const dateKey = getTodayKey();
    const currentStatus = dayLog.prayers[prayer];
    const nextStatus = isPrayed(currentStatus) ? null : 'prayed';
    const updated: DayLog = {
      ...dayLog,
      date: dateKey,
      prayers: { ...dayLog.prayers, [prayer]: nextStatus },
    };
    setDayLog(updated);
    saveDayLog(updated);
    if (nextStatus === 'prayed') {
      try {
        playCheck();
      } catch {}
    }
  };

  const handleSelectDhikr = (dhikrId: string) => {
    setSelectedDhikrId(dhikrId);
    const item = FREQUENT_ADHKAR.find((d) => d.id === dhikrId);
    setMaxCount(item?.defaultTarget || 33);
    setCount(0);
  };

  const handleIncrement = () => {
    try {
      playCheck();
    } catch {}
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }

    setCount((prev) => {
      if (maxCount > 0 && prev >= maxCount) {
        const currentIdx = FREQUENT_ADHKAR.findIndex((d) => d.id === selectedDhikrId);
        const nextItem = FREQUENT_ADHKAR[(currentIdx + 1) % FREQUENT_ADHKAR.length];
        if (nextItem) {
          setSelectedDhikrId(nextItem.id);
          setMaxCount(nextItem.defaultTarget || 33);
        }
        return 1;
      }
      return prev + 1;
    });
  };

  const handleReset = () => setCount(0);

  const phoneClockStr = formatTime(now, location.timezone);
  const fullDateLabel = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: location.timezone,
  });

  const phonePrayerOrder: { key: PrayerName; shortLabel: string }[] = [
    { key: 'fajr', shortLabel: 'Fajr' },
    { key: 'dhuhr', shortLabel: dayPeriod.isFriday ? 'Jumuʿah' : 'Dhuhr' },
    { key: 'asr', shortLabel: 'Asr' },
    { key: 'maghrib', shortLabel: 'Magh.' },
    { key: 'isha', shortLabel: 'Isha' },
  ];

  return (
    <section className="bg-bg-page border-b border-line pb-[var(--space-10)]">
      {/* Phone Today Period Header (< md) matching Picture 04 */}
      <div
        data-testid="phone-today-period-header"
        className="md:hidden period-sidebar"
        data-period={dayPeriod.period}
        data-period-sidebar={dayPeriod.sidebarFollowsTime ? undefined : 'off'}
      >
        <div className="px-4 pt-3 pb-5">
          <div
            suppressHydrationWarning
            className="text-[13px] font-medium"
            style={{ color: 'var(--period-muted)' }}
          >
            {phoneClockStr}, {location.city}
          </div>

          <h1
            className="font-display text-[52px] leading-[1.02] font-bold tracking-tight mt-1 m-0"
            style={{ color: 'var(--period-text)' }}
          >
            {dayPeriod.heading}
          </h1>

          <p
            suppressHydrationWarning
            className="mt-1.5 text-[15px] leading-snug m-0"
            style={{ color: 'var(--period-muted)' }}
          >
            {dayPeriod.untilText}
          </p>

          {/* Five Prayer Stars Row */}
          <div className="mt-5 grid grid-cols-5 gap-2" role="group" aria-label="Today's five prayers">
            {phonePrayerOrder.map(({ key, shortLabel }, idx) => {
              const logged = isPrayed(dayLog.prayers[key]);
              const isExplicitMissed = dayLog.prayers[key] === 'missed';
              const nextIdx = phonePrayerOrder.findIndex((p) => p.key === next);
              const isCurrentOrNext =
                key === current || key === next || (key === 'dhuhr' && dayPeriod.period === 'dhuhr');
              const isPastUnlogged =
                times && (now.getTime() > times[key].getTime()) && !logged && key !== current && (nextIdx === -1 || idx < nextIdx);
              const showFilled = logged || (!isExplicitMissed && !isPastUnlogged && isCurrentOrNext && key === dayPeriod.period);
              const isMissed = isExplicitMissed || isPastUnlogged;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTogglePrayer(key)}
                  aria-pressed={logged}
                  aria-label={`${shortLabel}${logged ? ', prayed' : isMissed ? ', missed' : ''}`}
                  className="flex flex-col items-center gap-1.5 bg-transparent border-0 p-1 cursor-pointer"
                >
                  <KhatamStar
                    size={22}
                    fill={showFilled ? 'var(--period-star)' : 'none'}
                    stroke={
                      showFilled
                        ? 'none'
                        : isMissed
                          ? (dayPeriod.period === 'asr' ? '#9C1C33' : '#FFCCD4')
                          : 'var(--period-muted)'
                    }
                    strokeWidth={showFilled ? 0 : 1.75}
                  />
                  <span
                    className="text-[11px] font-medium truncate max-w-full"
                    style={{
                      color: showFilled ? 'var(--period-text)' : 'var(--period-muted)',
                    }}
                  >
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Next-period Band directly underneath the Phone Today header */}
        <Link
          href="/salah"
          data-next-period={dayPeriod.nextPeriod}
          aria-label={`${dayPeriod.bandText}, opens Ṣalāh times`}
          className="period-band w-full px-4 py-3 flex items-center gap-2.5 text-[14px] font-semibold no-underline"
        >
          <KhatamStar size={14} fill="var(--next-star)" />
          <span suppressHydrationWarning>{dayPeriod.bandText}</span>
        </Link>
      </div>

      <div className="z-content-wrap pt-[var(--space-6)] md:pt-[var(--space-8)] space-y-5 md:space-y-6">
        {/* Desktop Cover Header + CTAs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="hidden md:block font-display text-[38px] lg:text-[44px] leading-[1.05] font-bold tracking-tight text-ink m-0">
              Today
            </h1>
            <div suppressHydrationWarning className="text-[14px] text-ink-subtle">
              {fullDateLabel}, {getHijriDate()} in {location.city}
            </div>
            <p className="body-lg text-ink-muted m-0 md:sr-only">
              Prayer times, adhkār, the Qur’an, and tasbīḥ in order for your day.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/salah" className="z-btn z-btn--primary no-underline">
              <span>Open Ṣalāh</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link href="/adhkar" className="z-btn z-btn--outline no-underline">
              <span>Adhkār</span>
            </Link>
            <Link href="/download" className="z-btn z-btn--ghost no-underline">
              <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Install PWA</span>
            </Link>
          </div>
        </div>

        {/* Prohibited / Makrūh Alert Notice (Garnet Soft Tile) */}
        {makrooh.isMakrooh && (
          <div
            role="status"
            className="z-tile !bg-garnet-soft !border-garnet/30 !py-3.5 !px-5 flex items-center gap-3 text-garnet"
          >
            <AlarmClock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="text-[14px] font-medium">
              Makrūh window active ({makrooh.minutesRemaining} min remaining)
            </span>
          </div>
        )}

        {/* Today's Five Prayers Row (5 tiles desktop / 2x3 with Qibla mint tile on phone) */}
        <PrayerTileRow
          times={times}
          location={location}
          now={now}
          nextPrayer={next}
          dayLog={dayLog}
          onTogglePrayer={handleTogglePrayer}
          showPhoneQiblaTile
        />

        {/* Today Main Tile Wall: TasbihStar + AfterPrayerPanel + WeekStarGrid + Reminders */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 items-stretch">
          <div className="lg:col-span-6 flex">
            <div className="w-full">
              <TasbihStarCard
                count={count}
                target={maxCount}
                arabic={activeDhikr.arabic}
                transliteration={activeDhikr.transliteration}
                meaning={activeDhikr.meaning}
                onTap={handleIncrement}
                onReset={handleReset}
                controlsSlot={
                  <div className="relative max-w-[215px]">
                    <select
                      id="tasbih-dhikr-select"
                      aria-label="Choose frequent dhikr"
                      value={selectedDhikrId}
                      onChange={(e) => handleSelectDhikr(e.target.value)}
                      className="h-11 w-full appearance-none rounded-[14px] border-0 bg-white/15 pl-3.5 pr-9 text-[13px] font-medium text-white outline-none cursor-pointer hover:bg-white/25 truncate"
                    >
                      {FREQUENT_ADHKAR.map((d) => (
                        <option key={d.id} value={d.id} className="text-[var(--on-saffron)] bg-white">
                          {d.transliteration} ({d.defaultTarget})
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/80"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </div>
                }
              />
            </div>
          </div>

          <div className="lg:col-span-3 flex">
            <div className="w-full flex [&>section]:w-full">
              <AfterPrayerPanel
                currentPrayer={current}
                nextPrayer={next}
                nextPrayerTimeStr={times ? nextTimeStr : undefined}
                ctaHref="/adhkar"
              />
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-3 md:gap-4">
            <WeekStarGridTile currentNextPrayer={next} />
            <ZelligeRemindersTile maxItems={3} />
          </div>
        </div>
      </div>
    </section>
  );
}
