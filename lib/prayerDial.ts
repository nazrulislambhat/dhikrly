/**
 * Geometry for the 24-hour prayer dial: midnight at the top, noon at the
 * bottom, clockwise. Pure functions so they can be unit-tested.
 */
import type { PrayerName, PrayerTimesResult } from '@/types/salah';

export const DIAL_PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerName, { en: string; ar: string }> = {
  fajr: { en: 'Fajr', ar: 'الفجر' },
  dhuhr: { en: 'Dhuhr', ar: 'الظهر' },
  asr: { en: 'Asr', ar: 'العصر' },
  maghrib: { en: 'Maghrib', ar: 'المغرب' },
  isha: { en: 'Isha', ar: 'العشاء' },
};

/** Minutes since local midnight, as a 0–360° angle where 0° points up. */
export function timeToAngle(date: Date): number {
  const minutes = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
  return (minutes / 1440) * 360;
}

export function pointOnDial(angleDeg: number, radius: number, center: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((center + radius * Math.cos(rad)).toFixed(2)),
    y: Number((center + radius * Math.sin(rad)).toFixed(2)),
  };
}

/** SVG arc path from one angle to another, clockwise. */
export function arcPath(fromDeg: number, toDeg: number, radius: number, center: number): string {
  let sweep = toDeg - fromDeg;
  if (sweep < 0) sweep += 360;
  if (sweep <= 0.01) return '';
  const start = pointOnDial(fromDeg, radius, center);
  const end = pointOnDial(fromDeg + sweep, radius, center);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M${start.x} ${start.y} A${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

/** `2:05` / `0:42` style countdown in hours:minutes, rounded up to the next minute. */
export function formatCountdown(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function prayerTime(times: PrayerTimesResult, name: PrayerName): Date {
  return times[name];
}
