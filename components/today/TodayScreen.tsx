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
import { load, save, STORAGE_KEY } from '@/lib/storage';
import { ALL_ADHKAR, type AdhkarItem } from '@/lib/adhkarData';
import { QURAN_PROGRESS_KEY, type QuranReadingProgress } from '@/lib/quran';
import { getSurahByNumber } from '@/lib/quranTracker';
import { getQadaState } from '@/lib/qadaStorage';
import { calculateQiblaBearing, getCompassDirection } from '@/lib/qibla';
import { BigNumber, Button, Card, Mark, Row, SectionHead, TopBar } from '@/components/ui';
import { PRAYER_ICON, StateIcon, ToolIcon } from '@/components/icons/DhikrlyIcon';

const ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const TASBIH_LIFETIME_KEY = 'dhikrly_tasbeeh_lifetime_v1';

interface DailySummary {
  checkedToday: Record<string, boolean>;
  lastReadLabel: string | null;
  tasbihTotal: number;
  qadaRemaining: number;
}

function prayerLabel(p: PrayerName, friday: boolean): string {
  if (p === 'dhuhr' && friday) return 'Jumuʿah';
  return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }[p];
}

function shortPrayerLabel(p: PrayerName, friday: boolean): string {
  if (p === 'dhuhr' && friday) return 'Jum';
  return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }[p];
}

function readDailySummary(todayKey: string): DailySummary {
  const checkedMap = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
  const checkedToday = checkedMap[todayKey] ?? {};

  const progress = load<QuranReadingProgress>(QURAN_PROGRESS_KEY, { lastRead: null, dailyVerses: {} });
  let lastReadLabel: string | null = null;
  if (progress.lastRead) {
    const surah = getSurahByNumber(progress.lastRead.surah);
    if (surah) {
      lastReadLabel = `${surah.englishName}, āyah ${progress.lastRead.ayah}`;
    }
  }

  let tasbihTotal = 0;
  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(TASBIH_LIFETIME_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    tasbihTotal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  const qada = getQadaState();
  const qadaRemaining = qada.fajr + qada.dhuhr + qada.asr + qada.maghrib + qada.isha + qada.witr;

  return {
    checkedToday,
    lastReadLabel,
    tasbihTotal,
    qadaRemaining,
  };
}

export default function TodayScreen() {
  const { location, todayTimes, isFriday } = useDayPeriod();
  const [now, setNow] = useState(() => new Date());
  const [times, setTimes] = useState(todayTimes);
  const [log, setLog] = useState<DayLog | null>(null);
  const [jumuah, setJumuah] = useState<JumuahState | null>(null);
  const [summary, setSummary] = useState<DailySummary>({
    checkedToday: {},
    lastReadLabel: null,
    tasbihTotal: 0,
    qadaRemaining: 0,
  });
  const [dhikrOffset, setDhikrOffset] = useState(0);
  const [justMarkedPrayer, setJustMarkedPrayer] = useState<PrayerName | null>(null);
  const [mounted, setMounted] = useState(false);
  const [guessed, setGuessed] = useState(false);
  const todayKey = getTodayKey();
  const afternoon = now.getHours() >= 12;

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
      const key = getTodayKey();
      setLog(getDayLog(key));
      setJumuah(getJumuahState(key));
      setSummary(readDailySummary(key));
    };
    refresh();
    const tick = setInterval(() => setNow(new Date()), 15_000);
    window.addEventListener('dhikrly:salah-logs-updated', refresh);
    window.addEventListener('dhikrly:jumuah-updated', refresh);
    window.addEventListener('dhikrly:adhkar-updated', refresh);
    window.addEventListener('dhikrly:qada-updated', refresh);
    window.addEventListener('dhikrly:quran-tracker-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      clearInterval(tick);
      window.removeEventListener('dhikrly:salah-logs-updated', refresh);
      window.removeEventListener('dhikrly:jumuah-updated', refresh);
      window.removeEventListener('dhikrly:adhkar-updated', refresh);
      window.removeEventListener('dhikrly:qada-updated', refresh);
      window.removeEventListener('dhikrly:quran-tracker-updated', refresh);
      window.removeEventListener('storage', refresh);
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

  const qiblaBearing = useMemo(
    () => Math.round(calculateQiblaBearing(location.lat, location.lng)),
    [location.lat, location.lng],
  );
  const qiblaDir = useMemo(() => getCompassDirection(qiblaBearing), [qiblaBearing]);

  const periodAdhkar: AdhkarItem[] = useMemo(
    () => ALL_ADHKAR.filter((item) => item.category === (afternoon ? 'evening' : 'morning')),
    [afternoon],
  );

  const adhkarDoneCount = useMemo(
    () => periodAdhkar.filter((item) => Boolean(summary.checkedToday[item.id])).length,
    [periodAdhkar, summary.checkedToday],
  );

  const activeDhikr = useMemo(() => {
    if (periodAdhkar.length === 0) return null;
    const firstUnchecked = periodAdhkar.findIndex((item) => !summary.checkedToday[item.id]);
    const baseIdx = firstUnchecked >= 0 ? firstUnchecked : 0;
    return periodAdhkar[(baseIdx + dhikrOffset) % periodAdhkar.length];
  }, [periodAdhkar, summary.checkedToday, dhikrOffset]);

  const activeDhikrChecked = activeDhikr ? Boolean(summary.checkedToday[activeDhikr.id]) : false;

  const toggleActiveDhikr = (id: string) => {
    const checkedMap = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
    const dayEntry = { ...(checkedMap[todayKey] ?? {}) };
    const nextVal = !dayEntry[id];
    dayEntry[id] = nextVal;
    const updated = { ...checkedMap, [todayKey]: dayEntry };
    save(STORAGE_KEY, updated);
    setSummary((prev) => ({ ...prev, checkedToday: dayEntry }));
    window.dispatchEvent(new Event('dhikrly:adhkar-updated'));
    if (nextVal) {
      try {
        playCheck();
      } catch {}
    }
  };

  useEffect(() => {
    if (!justMarkedPrayer) return;
    const timer = setTimeout(() => setJustMarkedPrayer(null), 3500);
    return () => clearTimeout(timer);
  }, [justMarkedPrayer]);

  const setPrayed = (p: PrayerName, prayed: boolean) => {
    const base = log ?? getDayLog(todayKey);
    const updated: DayLog = { ...base, date: todayKey, prayers: { ...base.prayers, [p]: prayed ? 'prayed' : null } };
    setLog(updated);
    saveDayLog(updated);
    setJustMarkedPrayer(prayed ? p : null);
    window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
    if (prayed) {
      try {
        playCheck();
      } catch {}
    }
  };

  const currentDone = current ? isPrayed(log?.prayers[current] ?? null) : true;
  const prayedCount = ORDER.filter((p) => isPrayed(log?.prayers[p] ?? null)).length;
  const dateLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
  const hijri = getHijriDayMonthYear(now, tz);

  const toggleJumuah = (patch: Partial<JumuahState>) => {
    const nextState = { ...(jumuah ?? getJumuahState(todayKey)), ...patch };
    setJumuah(nextState);
    saveJumuahState(todayKey, nextState);
  };

  // Times, city and dates depend on the device; render them after mount so server and client agree.
  if (!mounted) {
    return (
      <div aria-busy="true">
        <TopBar title="Today" />
        <Card className="mt-1 h-[260px]">{null}</Card>
      </div>
    );
  }

  return (
    <div>
      <TopBar
        title="Today"
        subtitle={<span suppressHydrationWarning>{dateLabel}{hijri ? `, ${hijri}` : ''}</span>}
        action={
          <Link href="/salah">Schedule</Link>
        }
      />

      {/* Full-width horizon hero card */}
      <Card className="mt-1">
        <div className="flex items-baseline justify-between gap-3 text-[13px] font-medium text-ink-2">
          <span>Next prayer</span>
          {guessed ? (
            <Link href="/settings?tab=prayer" className="font-semibold text-tint no-underline">
              {location.city}? Set your city
            </Link>
          ) : (
            <span>{location.city}</span>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[28px] font-bold tracking-[-0.02em] text-ink md:text-[32px]">
                {prayerLabel(next, friday)}
              </span>
              {times && (
                <span className="tabular text-[16px] text-ink-2 md:text-[18px]">
                  {formatTime(times[next], tz)}
                </span>
              )}
            </div>
            <BigNumber tint size={50} className="mt-1 md:!text-[64px]" rollKey={times ? minutesUntilNext : -1}>
              <span suppressHydrationWarning>{times ? formatCountdown(minutesUntilNext) : '…'}</span>
            </BigNumber>
            {makrooh?.isMakrooh && (
              <p className="m-0 mt-2 text-[13.5px] font-medium text-ink-2">
                Avoid voluntary prayer for {formatCountdown(makrooh.minutesRemaining)}.
              </p>
            )}
          </div>

          {((current && !currentDone) || (current && justMarkedPrayer === current)) && (
            <div className="md:w-[300px] md:shrink-0">
              {!currentDone ? (
                <Button size="lg" block onClick={() => setPrayed(current, true)}>
                  I’ve prayed {prayerLabel(current, friday)}
                </Button>
              ) : (
                <div className="flex items-center justify-between gap-3 border-t border-line pt-3 md:border-t-0 md:pt-0">
                  <span className="flex min-w-0 items-center gap-2.5 text-[15px] font-medium text-ink">
                    <Mark state="prayed" size={20} />
                    <span className="truncate">{prayerLabel(current, friday)} is marked as prayed.</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrayed(current, false)}
                    className="s-quiet shrink-0 text-[13.5px]"
                  >
                    Undo prayer
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive five-prayer progress rail */}
        <div className="mt-5 border-t border-line pt-3.5">
          <div className="flex items-baseline justify-between text-[12.5px] font-medium text-ink-2">
            <span>Day progress</span>
            <span className="tabular">{prayedCount} of 5 prayers kept</span>
          </div>
          <div className="mt-2.5 grid grid-cols-5 gap-2">
            {ORDER.map((p) => {
              const status = log?.prayers[p] ?? null;
              const state = prayerRowState(p, status, next);
              const started = times ? canMark(times[p], now) : false;
              const prayed = isPrayed(status);
              const label = shortPrayerLabel(p, friday);
              const barColor =
                state === 'done'
                  ? 'bg-tint'
                  : state === 'next'
                    ? 'border border-tint bg-tint-soft'
                    : state === 'missed'
                      ? 'bg-danger'
                      : 'bg-line-2';
              const textColor =
                state === 'next'
                  ? 'font-semibold text-tint'
                  : state === 'done'
                    ? 'font-semibold text-ink'
                    : 'text-ink-2';

              const content = (
                <>
                  <span className="flex items-baseline justify-between gap-1 text-[12px] leading-tight">
                    <span className={textColor}>{label}</span>
                    {times && (
                      <span className="hidden text-[11px] text-ink-3 tabular sm:inline">
                        {formatTime(times[p], tz).replace(/ [AP]M$/, '')}
                      </span>
                    )}
                  </span>
                  <span className={`mt-1.5 block h-2 w-full rounded-full ${barColor}`} />
                </>
              );

              return started ? (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrayed(p, !prayed)}
                  aria-label={`${prayerLabel(p, friday)}, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}`}
                  className="min-h-[44px] w-full py-1 text-left transition-opacity hover:opacity-80"
                >
                  {content}
                </button>
              ) : (
                <div key={p} className="min-h-[44px] py-1">
                  {content}
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Balanced 2-column Swiss workspace */}
      <div className="mt-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        {/* Left: Prayer schedule + sun and night times */}
        <div className="min-w-0">
          <SectionHead action={<span className="tabular text-ink-2">{prayedCount} of 5</span>}>Prayers</SectionHead>
          {ORDER.map((p) => {
            const status = log?.prayers[p] ?? null;
            const state = prayerRowState(p, status, next);
            const started = times ? canMark(times[p], now) : false;
            const prayed = isPrayed(status);
            const sub =
              started && current === p && !prayed
                ? 'Now, tap to mark'
                : prayed
                  ? 'Prayed, tap to undo'
                  : status === 'missed'
                    ? 'Missed, tap to mark'
                    : undefined;

            return (
              <Row
                key={p}
                title={prayerLabel(p, friday)}
                sub={sub}
                detail={times ? formatTime(times[p], tz) : ''}
                emphasis={state === 'next'}
                leading={
                  <StateIcon
                    name={PRAYER_ICON[p]}
                    state={state}
                    label={`${prayerLabel(p, friday)}, ${state === 'done' ? 'prayed' : state === 'next' ? 'next' : state === 'missed' ? 'missed' : 'not yet'}`}
                  />
                }
                onClick={started ? () => setPrayed(p, !prayed) : undefined}
                ariaLabel={started ? `${prayerLabel(p, friday)}, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}` : undefined}
              />
            );
          })}

          {times && (
            <>
              <SectionHead>Sun and night</SectionHead>
              <Row
                title="Sunrise"
                sub="Morning end of Fajr"
                detail={formatTime(times.sunrise, tz)}
                leading={<StateIcon name="sunrise" state="later" label="Sunrise" />}
                href="/salah"
              />
              <Row
                title="Last third of the night"
                sub="Begins before Fajr"
                detail={formatTime(times.lastThirdOfNight, tz)}
                leading={<StateIcon name="night" state="later" label="Last third of the night" />}
                href="/salah"
              />
            </>
          )}
        </div>

        {/* Right: Moment's verified dhikr + daily tools */}
        <div className="min-w-0">
          <SectionHead
            action={
              <Link href="/adhkar" className="text-tint no-underline">
                {adhkarDoneCount} of {periodAdhkar.length} read
              </Link>
            }
          >
            {friday ? 'Friday and adhkār' : afternoon ? 'For this evening' : 'For this morning'}
          </SectionHead>

          {activeDhikr && (
            <div className="border-b border-line px-[var(--gutter)] py-4 md:px-8">
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 text-[15px] font-semibold text-ink">{activeDhikr.title}</p>
                <Mark state={activeDhikrChecked ? 'prayed' : 'later'} size={24}>
                  {activeDhikr.targetCount}
                </Mark>
              </div>
              <p
                lang="ar"
                dir="rtl"
                className="font-quran m-0 mt-3 text-right text-[23px] leading-[1.9] text-ink"
              >
                {activeDhikr.ar}
              </p>
              <p className="m-0 mt-2 text-[14.5px] leading-relaxed text-ink-2">
                {activeDhikr.en}
              </p>
              <p className="m-0 mt-1.5 text-[12.5px] text-ink-3">
                {activeDhikr.source.replace(' · ', ', ')}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Button
                  size="md"
                  variant={activeDhikrChecked ? 'soft' : 'primary'}
                  onClick={() => toggleActiveDhikr(activeDhikr.id)}
                >
                  {activeDhikrChecked ? 'Recited today' : 'Mark recited'}
                </Button>
                <div className="flex items-center gap-5">
                  {periodAdhkar.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDhikrOffset((n) => n + 1)}
                      className="s-quiet text-[14px]"
                    >
                      Next dhikr
                    </button>
                  )}
                  <Link href="/adhkar" className="s-quiet text-[14px]">
                    Open all
                  </Link>
                </div>
              </div>
            </div>
          )}

          {friday && (
            <>
              <Row
                title="Sūrat al-Kahf"
                sub="Read it any time before Maghrib"
                detail={jumuah?.kahfRead ? 'Done' : undefined}
                leading={<StateIcon name="kahf" state={jumuah?.kahfRead ? 'done' : 'later'} />}
                onClick={() => toggleJumuah({ kahfRead: !jumuah?.kahfRead })}
                ariaLabel={jumuah?.kahfRead ? 'Sūrat al-Kahf read, tap to undo' : 'Mark Sūrat al-Kahf as read'}
              />
              <Row
                title="Ṣalawāt on the Prophet ﷺ"
                detail={`${jumuah?.salawatCount ?? 0}`}
                leading={<StateIcon name="salawat" state={(jumuah?.salawatCount ?? 0) > 0 ? 'done' : 'later'} />}
                href="/tasbeeh"
              />
            </>
          )}

          <SectionHead>Continue and tools</SectionHead>
          <Row
            title="Qur’an"
            sub={summary.lastReadLabel ?? 'Continue where you left off'}
            leading={<StateIcon name="book" state="later" label="Qur’an" />}
            href="/quran"
          />
          <Row
            title="Tasbīḥ"
            sub={summary.tasbihTotal > 0 ? `${summary.tasbihTotal.toLocaleString()} lifetime counts` : 'Keep count on your device'}
            leading={<StateIcon name="beads" state="later" label="Tasbīḥ" />}
            href="/tasbeeh"
          />
          <Row
            title="Masjids"
            sub={`Nearest mosques around ${location.city}`}
            leading={<ToolIcon name="masjid" />}
            href="/masjids"
          />
          <Row
            title="Qibla"
            sub={`Towards Makkah from ${location.city}`}
            detail={`${qiblaBearing}° ${qiblaDir.en}`}
            leading={<ToolIcon name="qibla" />}
            href="/qibla"
          />
          {summary.qadaRemaining > 0 ? (
            <Row
              title="Qaḍāʾ"
              sub="Make up missed prayers one at a time"
              detail={`${summary.qadaRemaining} left`}
              leading={<ToolIcon name="qada" />}
              href="/qada"
            />
          ) : (
            <Row
              title="Insights"
              sub="Prayer and Qur’an history across 7, 30, and 90 days"
              leading={<ToolIcon name="insights" />}
              href="/insights"
            />
          )}
        </div>
      </div>
    </div>
  );
}
