import type { PrayerTimesResult, SalahLocation } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';
import { getActiveLocalMasjid, getSalahSettings } from '@/lib/salahStorage';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

export type DayPeriodId = 'fajr' | 'duha' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface DayPeriodState {
  period: DayPeriodId;
  nextPeriod: DayPeriodId;
  heading: string;
  untilText: string;
  bandText: string;
  nextLabel: string;
  nextTimeFormatted: string;
  nextTargetTime: Date;
  boundaryAt: Date;
  isFriday: boolean;
}

export const DAY_PERIOD_LABELS: Record<DayPeriodId, string> = {
  fajr: 'Fajr',
  duha: 'Ḍuḥā',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

/** Default preference: sidebar follows the time of day unless explicitly disabled in Settings. */
export function getSidebarFollowsTime(): boolean {
  const settings = load<{ sidebarFollowsTime?: boolean }>(SETTINGS_KEY, {});
  return settings.sidebarFollowsTime !== false;
}

export function setSidebarFollowsTime(enabled: boolean): void {
  const settings = load<Record<string, unknown>>(SETTINGS_KEY, {});
  save(SETTINGS_KEY, { ...settings, sidebarFollowsTime: enabled });
  if (typeof document !== 'undefined') {
    if (enabled) {
      document.documentElement.removeAttribute('data-period-sidebar');
    } else {
      document.documentElement.setAttribute('data-period-sidebar', 'off');
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dhikrly:period-sidebar-pref-changed', {
        detail: { enabled },
      }),
    );
  }
}

export function isFridayInTimezone(date: Date, timezone?: string): boolean {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(date);
    return weekday === 'Fri';
  } catch {
    return date.getDay() === 5;
  }
}

export function formatShortClock(date: Date, timezone?: string): string {
  try {
    return formatTime(date, timezone).replace(/\s?(AM|PM)$/i, '').trim();
  } catch {
    const hours = date.getHours();
    const mins = date.getMinutes();
    const h = hours % 12 === 0 ? 12 : hours % 12;
    return `${h}:${String(mins).padStart(2, '0')}`;
  }
}

export function formatPeriodCountdown(diffMs: number): string {
  if (diffMs <= 0) return 'now';
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60_000));
  if (totalMinutes >= 60) {
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
  }
  return `${totalMinutes} min`;
}

/**
 * Parse a local "HH:mm" string onto the calendar date of `now` in `timezone`.
 * Uses noon reference offset so any DST shift is respected accurately.
 */
export function parseTimeOnDate(
  timeStr: string | undefined,
  referenceDate: Date,
  timezone?: string,
): Date | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;
  const targetH = Number(parts[0]);
  const targetM = Number(parts[1]);
  if (!Number.isFinite(targetH) || !Number.isFinite(targetM)) return null;
  if (targetH < 0 || targetH > 23 || targetM < 0 || targetM > 59) return null;

  if (!timezone) {
    const d = new Date(referenceDate);
    d.setHours(targetH, targetM, 0, 0);
    return d;
  }

  try {
    const partsFmt = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: timezone,
    }).formatToParts(referenceDate);

    const get = (t: string) => Number(partsFmt.find((p) => p.type === t)?.value ?? '0');
    const curH = get('hour') === 24 ? 0 : get('hour');
    const curM = get('minute');
    const curS = get('second');
    const currentSecondsOfDay = curH * 3600 + curM * 60 + curS;
    const targetSecondsOfDay = targetH * 3600 + targetM * 60;
    const deltaMs = (targetSecondsOfDay - currentSecondsOfDay) * 1000;
    return new Date(referenceDate.getTime() + deltaMs);
  } catch {
    const d = new Date(referenceDate);
    d.setHours(targetH, targetM, 0, 0);
    return d;
  }
}

export interface ResolveDayPeriodInput {
  now: Date;
  todayTimes: PrayerTimesResult;
  tomorrowTimes?: PrayerTimesResult | null;
  timezone?: string;
  /** Optional "HH:mm" masjid khuṭbah time used on Fridays during Ḍuḥā. */
  fridayKhutbahTime?: string;
}

/**
 * Resolve the current part of the day (`fajr | duha | dhuhr | asr | maghrib | isha`),
 * next period, "until …" line, and band countdown text.
 */
export function resolveDayPeriod({
  now,
  todayTimes,
  tomorrowTimes,
  timezone,
  fridayKhutbahTime,
}: ResolveDayPeriodInput): DayPeriodState {
  const isFriday = isFridayInTimezone(now, timezone);
  const t = now.getTime();

  const fajrMs = todayTimes.fajr.getTime();
  const sunriseMs = todayTimes.sunrise.getTime();
  const dhuhrMs = todayTimes.dhuhr.getTime();
  const asrMs = todayTimes.asr.getTime();
  const maghribMs = todayTimes.maghrib.getTime();
  const ishaMs = todayTimes.isha.getTime();

  let period: DayPeriodId;
  let nextPeriod: DayPeriodId;
  let nextLabel: string;
  let nextTargetTime: Date;
  let boundaryAt: Date;

  if (t < fajrMs) {
    // Past midnight, before today's Fajr: still Isha from last night.
    period = 'isha';
    nextPeriod = 'fajr';
    nextLabel = 'Fajr';
    nextTargetTime = todayTimes.fajr;
    boundaryAt = todayTimes.fajr;
  } else if (t < sunriseMs) {
    period = 'fajr';
    nextPeriod = 'duha';
    nextLabel = 'Sunrise';
    nextTargetTime = todayTimes.sunrise;
    boundaryAt = todayTimes.sunrise;
  } else if (t < dhuhrMs) {
    period = 'duha';
    nextPeriod = 'dhuhr';
    nextLabel = isFriday ? 'Jumuʿah' : 'Dhuhr';
    const masjidKhutbah = isFriday
      ? parseTimeOnDate(fridayKhutbahTime, now, timezone)
      : null;
    nextTargetTime =
      masjidKhutbah && masjidKhutbah.getTime() > t
        ? masjidKhutbah
        : todayTimes.dhuhr;
    boundaryAt = todayTimes.dhuhr;
  } else if (t < asrMs) {
    period = 'dhuhr';
    nextPeriod = 'asr';
    nextLabel = 'Asr';
    nextTargetTime = todayTimes.asr;
    boundaryAt = todayTimes.asr;
  } else if (t < maghribMs) {
    period = 'asr';
    nextPeriod = 'maghrib';
    nextLabel = 'Maghrib';
    nextTargetTime = todayTimes.maghrib;
    boundaryAt = todayTimes.maghrib;
  } else if (t < ishaMs) {
    period = 'maghrib';
    nextPeriod = 'isha';
    nextLabel = 'Isha';
    nextTargetTime = todayTimes.isha;
    boundaryAt = todayTimes.isha;
  } else {
    period = 'isha';
    nextPeriod = 'fajr';
    nextLabel = 'Fajr';
    const nextFajr =
      tomorrowTimes?.fajr ?? new Date(todayTimes.fajr.getTime() + 86_400_000);
    nextTargetTime = nextFajr;
    boundaryAt = nextFajr;
  }

  const heading = period === 'dhuhr' && isFriday ? 'Jumuʿah' : DAY_PERIOD_LABELS[period];
  const nextTimeFormatted = formatShortClock(nextTargetTime, timezone);
  const untilLabelName = period === 'fajr' ? 'sunrise' : nextLabel;
  const untilText = `until ${untilLabelName} at ${nextTimeFormatted}`;
  const countdown = formatPeriodCountdown(nextTargetTime.getTime() - t);
  const bandText =
    countdown === 'now' ? `${nextLabel} now` : `${nextLabel} in ${countdown}`;

  return {
    period,
    nextPeriod,
    heading,
    untilText,
    bandText,
    nextLabel,
    nextTimeFormatted,
    nextTargetTime,
    boundaryAt,
    isFriday,
  };
}

/** Read optional Friday khuṭbah time ("HH:mm") from the user's active local masjid. */
export function getActiveFridayKhutbahTime(location?: SalahLocation | null): string | undefined {
  if (typeof window === 'undefined') return undefined;
  void location;
  const settings = getSalahSettings();
  const masjid = getActiveLocalMasjid(settings);
  if (!masjid?.timings?.dhuhr) return undefined;
  return masjid.timings.dhuhr.iqamahTime || masjid.timings.dhuhr.azanTime || undefined;
}
