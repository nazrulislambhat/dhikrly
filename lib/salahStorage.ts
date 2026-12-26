import type {
  DayLog,
  SalahSettings,
  PrayerStatus,
  LocalMasjidSettings,
  LocalMasjidItem,
} from '@/types/salah';
import { MAX_LOCAL_MASJIDS } from '@/types/salah';
import { getDateKey } from './dates';

/** Delayed counts as prayed — the prayer was performed, just not on time */
export const isPrayed = (s: PrayerStatus): boolean =>
  s === 'prayed' || s === 'jamah' || s === 'delayed';

const LOG_KEY = 'salah_log_v1';
const SETTINGS_KEY = 'salah_settings_v1';

function ls(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export function loadSalah<T>(key: string, fallback: T): T {
  try {
    const raw = ls()?.getItem(key);
    return raw != null ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

export function saveSalah(key: string, val: unknown): void {
  try { ls()?.setItem(key, JSON.stringify(val)); } catch { /* quota */ }
}

export function emptyDay(date: string): DayLog {
  return {
    date,
    prayers: { fajr: null, dhuhr: null, asr: null, maghrib: null, isha: null },
    sunnah: { fajrPre: false, dhuhrPre: false, dhuhrPost: false, asrPre: false, maghribPost: false, ishaPost: false },
    tahajjud: { prayed: false, rakats: 0, durationMinutes: 0 },
    nafl: { ishraq: false, duha: false, awwabin: false },
  };
}

export function normalizeDayLog(log: Partial<DayLog> | null | undefined, date: string): DayLog {
  const empty = emptyDay(date);
  if (!log || typeof log !== 'object') return empty;
  return {
    ...empty,
    ...log,
    date: log.date || date,
    prayers: {
      ...empty.prayers,
      ...(log.prayers && typeof log.prayers === 'object' ? log.prayers : {}),
    },
    sunnah: {
      ...empty.sunnah,
      ...(log.sunnah && typeof log.sunnah === 'object' ? log.sunnah : {}),
    },
    tahajjud: {
      ...empty.tahajjud,
      ...(log.tahajjud && typeof log.tahajjud === 'object' ? log.tahajjud : {}),
    },
    nafl: {
      ...empty.nafl,
      ...(log.nafl && typeof log.nafl === 'object' ? log.nafl : {}),
    },
  };
}

export function getAllLogs(): Record<string, DayLog> {
  return loadSalah<Record<string, DayLog>>(LOG_KEY, {});
}

export function getDayLog(date: string): DayLog {
  const all = getAllLogs();
  return normalizeDayLog(all[date], date);
}

export function saveDayLog(log: DayLog): void {
  const all = getAllLogs();
  all[log.date] = log;
  const keys = Object.keys(all).sort();
  if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete all[k]);
  saveSalah(LOG_KEY, all);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
  }
}

export function saveAllLogs(logs: Record<string, DayLog>): void {
  const keys = Object.keys(logs).sort();
  if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete logs[k]);
  saveSalah(LOG_KEY, logs);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
  }
}

export const DEFAULT_SALAH_SETTINGS: SalahSettings = {
  calcMethod: 'Karachi',
  asrMethod: 'Standard',
  trackSunnah: true,
  trackTahajjud: true,
  trackNafl: true,
  tahajjudNotif: false,
  location: null,
  localMasjid: null,
  localMasjids: [],
  selectedMasjidId: null,
};

export function getSalahSettings(): SalahSettings {
  return loadSalah<SalahSettings>(SETTINGS_KEY, DEFAULT_SALAH_SETTINGS);
}

export function saveSalahSettings(s: SalahSettings): void {
  saveSalah(SETTINGS_KEY, s);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('dhikrly:salah-settings-updated'));
  }
}

/** Returns the list of up to 5 local masjids */
export function getLocalMasjidsList(settings?: SalahSettings): LocalMasjidItem[] {
  const s = settings ?? getSalahSettings();
  if (s.localMasjids && Array.isArray(s.localMasjids) && s.localMasjids.length > 0) {
    return s.localMasjids.slice(0, MAX_LOCAL_MASJIDS);
  }
  if (s.localMasjid?.masjids && Array.isArray(s.localMasjid.masjids) && s.localMasjid.masjids.length > 0) {
    return s.localMasjid.masjids.slice(0, MAX_LOCAL_MASJIDS);
  }
  // Migration fallback from single localMasjid if exists
  if (s.localMasjid && s.localMasjid.masjidName) {
    return [
      {
        id: s.localMasjid.selectedId || 'masjid_default',
        name: s.localMasjid.masjidName,
        label: 'Primary',
        notes: s.localMasjid.notes,
        timings: s.localMasjid.timings || {},
        updatedAt: s.localMasjid.updatedAt || new Date().toISOString(),
      },
    ];
  }
  return [];
}

/** Returns the active / selected masjid */
export function getActiveLocalMasjid(settings?: SalahSettings): LocalMasjidItem | null {
  const s = settings ?? getSalahSettings();
  const list = getLocalMasjidsList(s);
  if (list.length === 0) return null;
  const activeId = s.selectedMasjidId ?? s.localMasjid?.selectedId;
  const found = list.find((m) => m.id === activeId);
  return found ?? list[0];
}

/** Returns the list of tracked deleted masjid IDs (tombstones) */
export function getDeletedMasjidIds(): string[] {
  const s = getSalahSettings();
  return Array.isArray(s.deletedMasjidIds) ? s.deletedMasjidIds : [];
}

/** Save list of up to 5 local masjids and active selection */
export function saveLocalMasjidsList(
  masjids: LocalMasjidItem[],
  selectedId?: string | null,
): void {
  const current = getSalahSettings();
  const capped = (masjids || []).slice(0, MAX_LOCAL_MASJIDS);
  const activeId = selectedId !== undefined ? selectedId : (current.selectedMasjidId ?? capped[0]?.id ?? null);
  const activeMasjid = capped.find((m) => m.id === activeId) ?? capped[0] ?? null;

  // Track any masjid that was in current list but is now removed
  const currentList = Array.isArray(current.localMasjids) ? current.localMasjids : [];
  const cappedIds = new Set(capped.map((m) => m.id));
  const newDeletedIds: string[] = [];
  for (const m of currentList) {
    if (!cappedIds.has(m.id)) {
      newDeletedIds.push(m.id);
      if (m.name?.trim()) {
        newDeletedIds.push(m.name.trim().toLowerCase().replace(/\s+/g, '_'));
      }
    }
  }
  if (current.localMasjid?.masjidName && capped.length === 0) {
    if (current.localMasjid.selectedId) {
      newDeletedIds.push(current.localMasjid.selectedId);
    }
    newDeletedIds.push(current.localMasjid.masjidName.trim().toLowerCase().replace(/\s+/g, '_'));
  }

  const existingDeleted = Array.isArray(current.deletedMasjidIds) ? current.deletedMasjidIds : [];
  const allDeleted = Array.from(new Set([...existingDeleted, ...newDeletedIds]));

  const updated: SalahSettings = {
    ...current,
    localMasjids: capped,
    selectedMasjidId: capped.length > 0 ? (activeMasjid?.id ?? null) : null,
    deletedMasjidIds: allDeleted,
    // Keep localMasjid in sync for backward compatibility
    localMasjid: activeMasjid
      ? {
          enabled: true,
          masjidName: activeMasjid.name,
          notes: activeMasjid.notes,
          timings: activeMasjid.timings,
          updatedAt: activeMasjid.updatedAt,
          masjids: capped,
          selectedId: activeMasjid.id,
        }
      : null,
  };

  saveSalahSettings(updated);
}

export function getLocalMasjidSettings(): LocalMasjidSettings | null {
  const active = getActiveLocalMasjid();
  if (!active) return null;
  const all = getLocalMasjidsList();
  return {
    enabled: true,
    masjidName: active.name,
    notes: active.notes,
    timings: active.timings,
    updatedAt: active.updatedAt,
    masjids: all,
    selectedId: active.id,
  };
}

export function saveLocalMasjidSettings(localMasjid: LocalMasjidSettings | null): void {
  if (!localMasjid || localMasjid.enabled === false) {
    saveLocalMasjidsList([], null);
    return;
  }
  if (Array.isArray(localMasjid.masjids)) {
    saveLocalMasjidsList(localMasjid.masjids, localMasjid.selectedId ?? null);
    return;
  }
  if (!localMasjid.masjidName?.trim()) {
    saveLocalMasjidsList([], null);
    return;
  }
  const item: LocalMasjidItem = {
    id: localMasjid.selectedId || 'masjid_default',
    name: localMasjid.masjidName.trim(),
    notes: localMasjid.notes,
    timings: localMasjid.timings || {},
    updatedAt: localMasjid.updatedAt || new Date().toISOString(),
  };
  saveLocalMasjidsList([item], item.id);
}

export function computeDayScore(log?: DayLog | null): number {
  if (!log || !log.prayers || typeof log.prayers !== 'object') return 0;
  const prayers = Object.values(log.prayers);
  const prayed = prayers.filter(p => isPrayed(p)).length;
  return prayed / 5;
}

export function getRecentLogs(days: number): DayLog[] {
  const all = getAllLogs();
  const result: DayLog[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    result.push(normalizeDayLog(all[key], key));
  }
  return result;
}
