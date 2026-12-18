'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { DayLog, PrayerName } from '@/types/salah';
import { calculatePrayerTimes, formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { checkMakroohStatus } from '@/lib/makroohTimes';
import { getDayLog, getSalahSettings, isPrayed, saveDayLog } from '@/lib/salahStorage';
import { getHijriDayMonthYear, getTodayKey } from '@/lib/dates';
import { getJumuahState, saveJumuahState, type JumuahState } from '@/lib/jumuah';
import { playCheck } from '@/lib/sounds';
import { canMark, formatCountdown, prayerRowState } from '@/lib/todayView';
import { useDayPeriod } from '@/hooks/useDayPeriod';
import { isGuessedLocation } from '@/lib/dailySanctuary';
import { BigNumber, Button, Card, Row, SectionHead, TopBar } from '@/components/ui';
import { PRAYER_ICON, StateIcon } from '@/components/icons/DhikrlyIcon';

const ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function prayerLabel(p: PrayerName, friday: boolean): string {
  if (p === 'dhuhr' && friday) return 'Jumuʿah';
  return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }[p];
}

export default function TodayScreen() {
  const { location, todayTimes, isFriday } = useDayPeriod();
  const [now, setNow] = useState(() => new Date());
  const [times, setTimes] = useState(todayTimes);
  const [log, setLog] = useState<DayLog | null>(null);
  const [jumuah, setJumuah] = useState<JumuahState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [guessed, setGuessed] = useState(false);
  const todayKey = getTodayKey();

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      setGuessed(isGuessedLocation());
    });
  }, []);

  useEffect(() => {
    if (todayTimes) {
      queueMicrotask(() => setTimes(todayTimes));
      return;
    }
    const s = getSalahSettings();
    calculatePrayerTimes(location, new Date(), s.calcMethod, s.asrMethod).then(setTimes).catch(() => {});
  }, [location, todayTimes]);

  useEffect(() => {
    const refresh = () => {
      setLog(getDayLog(getTodayKey()));
      setJumuah(getJumuahState(getTodayKey()));
    };
    refresh();
    const tick = setInterval(() => setNow(new Date()), 15_000);
    window.addEventListener('dhikrly:salah-logs-updated', refresh);
    window.addEventListener('dhikrly:jumuah-updated', refresh);
    return () => {
      clearInterval(tick);
      window.removeEventListener('dhikrly:salah-logs-updated', refresh);
      window.removeEventListener('dhikrly:jumuah-updated', refresh);
    };
  }, []);

  const tz = location.timezone;
  const friday = Boolean(isFriday);
  const { current, next, minutesUntilNext } = times
    ? getCurrentAndNextPrayer(times, now)
    : { current: null, next: 'fajr' as PrayerName, minutesUntilNext: 0 };
  const makrooh = useMemo(
    () => (times ? checkMakroohStatus(times, now, getSalahSettings().asrMethod) : null),
    [times, now],
  );

  const setPrayed = (p: PrayerName, prayed: boolean) => {
    const base = log ?? getDayLog(todayKey);
    const updated: DayLog = { ...base, date: todayKey, prayers: { ...base.prayers, [p]: prayed ? 'prayed' : null } };
    setLog(updated);
    saveDayLog(updated);
    window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
    if (prayed) {
      try {
        playCheck();
      } catch {}
    }
  };

  const currentDone = current ? isPrayed(log?.prayers[current] ?? null) : true;
  const dateLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
  const hijri = getHijriDayMonthYear(now, tz);

  const toggleJumuah = (patch: Partial<JumuahState>) => {
    const nextState = { ...(jumuah ?? getJumuahState(todayKey)), ...patch };
    setJumuah(nextState);
    saveJumuahState(todayKey, nextState);
  };

  const afternoon = now.getHours() >= 12;

  // Times, city and dates depend on the device; render them after mount so server and client agree.
  if (!mounted) {
    return (
      <div aria-busy="true">
        <TopBar title="Today" />
        <Card className="mt-1 h-[214px]">{null}</Card>
      </div>
    );
  }

  return (
    <div>
      <TopBar title="Today" subtitle={<span suppressHydrationWarning>{dateLabel}{hijri ? `, ${hijri}` : ''}</span>} />

      <Card className="mt-1">
        <div className="flex justify-between text-[13px] font-medium text-ink-2">
          <span>Next prayer</span>
          {guessed ? (
            <Link href="/settings?tab=prayer" className="font-semibold text-tint no-underline">
              {location.city}? Set your city
            </Link>
          ) : (
            <span>{location.city}</span>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="text-[28px] font-bold tracking-[-0.02em]">{prayerLabel(next, friday)}</span>
          {times && <span className="tabular text-[16px] text-ink-2">{formatTime(times[next], tz)}</span>}
        </div>
        <BigNumber tint size={60} className="mt-1 mb-4" rollKey={times ? minutesUntilNext : -1}>
          <span suppressHydrationWarning>{times ? formatCountdown(minutesUntilNext) : '…'}</span>
        </BigNumber>
        {current && !currentDone ? (
          <Button size="lg" block onClick={() => setPrayed(current, true)}>
            I’ve prayed {prayerLabel(current, friday)}
          </Button>
        ) : current ? (
          <p className="m-0 text-[14.5px] text-ink-2">{prayerLabel(current, friday)} is marked as prayed.</p>
        ) : null}
        {makrooh?.isMakrooh && (
          <p className="m-0 mt-3 text-[13.5px] text-ink-2">
            Avoid voluntary prayer for {formatCountdown(makrooh.minutesRemaining)}.
          </p>
        )}
      </Card>

      <SectionHead>Prayers</SectionHead>
      {ORDER.map((p) => {
        const status = log?.prayers[p] ?? null;
        const state = prayerRowState(p, status, next);
        const started = times ? canMark(times[p], now) : false;
        return (
          <Row
            key={p}
            title={prayerLabel(p, friday)}
            detail={times ? formatTime(times[p], tz) : ''}
            emphasis={state === 'next'}
            leading={<StateIcon name={PRAYER_ICON[p]} state={state} label={`${prayerLabel(p, friday)}, ${state === 'done' ? 'prayed' : state === 'next' ? 'next' : state === 'missed' ? 'missed' : 'not yet'}`} />}
            onClick={started ? () => setPrayed(p, !isPrayed(status)) : undefined}
            ariaLabel={started ? `${prayerLabel(p, friday)}, ${isPrayed(status) ? 'prayed, tap to undo' : 'tap to mark as prayed'}` : undefined}
          />
        );
      })}

      {friday ? (
        <>
          <SectionHead>Friday</SectionHead>
          <Row
            title="Sūrat al-Kahf"
            sub="Read it any time before Maghrib"
            leading={<StateIcon name="kahf" state={jumuah?.kahfRead ? 'done' : 'later'} />}
            onClick={() => toggleJumuah({ kahfRead: !jumuah?.kahfRead })}
            ariaLabel={jumuah?.kahfRead ? 'Sūrat al-Kahf read, tap to undo' : 'Mark Sūrat al-Kahf as read'}
          />
          <Row title="Ṣalawāt on the Prophet ﷺ" detail={`${jumuah?.salawatCount ?? 0}`} leading={<StateIcon name="salawat" state={(jumuah?.salawatCount ?? 0) > 0 ? 'done' : 'later'} />} href="/tasbeeh" />
          <Row title="Open the Qur’an" leading={<StateIcon name="book" state="later" label="Qur’an" />} href="/quran" />
        </>
      ) : (
        <>
          <SectionHead>Remember</SectionHead>
          <Row title={afternoon ? 'Evening adhkār' : 'Morning adhkār'} sub={afternoon ? 'After Asr until Maghrib' : 'After Fajr until sunrise'} leading={<StateIcon name={afternoon ? 'maghrib' : 'sunrise'} state="later" label="Adhkār" />} href="/adhkar" />
          <Row title="Qur’an" sub="Continue where you left off" leading={<StateIcon name="book" state="later" label="Qur’an" />} href="/quran" />
          <Row title="Tasbīḥ" leading={<StateIcon name="beads" state="later" label="Tasbīḥ" />} href="/tasbeeh" />
        </>
      )}
    </div>
  );
}
