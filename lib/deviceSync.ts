/**
 * Device sync for the features that used to live only on one phone: tasbīḥ,
 * qaḍāʾ, the 99 Names, Sunnah and Ramaḍān trackers, saved items and reminder
 * settings.
 *
 * Each feature is a group of localStorage keys synced as one unit. The newest
 * change to a group wins. Until the Railway backend exists, groups are stored in
 * `user_data.notif_settings.device_sync` (the only writer of that column,
 * lib/masjidSync.ts, keeps keys it does not know about).
 */

import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import { announcePushed, withRemoteApply } from '@/lib/realtimeSync';

export interface SyncGroup {
  keys: string[];
  /** Keys that start with one of these, such as one key per day. */
  prefixes?: string[];
  /** Pages that read this group when they open. */
  routes: string[];
}

export const SYNC_GROUPS: Record<string, SyncGroup> = {
  tasbih: { keys: ['tasbih_counter_v1', 'dhikrly_tasbeeh_lifetime_v1', 'dhikrly_tasbeeh_material_v1'], routes: ['/tasbeeh'] },
  qada: { keys: ['dhikrly_qada_tracker_v1'], routes: ['/qada'] },
  names: { keys: ['dhikrly_names_memorized_v1', 'dhikrly_names_favorites_v1'], routes: ['/names'] },
  sunnah: { keys: [], prefixes: ['dhikrly_sunnah_completed_'], routes: ['/sunnah'] },
  ramadan: { keys: ['dhikrly_ramadan_tracker_v1', 'dhikrly_ramadan_khatmah_v1'], routes: ['/ramadan'] },
  saved: {
    keys: ['dhikrly_bookmarked_books_v1', 'dhikrly_adhkar_completed_v1', 'dhikrly_favorite_masjids_v1'],
    routes: ['/books', '/adhkar/library', '/masjids'],
  },
  reminders: { keys: ['duas_notifications_v1', 'dhikrly_sunnah_notifs_v1'], routes: ['/settings', '/adhkar', '/sunnah'] },
};

/** Per-day keys kept in sync: the newest this many. */
const MAX_PREFIX_KEYS = 400;
const META_KEY = 'dhikrly_device_sync_meta_v1';
export const DEVICE_SYNC_EVENT = 'dhikrly:device-sync-pulled';

export type GroupData = Record<string, string>;
export interface RemoteGroup {
  data: GroupData;
  updatedAt: string;
}
export interface RemoteDeviceSync {
  v: 1;
  groups: Record<string, RemoteGroup>;
}
export interface MetaEntry {
  hash: string;
  /** Epoch ms of the last change this device knows about; 0 = never synced. */
  updatedAt: number;
}
export interface Meta {
  userId: string | null;
  groups: Record<string, MetaEntry>;
}

export function hashData(data: GroupData): string {
  const text = JSON.stringify(Object.keys(data).sort().map((k) => [k, data[k]]));
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const isEmpty = (d: GroupData) => Object.keys(d).length === 0;

export interface ReconcileResult {
  /** Groups whose remote copy should be written to this device. */
  apply: Record<string, GroupData>;
  /** Groups whose local copy should be written to the account. */
  push: Record<string, RemoteGroup>;
  meta: Meta;
}

/**
 * Decide, group by group, which side wins. Pure, so it can be tested.
 * A group changed on this device since the last sync gets the time of that change.
 * A device that has never synced a group defers to the account's copy.
 */
export function reconcile(
  local: Record<string, GroupData>,
  previous: Meta,
  remote: RemoteDeviceSync | null,
  userId: string,
  now: number,
): ReconcileResult {
  const meta: Meta = { userId, groups: previous.userId === userId ? { ...previous.groups } : {} };
  const apply: Record<string, GroupData> = {};
  const push: Record<string, RemoteGroup> = {};

  for (const name of Object.keys(local)) {
    const data = local[name];
    const hash = hashData(data);
    const known = meta.groups[name];
    let updatedAt = known?.updatedAt ?? 0;
    if (known && known.hash !== hash) updatedAt = now;
    const r = remote?.groups?.[name];
    const remoteAt = r ? Date.parse(r.updatedAt) || 0 : 0;

    if (r && remoteAt > updatedAt) {
      const rHash = hashData(r.data);
      if (rHash !== hash) apply[name] = r.data;
      meta.groups[name] = { hash: rHash, updatedAt: remoteAt };
    } else if (!isEmpty(data) && (!r || updatedAt > remoteAt)) {
      const at = updatedAt || now;
      push[name] = { data, updatedAt: new Date(at).toISOString() };
      meta.groups[name] = { hash, updatedAt: at };
    } else {
      meta.groups[name] = { hash, updatedAt };
    }
  }
  return { apply, push, meta };
}

/* ───────── Browser side ───────── */

function readGroup(group: SyncGroup): GroupData {
  const out: GroupData = {};
  for (const k of group.keys) {
    const v = localStorage.getItem(k);
    if (v !== null) out[k] = v;
  }
  if (group.prefixes?.length) {
    const found: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && group.prefixes.some((p) => k.startsWith(p))) found.push(k);
    }
    for (const k of found.sort().slice(-MAX_PREFIX_KEYS)) out[k] = localStorage.getItem(k) ?? '';
  }
  return out;
}

function writeGroup(group: SyncGroup, data: GroupData): void {
  // Fixed keys follow the account exactly; per-day keys are only added, never removed.
  for (const k of group.keys) {
    if (k in data) localStorage.setItem(k, data[k]);
    else localStorage.removeItem(k);
  }
  for (const [k, v] of Object.entries(data)) {
    if (group.prefixes?.some((p) => k.startsWith(p))) localStorage.setItem(k, v);
  }
}

function loadMeta(): Meta {
  try {
    const raw = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Meta | null;
    if (raw && typeof raw === 'object' && raw.groups) return raw;
  } catch {
    // Start fresh.
  }
  return { userId: null, groups: {} };
}

async function fetchRemote(userId: string): Promise<{ settings: Record<string, unknown>; sync: RemoteDeviceSync | null }> {
  const { data, error } = await supabase.from('user_data').select('notif_settings').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  const settings = ((data?.notif_settings as Record<string, unknown>) || {}) as Record<string, unknown>;
  const raw = settings.device_sync as RemoteDeviceSync | undefined;
  return { settings, sync: raw && typeof raw === 'object' && raw.groups ? raw : null };
}

let running = false;

/**
 * One round: read every group, reconcile with the account, write back what is
 * newer on each side. Returns the groups that changed on this device.
 */
export async function syncDeviceData(userId: string): Promise<string[]> {
  if (!hasSupabaseConfig || !userId || typeof window === 'undefined' || running) return [];
  running = true;
  try {
    const local: Record<string, GroupData> = {};
    for (const [name, group] of Object.entries(SYNC_GROUPS)) local[name] = readGroup(group);

    const { sync } = await fetchRemote(userId);
    const result = reconcile(local, loadMeta(), sync, userId, Date.now());

    withRemoteApply(() => {
      for (const [name, data] of Object.entries(result.apply)) writeGroup(SYNC_GROUPS[name], data);
    });

    if (Object.keys(result.push).length > 0) {
      // Read again just before writing, so a change from another device in the meantime is kept.
      const fresh = await fetchRemote(userId);
      const groups = { ...(fresh.sync?.groups ?? {}) };
      for (const [name, g] of Object.entries(result.push)) {
        const other = groups[name];
        if (!other || Date.parse(other.updatedAt) <= Date.parse(g.updatedAt)) groups[name] = g;
      }
      const { error } = await supabase.from('user_data').upsert(
        {
          user_id: userId,
          notif_settings: { ...fresh.settings, device_sync: { v: 1, groups } },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );
      if (error) throw new Error(error.message);
      announcePushed();
    }

    localStorage.setItem(META_KEY, JSON.stringify(result.meta));
    const changed = Object.keys(result.apply);
    if (changed.length > 0) {
      window.dispatchEvent(new CustomEvent(DEVICE_SYNC_EVENT, { detail: { groups: changed } }));
    }
    return changed;
  } catch (err) {
    console.warn('Device sync skipped:', err instanceof Error ? err.message : err);
    return [];
  } finally {
    running = false;
  }
}

/** True if any of these groups is read by the page at this path. */
export function pageUsesGroups(pathname: string, groups: string[]): boolean {
  return groups.some((g) =>
    SYNC_GROUPS[g]?.routes.some((r) => pathname === r || pathname.startsWith(`${r}/`)),
  );
}
