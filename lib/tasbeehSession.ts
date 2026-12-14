/**
 * Today's tasbīḥ session, shared between the Tasbīḥ screen (which writes it)
 * and the Today screen (which shows it). A session from an earlier day is
 * treated as empty, so the widget never shows yesterday's count as today's.
 */
import { getTodayKey } from '@/lib/dates';

export const TASBEEH_SESSION_KEY = 'dhikrly_tasbeeh_session_v1';
export const TASBEEH_UPDATED_EVENT = 'dhikrly:tasbeeh-updated';

export interface TasbeehSession {
  date: string;
  presetId: string;
  nameAr: string;
  name: string;
  count: number;
  target: number;
  rounds: number;
  /** Everything counted today across all sessions and presets. */
  todayTotal: number;
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

export function sanitizeTasbeehSession(raw: unknown, today = getTodayKey()): TasbeehSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Partial<TasbeehSession>;
  if (v.date !== today) return null;
  if (typeof v.presetId !== 'string' || typeof v.nameAr !== 'string' || typeof v.name !== 'string') return null;
  if (!isCount(v.count) || !isCount(v.rounds) || !isCount(v.target)) return null;
  return {
    date: v.date,
    presetId: v.presetId,
    nameAr: v.nameAr,
    name: v.name,
    count: v.count,
    target: v.target,
    rounds: v.rounds,
    todayTotal: isCount(v.todayTotal) ? v.todayTotal : v.count,
  };
}

export function loadTasbeehSession(today = getTodayKey()): TasbeehSession | null {
  if (typeof window === 'undefined') return null;
  try {
    return sanitizeTasbeehSession(JSON.parse(window.localStorage.getItem(TASBEEH_SESSION_KEY) ?? 'null'), today);
  } catch {
    return null;
  }
}

export function saveTasbeehSession(session: Omit<TasbeehSession, 'date'>): void {
  if (typeof window === 'undefined') return;
  try {
    const value: TasbeehSession = { ...session, date: getTodayKey() };
    window.localStorage.setItem(TASBEEH_SESSION_KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(TASBEEH_UPDATED_EVENT));
  } catch {
    // Storage full or blocked: the counter keeps working in memory.
  }
}
