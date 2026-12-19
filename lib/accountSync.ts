/**
 * One sync for the whole account, run on every page, not only on Adhkār.
 *
 * - The device-only features (tasbīḥ, qaḍāʾ, Names, ...) through lib/deviceSync.
 * - Adhkār ticks for the last week: ticks from other devices are added here.
 *   Unticking and pushing stay with the Adhkār page (hooks/useSync), which owns them.
 * - 10,000 Istighfār and the Qur'an tracker: merged both ways.
 */

import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import { load, save, STORAGE_KEY } from '@/lib/storage';
import { syncDeviceData } from '@/lib/deviceSync';
import { announcePushed, withRemoteApply } from '@/lib/realtimeSync';
import {
  loadIstighfar10kState,
  mergeIstighfar10kState,
  sanitizeIstighfar10kState,
  saveIstighfar10kState,
  type Istighfar10kState,
} from '@/lib/istighfar10k';
import { getQuranTrackerData, mergeQuranTrackerData, saveQuranTrackerData, type QuranTrackerData } from '@/lib/quranTracker';

export const ACCOUNT_SYNC_EVENT = 'dhikrly:account-synced';
export const LAST_SYNC_KEY = 'dhikrly_last_account_sync_v1';

export interface AccountSyncResult {
  ok: boolean;
  /** What changed on this device: device groups, plus 'adhkar', 'istighfar', 'quran'. */
  changed: string[];
  at: number;
}

/** Add the ticks another device made. Never removes a tick this device has. */
export function addRemoteTicks(
  local: Record<string, Record<string, boolean>>,
  remoteRows: { date: string; checked: Record<string, boolean> | null }[],
): { merged: Record<string, Record<string, boolean>>; changed: boolean } {
  const merged = { ...local };
  let changed = false;
  for (const row of remoteRows) {
    if (!row.checked || typeof row.checked !== 'object') continue;
    const day = { ...(merged[row.date] ?? {}) };
    for (const [id, done] of Object.entries(row.checked)) {
      if (done === true && day[id] !== true) {
        day[id] = true;
        changed = true;
      }
    }
    merged[row.date] = day;
  }
  return { merged, changed };
}

/** A tracker's content without its timestamp: what is worth comparing and pushing. */
const quranContent = (q: QuranTrackerData | null | undefined) =>
  q ? JSON.stringify({ s: [...(q.completedSurahs ?? [])].sort((x, y) => x - y), l: q.logs ?? [] }) : null;
const quranHasProgress = (q: QuranTrackerData) => (q.completedSurahs?.length ?? 0) > 0 || (q.logs?.length ?? 0) > 0;

const sameIstighfar = (a: Istighfar10kState, b: Istighfar10kState) =>
  a.count === b.count && a.countUpdatedAt === b.countUpdatedAt && JSON.stringify(a.dailyHistory) === JSON.stringify(b.dailyHistory);

let running: Promise<AccountSyncResult> | null = null;
let again = false;

/** Runs one sync; a call while one is running queues exactly one more, so no change waits for the next timer. */
export function syncAccount(userId: string): Promise<AccountSyncResult> {
  if (running) {
    again = true;
    return running;
  }
  running = run(userId).finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncAccount(userId);
    }
  });
  return running;
}

async function run(userId: string): Promise<AccountSyncResult> {
  const changed: string[] = [];
  if (!hasSupabaseConfig || !userId || typeof window === 'undefined') return { ok: false, changed, at: Date.now() };
  let ok = true;

  try {
    changed.push(...(await syncDeviceData(userId)));
  } catch {
    ok = false;
  }

  try {
    const since = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
    const [progress, userRow] = await Promise.all([
      supabase.from('daily_progress').select('date, checked').eq('user_id', userId).gte('date', since),
      supabase.from('user_data').select('streak').eq('user_id', userId).maybeSingle(),
    ]);
    if (progress.error) throw new Error(progress.error.message);
    if (userRow.error) throw new Error(userRow.error.message);

    // Adhkār ticks from other devices.
    const localAll = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
    const ticks = addRemoteTicks(localAll, (progress.data ?? []) as { date: string; checked: Record<string, boolean> | null }[]);
    if (ticks.changed) {
      withRemoteApply(() => save(STORAGE_KEY, ticks.merged));
      changed.push('adhkar');
      window.dispatchEvent(new Event('dhikrly:adhkar-updated'));
    }

    const streak = (userRow.data?.streak ?? null) as { istighfar_10k?: Istighfar10kState; quran_tracker?: QuranTrackerData } | null;

    // 10,000 Istighfār, both ways.
    const localIst = loadIstighfar10kState();
    const mergedIst = mergeIstighfar10kState(localIst, streak?.istighfar_10k ?? null);
    if (!sameIstighfar(localIst, mergedIst)) {
      withRemoteApply(() => saveIstighfar10kState(mergedIst));
      changed.push('istighfar');
    }
    const remoteIst = streak?.istighfar_10k ? sanitizeIstighfar10kState(streak.istighfar_10k) : null;
    const istHasProgress = mergedIst.countUpdatedAt !== null || mergedIst.count > 0;
    const pushIst = istHasProgress && (!remoteIst || !sameIstighfar(mergedIst, remoteIst));

    // Qur'an tracker, both ways.
    const localQ = getQuranTrackerData();
    const mergedQ = streak?.quran_tracker ? mergeQuranTrackerData(localQ, streak.quran_tracker) : localQ;
    if (quranContent(mergedQ) !== quranContent(localQ)) {
      withRemoteApply(() => saveQuranTrackerData(mergedQ));
      changed.push('quran');
    }
    const pushQ = quranHasProgress(mergedQ) && quranContent(mergedQ) !== quranContent(streak?.quran_tracker);

    if (pushIst || pushQ) {
      // One read and one write for both, keeping the streak and anything else stored beside them.
      const fresh = await supabase.from('user_data').select('streak').eq('user_id', userId).maybeSingle();
      if (fresh.error) throw new Error(fresh.error.message);
      const base = (fresh.data?.streak as Record<string, unknown> | null) ?? {};
      const next: Record<string, unknown> = { ...base };
      if (pushIst) next.istighfar_10k = mergedIst;
      if (pushQ) next.quran_tracker = mergedQ;
      const { error } = await supabase
        .from('user_data')
        .upsert({ user_id: userId, streak: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw new Error(error.message);
      announcePushed();
    }
  } catch (err) {
    ok = false;
    console.warn('Account sync skipped:', err instanceof Error ? err.message : err);
  }

  const at = Date.now();
  if (ok) {
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(at));
    } catch {
      // Not critical.
    }
  }
  window.dispatchEvent(new CustomEvent(ACCOUNT_SYNC_EVENT, { detail: { ok, changed, at } }));
  return { ok, changed, at };
}

/** Pages that show a group's data and read it once when they open. */
const PAGES_FOR: Record<string, string[]> = {
  adhkar: ['/today'],
  quran: ['/quran', '/today'],
};

export function pageNeedsReload(pathname: string, changed: string[]): boolean {
  return changed.some((g) => (PAGES_FOR[g] ?? []).some((r) => pathname === r || pathname.startsWith(`${r}/`)));
}
