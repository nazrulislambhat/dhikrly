'use client';

import { useEffect, useState } from 'react';
import { calculatePrayerTimes, formatTime } from '@/lib/prayerTimes';
import { CALC_METHOD_LABELS } from '@/lib/calcMethods';
import type { PrayerTimesResult, SalahLocation, SalahSettings } from '@/types/salah';

const ROW: { key: keyof PrayerTimesResult; label: string }[] = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
];

/**
 * The live result of the prayer settings: today's five times for the chosen
 * city, method and Asr reckoning. Each time rolls when a setting changes it,
 * so you can see what a change does before you leave the page.
 */
export function SetupPreview({
  location,
  calcMethod,
  asrMethod,
  onChangeCity,
  locating,
}: {
  location: SalahLocation | null;
  calcMethod: SalahSettings['calcMethod'];
  asrMethod: SalahSettings['asrMethod'];
  onChangeCity: () => void;
  locating?: boolean;
}) {
  const [times, setTimes] = useState<PrayerTimesResult | null>(null);
  // The saved city is only known in the browser, so show it after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (!location) {
      queueMicrotask(() => setTimes(null));
      return;
    }
    let live = true;
    calculatePrayerTimes(location, new Date(), calcMethod, asrMethod)
      .then((t) => live && setTimes(t))
      .catch(() => live && setTimes(null));
    return () => {
      live = false;
    };
  }, [location, calcMethod, asrMethod]);

  const methodLabel = CALC_METHOD_LABELS[calcMethod] ?? calcMethod;

  return (
    <section aria-labelledby="setup-preview" className="rounded-[var(--radius-card)] bg-ink p-5 text-bg md:p-7">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="setup-preview" className="text-[13px] font-semibold opacity-70">
          Today’s times with these settings
        </h2>
        <button
          type="button"
          onClick={onChangeCity}
          disabled={locating}
          className="shrink-0 cursor-pointer text-[14px] font-semibold underline decoration-[1.5px] underline-offset-4 disabled:opacity-60"
        >
          {locating ? 'Finding you…' : 'Use my location'}
        </button>
      </div>
      <p className="mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.03em] md:text-[34px]">
        {mounted ? (location?.city ?? 'Choose a city') : '\u00a0'}
      </p>

      <ol className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-2 md:gap-4">
        {ROW.map(({ key, label }) => {
          const value = times?.[key] instanceof Date ? formatTime(times[key] as Date, location?.timezone) : '–';
          const [clock, meridiem] = value.split(' ');
          return (
            <li key={key} className="min-w-0 border-t border-bg/25 pt-2.5">
              <p className="truncate text-[12.5px] font-medium opacity-70 md:text-[14px]">{label}</p>
              <p suppressHydrationWarning className="s-number mt-0.5 overflow-hidden text-[clamp(15px,5vw,19px)] leading-tight md:text-[30px]">
                <span key={value} className="num-roll">
                  {clock}
                </span>
                {meridiem && <span className="ml-0.5 text-[11px] font-medium tracking-normal opacity-70 md:text-[13px]">{meridiem}</span>}
              </p>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-[14px] opacity-80">
        {mounted ? `${methodLabel}, ${asrMethod === 'Hanafi' ? 'Ḥanafī' : 'standard'} Asr. ` : ''}Change them below and watch the times move.
      </p>
    </section>
  );
}
