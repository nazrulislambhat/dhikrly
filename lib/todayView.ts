import type { PrayerName, PrayerStatus } from '@/types/salah';

export type RowState = 'done' | 'next' | 'later' | 'missed';

/** “33 min”, “1 hr 26 min”, “7 hr”. */
export function formatCountdown(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}

/** How a prayer row looks: prayed, the next one, or not yet. A missed mark only shows when the user set it. */
export function prayerRowState(name: PrayerName, status: PrayerStatus, next: PrayerName): RowState {
  if (status === 'missed') return 'missed';
  if (status) return 'done';
  if (name === next) return 'next';
  return 'later';
}

/** A prayer can be marked once its time has started. */
export function canMark(prayerTime: Date, now: Date): boolean {
  return now.getTime() >= prayerTime.getTime();
}
