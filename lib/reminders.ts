/**
 * Reminders made with quick add. Stored on the device (and synced with the
 * rest of the user's data once the new backend lands).
 */
import type { ParsedReminder, PrayerAnchor, ReminderRepeat, ReminderWhen } from '@/lib/quickAdd';
import { PRAYER_NAME, repeatLabel, whenLabel } from '@/lib/quickAdd';

export const REMINDERS_KEY = 'dhikrly_reminders_v1';
export const REMINDERS_UPDATED_EVENT = 'dhikrly:reminders-updated';

export interface Reminder extends Omit<ParsedReminder, 'spans'> {
  id: string;
  /** What the user typed. */
  text: string;
  createdAt: string;
  /** Dates (YYYY-MM-DD) the reminder was ticked off. */
  doneOn: string[];
}

type Times = Partial<Record<Exclude<PrayerAnchor, 'jumuah'>, Date>>;

const pad2 = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function validRepeat(r: unknown): r is ReminderRepeat {
  if (!isObj(r)) return false;
  if (r.kind === 'daily') return true;
  if (r.kind === 'weekly') return Array.isArray(r.days) && r.days.length > 0 && r.days.every((d) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6);
  if (r.kind === 'once') return typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date);
  return false;
}

function validWhen(w: unknown): w is ReminderWhen | null {
  if (w === null) return true;
  if (!isObj(w)) return false;
  if (w.kind === 'every-prayer') return true;
  if (w.kind === 'prayer') return typeof w.prayer === 'string' && w.prayer in PRAYER_NAME && (w.relation === 'before' || w.relation === 'after');
  if (w.kind === 'time') return Number.isInteger(w.hour) && Number.isInteger(w.minute) && (w.hour as number) < 24 && (w.minute as number) < 60;
  if (w.kind === 'part') return w.part === 'morning' || w.part === 'evening' || w.part === 'night';
  return false;
}

export function sanitizeReminders(raw: unknown): Reminder[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (r): r is Reminder =>
      isObj(r) &&
      typeof r.id === 'string' &&
      typeof r.text === 'string' &&
      typeof r.title === 'string' &&
      typeof r.category === 'string' &&
      validRepeat(r.repeat) &&
      validWhen(r.when) &&
      Array.isArray(r.doneOn),
  );
}

export function loadReminders(): Reminder[] {
  if (typeof window === 'undefined') return [];
  try {
    return sanitizeReminders(JSON.parse(localStorage.getItem(REMINDERS_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function saveReminders(list: Reminder[]): void {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
  window.dispatchEvent(new Event(REMINDERS_UPDATED_EVENT));
}

export function createReminder(text: string, parsed: ParsedReminder, now = new Date()): Reminder {
  const { spans: _spans, ...rest } = parsed;
  void _spans;
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `r-${now.getTime()}`;
  return { ...rest, id, text: text.trim(), createdAt: now.toISOString(), doneOn: [] };
}

export function addReminder(reminder: Reminder): void {
  saveReminders([reminder, ...loadReminders()]);
}

export function removeReminder(id: string): void {
  saveReminders(loadReminders().filter((r) => r.id !== id));
}

export function toggleReminderDone(id: string, day: string): void {
  saveReminders(
    loadReminders().map((r) =>
      r.id === id ? { ...r, doneOn: r.doneOn.includes(day) ? r.doneOn.filter((d) => d !== day) : [...r.doneOn, day].slice(-60) } : r,
    ),
  );
}

export function occursOn(r: Pick<Reminder, 'repeat'>, day: Date): boolean {
  if (r.repeat.kind === 'daily') return true;
  if (r.repeat.kind === 'weekly') return r.repeat.days.includes(day.getDay());
  return r.repeat.date === dateKey(day);
}

const PART_TIME: Record<'morning' | 'evening' | 'night', [number, number]> = {
  morning: [7, 0],
  evening: [17, 30],
  night: [21, 30],
};

/**
 * When the reminder is due on `day`. Prayer anchors use today's real prayer
 * instants moved by whole days, so they stay right when the device's time zone
 * differs from the saved city's (a traveller); clock times are device-local.
 */
function dueAt(r: Pick<Reminder, 'when'>, day: Date, times: Times, now: Date): Date | null {
  const dayOffset = Math.round((startOfDay(day).getTime() - startOfDay(now).getTime()) / 86_400_000);
  const shift = (t?: Date) => (t ? new Date(t.getTime() + dayOffset * 86_400_000) : null);
  const at = (h: number, m: number) => {
    const d = new Date(day);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const w = r.when;
  if (!w) return null;
  if (w.kind === 'time') return at(w.hour, w.minute);
  if (w.kind === 'part') return at(...PART_TIME[w.part]);
  if (w.kind === 'prayer') return shift(times[w.prayer === 'jumuah' ? 'dhuhr' : w.prayer]);
  // After every prayer: the next prayer still to come that day.
  const order: (keyof Times)[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const p of order) {
    const t = shift(times[p]);
    if (t && (dayOffset > 0 || t > now)) return t;
  }
  return shift(times.isha);
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export interface NextDue {
  /** The day it is next due, or null if a one-off date has passed. */
  day: Date | null;
  /** Clock time when known. */
  at: Date | null;
  doneToday: boolean;
  dueToday: boolean;
  label: string;
}

/** When the reminder is next due, as a short line for the card: "Fri 18 Dec · after Jumuʿah". */
export function nextDue(r: Reminder, now: Date, times: Times, format: (d: Date) => string): NextDue {
  const today = dateKey(now);
  const doneToday = r.doneOn.includes(today);
  const dueToday = occursOn(r, now);
  let day: Date | null = null;
  for (let i = 0; i < 8; i += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    if (!occursOn(r, d)) continue;
    // Ticked today: move on. Not ticked: stays "today" until midnight even if its time has passed.
    if (i === 0 && doneToday) continue;
    day = d;
    break;
  }
  if (!day) return { day: null, at: null, doneToday, dueToday, label: r.repeat.kind === 'once' ? 'Past' : repeatLabel(r.repeat, now) };
  const at = dueAt(r, day, times, now);
  const isToday = dateKey(day) === today;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayWord = isToday
    ? 'Today'
    : dateKey(day) === dateKey(tomorrow)
      ? 'Tomorrow'
      : day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const w = whenLabel(r.when);
  const clock = at && r.when?.kind !== 'time' ? ` (${format(at)})` : '';
  const label = w ? `${dayWord} · ${w.charAt(0).toLowerCase()}${w.slice(1)}${clock}` : dayWord;
  return { day, at, doneToday, dueToday, label };
}
