'use client';

import { useEffect, useMemo, useState } from 'react';
import type { DayLog, PrayerName, PrayerTimesResult } from '@/types/salah';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { getDayLog, getSalahSettings } from '@/lib/salahStorage';
import { getHijriDayMonthYear, getTodayKey } from '@/lib/dates';
import { CALC_METHOD_LABELS } from '@/lib/calcMethods';
import { prayerRowState } from '@/lib/todayView';
import { isFridayInTimezone } from '@/lib/dayPeriod';
import { useDayPeriod } from '@/hooks/useDayPeriod';
import { Row, SectionHead, Tabs, TopBar } from '@/components/ui';
import { DhikrlyIcon, PRAYER_ICON, StateIcon } from '@/components/icons/DhikrlyIcon';

type View = 'today' | 'week' | 'month';
const ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const SHORT: Record<PrayerName, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Magh.', isha: 'Isha' };

function name(p: PrayerName, friday: boolean) {
  if (p === 'dhuhr' && friday) return 'Jumuʿah';
  return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }[p];
}

/** “5:13” without AM/PM, for tables. */
function short(d: Date, tz: string) {
  return formatTime(d, tz).replace(/\s?[AP]M$/i, '');
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export default function PrayerTimesScreen() {
  const { location, todayTimes } = useDayPeriod();
  const [view, setView] = useState<View>('today');
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [times, setTimes] = useState<PrayerTimesResult | null>(todayTimes);
  const [table, setTable] = useState<{ date: Date; t: PrayerTimesResult }[]>([]);
  const [log, setLog] = useState<DayLog | null>(null);
  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted]);
  const tz = location.timezone;

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      setLog(getDayLog(getTodayKey()));
    });
    const tick = setInterval(() => setNow(new Date()), 30_000);
    const refresh = () => setLog(getDayLog(getTodayKey()));
    window.addEventListener('dhikrly:salah-logs-updated', refresh);
    return () => {
      clearInterval(tick);
      window.removeEventListener('dhikrly:salah-logs-updated', refresh);
    };
  }, []);

  useEffect(() => {
    if (!settings) return;
    if (todayTimes) queueMicrotask(() => setTimes(todayTimes));
    else calculatePrayerTimes(location, new Date(), settings.calcMethod, settings.asrMethod).then(setTimes).catch(() => {});
  }, [settings, location, todayTimes]);

  useEffect(() => {
    if (!settings || view === 'today') return;
    const start = new Date();
    const count = view === 'week' ? 7 : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate() - start.getDate() + 1;
    Promise.all(
      Array.from({ length: count }, (_, i) => addDays(start, i)).map(async (date) => ({
        date,
        t: await calculatePrayerTimes(location, date, settings.calcMethod, settings.asrMethod),
      })),
    )
      .then(setTable)
      .catch(() => {});
  }, [view, settings, location]);

  const friday = mounted && isFridayInTimezone(now, tz);
  const next = times ? getCurrentAndNextPrayer(times, now).next : 'fajr';
  const subtitle = mounted
    ? `${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}, ${getHijriDayMonthYear(now, tz)}`
    : '';

  const ishraq = times ? new Date(times.sunrise.getTime() + 15 * 60_000) : null;

  return (
    <div>
      <TopBar title="Prayer times" subtitle={<span suppressHydrationWarning>{subtitle}</span>} />
      <Tabs
        label="Prayer times view"
        value={view}
        onChange={setView}
        items={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: 'log' as View, label: 'Log', href: '/salah/log' },
        ]}
      />

      {view === 'today' && mounted && times && (
        <>
          {ORDER.map((p, i) => (
            <div key={p}>
              <Row
                title={name(p, friday)}
                detail={formatTime(times[p], tz)}
                emphasis={prayerRowState(p, log?.prayers[p] ?? null, next) === 'next'}
                leading={<StateIcon name={PRAYER_ICON[p]} state={prayerRowState(p, log?.prayers[p] ?? null, next)} />}
              />
              {i === 0 && <Row title={<span className="text-ink-2">Sunrise</span>} detail={formatTime(times.sunrise, tz)} leading={<span className="grid h-10 w-10 place-items-center text-ink-2"><DhikrlyIcon name="sunrise" size={22} /></span>} />}
            </div>
          ))}
          <SectionHead>Night and morning</SectionHead>
          {ishraq && <Row title="Ishrāq" sub="From 15 minutes after sunrise" detail={formatTime(ishraq, tz)} leading={<StateIcon name="dhuhr" state="later" label="Ishrāq" />} />}
          {times.midnight && <Row title="Midnight" sub="Halfway from Maghrib to Fajr" detail={formatTime(times.midnight, tz)} leading={<StateIcon name="isha" state="later" label="Midnight" />} />}
          <Row title="Last third of the night" detail={formatTime(times.lastThirdOfNight, tz)} leading={<StateIcon name="night" state="later" label="Last third" />} />
          <SectionHead>Calculation</SectionHead>
          <Row title="Location" detail={location.city} href="/settings?tab=prayer" />
          <Row title="Method" detail={settings ? CALC_METHOD_LABELS[settings.calcMethod] : ''} href="/settings?tab=prayer" />
          <Row title="Asr" detail={settings?.asrMethod === 'Hanafi' ? 'Ḥanafī' : 'Shāfiʿī, Mālikī, Ḥanbalī'} href="/settings?tab=prayer" />
        </>
      )}

      {view !== 'today' && mounted && (
        <div className="px-[var(--gutter)] md:px-8">
          <table className="tabular mt-2 w-full border-collapse text-[15px]">
            <caption className="sr-only">Prayer times for {location.city}</caption>
            <thead>
              <tr className="text-[12px] font-semibold text-ink-2">
                <th scope="col" className="py-3 text-left font-semibold">
                  <span className="sr-only">Date</span>
                </th>
                {ORDER.map((p) => (
                  <th key={p} scope="col" className="py-3 text-right font-semibold">
                    {SHORT[p]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map(({ date, t }, i) => (
                <tr key={date.toDateString()} className={i === 0 ? 'bg-tint-soft font-semibold' : 'border-t border-line'}>
                  <th scope="row" className={i === 0 ? 'py-3 pl-1 text-left font-semibold text-tint' : 'py-3 pl-1 text-left font-normal text-ink'}>
                    {date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: tz })}
                  </th>
                  {ORDER.map((p) => (
                    <td key={p} className="py-3 pr-1 text-right">
                      {short(t[p], tz)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[13px] text-ink-2">
            {location.city}, {settings ? CALC_METHOD_LABELS[settings.calcMethod] : ''}.
          </p>
        </div>
      )}
    </div>
  );
}
