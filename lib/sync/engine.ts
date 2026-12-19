/**
 * Change-log sync, the device part. Works like Todoist's sync:
 *
 * 1. A change on this device is saved locally at once (so it works offline) and
 *    turned into small ops (see ops.ts), kept in a queue on the device.
 * 2. A quarter of a second later the queue is sent to the server, which numbers
 *    every op. Each op has its own id, so sending it twice never counts twice.
 * 3. Every open device keeps a websocket to Supabase Realtime. When a new op is
 *    saved for this person, the server pushes it to the others straight away;
 *    they fetch everything after the last number they have seen and apply it.
 * 4. A new device starts from a snapshot of everything, then the ops after it.
 *
 * Pages keep reading and writing localStorage as they always have: writes to a
 * synced key are caught here and turned into ops, so no page needs to know.
 */

import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import {
  flushIstighfar10kState,
  resetIstighfar10kCache,
  loadIstighfar10kState,
  ISTIGHFAR_10K_STORAGE_KEY,
  ISTIGHFAR_10K_EVENT,
} from '@/lib/istighfar10k';
import {
  applyBatch,
  applyOp,
  coalesce,
  deepEqual,
  diffValue,
  mergeForJoin,
  parseStored,
  serialize,
  specFor,
  KEY_SPECS,
  type KeySpec,
  type OpDraft,
  type SyncOp,
} from './ops';
import { readLegacyState } from './legacy';

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';
export interface SyncSnapshot {
  status: SyncStatus;
  /** Epoch ms of the last time this device was fully up to date. */
  lastSyncAt: number | null;
  live: boolean;
}

/** Fired after ops from another device were applied; detail.keys lists the localStorage keys. */
export const SYNC_APPLIED_EVENT = 'dhikrly:sync-applied';
/** Fired when the open page tried to save over newer data; it should reload now. */
export const SYNC_STALE_EVENT = 'dhikrly:sync-stale-write';

const DEVICE_KEY = 'dhikrly_device_id_v1';
const LAST_SYNC_KEY = 'dhikrly_last_sync_v2';
const metaKey = (uid: string) => `dhikrly_sync_meta_v2_${uid}`;
const queueKey = (uid: string) => `dhikrly_sync_queue_v2_${uid}`;

const PUSH_DELAY_MS = 250;
const PAGE = 1000;
const SNAPSHOT_EVERY = 500;
const POLL_MS = 60_000;

interface Meta {
  /** Number of the last op applied on this device. */
  cursor: number;
  /** Op number the newest snapshot this device knows of goes up to. */
  snapshotAt: number;
}

/* ---------- state ---------- */

let userId: string | null = null;
let deviceId = '';
let meta: Meta | null = null;
let queue: SyncOp[] = [];
let channel: RealtimeChannel | null = null;
let applying = 0;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pullTimer: ReturnType<typeof setTimeout> | null = null;
let pushing: Promise<boolean> | null = null;
let pulling: Promise<boolean> | null = null;
let pullAgain = false;
let joining: Promise<void> | null = null;
let pushFailed = false;
let pullFailed = false;
/**
 * Keys that changed from another device while the open page shows them, on a
 * page that reads them only when it opens. Until the page reloads, its writes to
 * these keys would put old numbers back, so they are undone instead.
 */
const staleKeys = new Set<string>();
let snapshot: SyncSnapshot = { status: 'synced', lastSyncAt: null, live: false };
const listeners = new Set<() => void>();

let originalSet: Storage['setItem'] | null = null;
let originalRemove: Storage['removeItem'] | null = null;
let originalGet: Storage['getItem'] | null = null;

/* ---------- status ---------- */

export function getSyncSnapshot(): SyncSnapshot {
  return snapshot;
}
export const SERVER_SNAPSHOT: SyncSnapshot = { status: 'synced', lastSyncAt: null, live: false };

export function subscribeSync(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setStatus(patch: Partial<SyncSnapshot>) {
  const next = { ...snapshot, ...patch };
  if (next.status === snapshot.status && next.lastSyncAt === snapshot.lastSyncAt && next.live === snapshot.live) return;
  snapshot = next;
  listeners.forEach((fn) => fn());
}

function refreshStatus() {
  if (!userId) return setStatus({ status: 'synced' });
  if (typeof navigator !== 'undefined' && !navigator.onLine) return setStatus({ status: 'offline' });
  if (pushFailed || pullFailed) return setStatus({ status: 'error' });
  if (queue.length > 0 || pushing || pulling || joining) return setStatus({ status: 'syncing' });
  const at = Date.now();
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(at));
  } catch {
    // Not critical.
  }
  setStatus({ status: 'synced', lastSyncAt: at });
}

/* ---------- local storage ---------- */

function getRaw(key: string): string | null {
  return (originalGet ?? Storage.prototype.getItem).call(localStorage, key);
}

function readValue(key: string): unknown {
  const spec = specFor(key);
  return spec ? parseStored(getRaw(key), spec) : undefined;
}

/** Write a value that came from the account; it is not turned back into ops. */
function writeRemote(key: string, value: unknown) {
  const spec = specFor(key);
  if (!spec) return;
  applying += 1;
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, serialize(value, spec));
  } catch {
    // Storage full: the account still has it.
  } finally {
    applying -= 1;
  }
}

function stripLocal(value: unknown, spec: KeySpec): unknown {
  if (!spec.local || typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  const out = { ...(value as Record<string, unknown>) };
  for (const p of spec.local) if (!p.includes('.')) delete out[p];
  return out;
}

/** Every synced key on this device, without device-only fields. */
function localState(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const spec = key ? specFor(key) : null;
    if (!key || !spec) continue;
    const v = parseStored(getRaw(key), spec);
    if (v !== undefined) out[key] = stripLocal(v, spec);
  }
  return out;
}

function onLocalWrite(key: string, before: string | null, after: string | null) {
  // Before the first join, the join itself reads everything on the device.
  if (!userId || !meta || applying > 0) return;
  const spec = specFor(key);
  if (!spec) return;
  if (staleKeys.has(key)) {
    applying += 1;
    try {
      if (before === null) localStorage.removeItem(key);
      else localStorage.setItem(key, before);
    } finally {
      applying -= 1;
    }
    window.dispatchEvent(new CustomEvent(SYNC_STALE_EVENT, { detail: { key } }));
    return;
  }
  const drafts = diffValue(key, parseStored(before, spec), parseStored(after, spec), spec);
  if (drafts.length > 0) enqueue(drafts);
}

function watchStorage() {
  if (originalSet) return;
  const proto = Storage.prototype;
  originalSet = proto.setItem;
  originalRemove = proto.removeItem;
  originalGet = proto.getItem;
  const set = originalSet;
  const remove = originalRemove;
  const get = originalGet;
  proto.setItem = function setItem(key: string, value: string) {
    const watched = this === window.localStorage && specFor(key) !== null;
    const before = watched ? get.call(this, key) : null;
    set.call(this, key, value);
    if (watched) onLocalWrite(key, before, String(value));
  };
  proto.removeItem = function removeItem(key: string) {
    const watched = this === window.localStorage && specFor(key) !== null;
    const before = watched ? get.call(this, key) : null;
    remove.call(this, key);
    if (watched && before !== null) onLocalWrite(key, before, null);
  };
}

function unwatchStorage() {
  if (!originalSet || !originalRemove) return;
  Storage.prototype.setItem = originalSet;
  Storage.prototype.removeItem = originalRemove;
  originalSet = originalRemove = originalGet = null;
}

/* ---------- queue ---------- */

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function saveQueue() {
  if (!userId) return;
  try {
    if (queue.length > 0) (originalSet ?? Storage.prototype.setItem).call(localStorage, queueKey(userId), JSON.stringify(queue));
    else (originalRemove ?? Storage.prototype.removeItem).call(localStorage, queueKey(userId));
  } catch {
    // Storage full: ops stay in memory until sent.
  }
}

function saveMeta() {
  if (!userId || !meta) return;
  try {
    localStorage.setItem(metaKey(userId), JSON.stringify(meta));
  } catch {
    // Not critical: the next start catches up from the snapshot.
  }
}

function enqueue(drafts: OpDraft[]) {
  const at = new Date().toISOString();
  for (const d of drafts) queue.push({ ...d, op_id: newId(), client_ts: at, device_id: deviceId });
  queue = coalesce(queue);
  saveQueue();
  refreshStatus();
  schedulePush();
}

/* ---------- server ---------- */

function schedulePush(delay = PUSH_DELAY_MS) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void push();
  }, delay);
}

function schedulePull(delay = 0) {
  if (pullTimer) clearTimeout(pullTimer);
  pullTimer = setTimeout(() => {
    pullTimer = null;
    void pull();
  }, delay);
}

async function push(): Promise<boolean> {
  if (!userId || joining) return false;
  if (pushing) return pushing;
  if (queue.length === 0) return true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    refreshStatus();
    return false;
  }
  const uid = userId;
  pushing = (async () => {
    try {
      while (queue.length > 0 && userId === uid) {
        const batch = queue.slice(0, 500);
        const rows = batch.map((op) => ({
          user_id: uid,
          op_id: op.op_id,
          device_id: op.device_id ?? deviceId,
          key: op.key,
          type: op.type,
          path: op.path,
          value: op.value === undefined ? null : op.value,
          client_ts: op.client_ts,
        }));
        const { error } = await supabase.from('sync_ops').upsert(rows, { onConflict: 'user_id,op_id', ignoreDuplicates: true });
        if (error) throw new Error(error.message);
        const sent = new Set(batch.map((o) => o.op_id));
        queue = queue.filter((o) => !sent.has(o.op_id));
        saveQueue();
      }
      pushFailed = false;
      return true;
    } catch (err) {
      console.warn('Sync: could not send changes yet:', err);
      pushFailed = true;
      schedulePush(5_000);
      return false;
    } finally {
      pushing = null;
      refreshStatus();
    }
  })();
  return pushing;
}

async function fetchOps(uid: string, after: number): Promise<SyncOp[]> {
  const out: SyncOp[] = [];
  let from = after;
  for (;;) {
    const { data, error } = await supabase
      .from('sync_ops')
      .select('id, op_id, device_id, key, type, path, value, client_ts')
      .eq('user_id', uid)
      .gt('id', from)
      .order('id', { ascending: true })
      .limit(PAGE);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as SyncOp[];
    for (const r of rows) out.push({ ...r, value: r.value === null ? undefined : r.value });
    if (rows.length < PAGE) return out;
    from = rows[rows.length - 1].id ?? from;
  }
}

async function pull(): Promise<boolean> {
  if (!userId || !meta || joining) return false;
  if (pulling) {
    pullAgain = true;
    return pulling;
  }
  const uid = userId;
  pulling = (async () => {
    try {
      const batch = (await fetchOps(uid, meta!.cursor)).filter((op) => specFor(op.key));
      if (userId !== uid || !meta) return false;
      if (batch.length > 0) {
        const keys = [...new Set(batch.map((o) => o.key))];
        // Taps still held in memory are saved (and become ops) before anything is applied.
        if (keys.includes(ISTIGHFAR_10K_STORAGE_KEY)) flushIstighfar10kState();
        const values: Record<string, unknown> = {};
        for (const k of keys) values[k] = readValue(k);
        const changed = applyBatch(values, batch, deviceId, queue);
        for (const [k, v] of Object.entries(changed)) writeRemote(k, v);
        meta.cursor = Math.max(meta.cursor, ...batch.map((o) => o.id ?? 0));
        saveMeta();
        announce(Object.keys(changed));
      }
      pullFailed = false;
      void maybeSnapshot();
      return true;
    } catch (err) {
      console.warn('Sync: could not fetch changes yet:', err);
      pullFailed = true;
      return false;
    } finally {
      pulling = null;
      refreshStatus();
      if (pullAgain) {
        pullAgain = false;
        schedulePull(0);
      }
    }
  })();
  return pulling;
}

/** Tell the open page which keys changed, using the events it already listens to. */
function announce(keys: string[]) {
  if (keys.length === 0) return;
  const path = window.location.pathname;
  for (const k of keys) {
    if ((specFor(k)?.routes ?? []).some((r) => path === r || path.startsWith(`${r}/`))) staleKeys.add(k);
  }
  const events = new Set<string>();
  for (const k of keys) {
    const spec = specFor(k);
    if (spec?.event) events.add(spec.event);
  }
  if (keys.includes(ISTIGHFAR_10K_STORAGE_KEY)) {
    resetIstighfar10kCache();
    events.delete(ISTIGHFAR_10K_EVENT);
    window.dispatchEvent(new CustomEvent(ISTIGHFAR_10K_EVENT, { detail: loadIstighfar10kState() }));
  }
  events.forEach((e) => window.dispatchEvent(new Event(e)));
  window.dispatchEvent(new CustomEvent(SYNC_APPLIED_EVENT, { detail: { keys } }));
}

/** Keep a compact copy now and then, so a new device does not replay the whole log. */
async function maybeSnapshot() {
  if (!userId || !meta || queue.length > 0) return;
  if (meta.cursor - meta.snapshotAt < SNAPSHOT_EVERY) return;
  const at = meta.cursor;
  const { error } = await supabase
    .from('sync_snapshots')
    .upsert({ user_id: userId, last_op_id: at, state: localState(), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (!error && meta) {
    meta.snapshotAt = at;
    saveMeta();
  }
}

interface JoinSnapshot {
  last_op_id: number;
  state: Record<string, unknown>;
}

/**
 * First start of this device for this account: take the account's copy, keep
 * anything this device has that the account does not, and send that as ops.
 */
async function join(uid: string): Promise<void> {
  const snap = await supabase.from('sync_snapshots').select('last_op_id, state').eq('user_id', uid).maybeSingle();
  if (snap.error) throw new Error(snap.error.message);
  let base = snap.data as JoinSnapshot | null;
  let ops = await fetchOps(uid, base?.last_op_id ?? 0);

  if (!base && ops.length === 0) {
    // The first device on the new sync. Bring in what the old sync kept on the
    // server, keeping this device's own values where both have one, and make
    // the result the starting point.
    const legacy = await readLegacyState(uid).catch((err) => {
      console.warn('Sync: could not read the old sync data:', err);
      return {} as Record<string, unknown>;
    });
    const here = localState();
    const imported: string[] = [];
    for (const [key, value] of Object.entries(legacy)) {
      const spec = specFor(key);
      if (!spec) continue;
      const merged = mergeForJoin(value, here[key], spec);
      if (!deepEqual(merged, here[key])) {
        writeRemote(key, merged);
        imported.push(key);
      }
    }
    announce(imported);
    const ins = await supabase
      .from('sync_snapshots')
      .upsert({ user_id: uid, last_op_id: 0, state: localState() }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (ins.error) throw new Error(ins.error.message);
    const again = await supabase.from('sync_snapshots').select('last_op_id, state').eq('user_id', uid).maybeSingle();
    if (again.error) throw new Error(again.error.message);
    base = again.data as JoinSnapshot | null;
    ops = await fetchOps(uid, base?.last_op_id ?? 0);
  }

  const server: Record<string, unknown> = { ...(base?.state ?? {}) };
  for (const op of ops) if (specFor(op.key)) server[op.key] = applyOp(server[op.key], op);

  flushIstighfar10kState();
  const local = localState();
  const changedKeys: string[] = [];
  const drafts: OpDraft[] = [];
  for (const key of new Set([...Object.keys(server), ...Object.keys(local)])) {
    const spec = specFor(key);
    if (!spec) continue;
    const merged = mergeForJoin(local[key], server[key], spec);
    if (!deepEqual(merged, local[key])) {
      // Device-only fields stay as they are.
      const current = readValue(key);
      const keep =
        spec.local && current && typeof current === 'object' && !Array.isArray(current) && merged && typeof merged === 'object'
          ? { ...(merged as Record<string, unknown>), ...Object.fromEntries(spec.local.filter((p) => p in (current as object)).map((p) => [p, (current as Record<string, unknown>)[p]])) }
          : merged;
      writeRemote(key, keep);
      changedKeys.push(key);
    }
    drafts.push(...diffValue(key, server[key], merged, spec));
  }

  meta = { cursor: Math.max(base?.last_op_id ?? 0, ...ops.map((o) => o.id ?? 0)), snapshotAt: base?.last_op_id ?? 0 };
  saveMeta();
  if (drafts.length > 0) enqueue(drafts);
  announce(changedKeys);
}

/* ---------- lifecycle ---------- */

function onWake() {
  if (document.visibilityState === 'hidden') return;
  schedulePull(0);
  schedulePush(0);
}

let pollTimer: ReturnType<typeof setInterval> | null = null;

/** Start syncing for a signed-in person. Safe to call again for the same person. */
export function startSync(uid: string): void {
  if (typeof window === 'undefined' || !hasSupabaseConfig || !uid) return;
  if (userId === uid) return;
  stopSync();
  userId = uid;
  pushFailed = pullFailed = false;
  try {
    deviceId = localStorage.getItem(DEVICE_KEY) || '';
    if (!deviceId) {
      deviceId = newId();
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
    const m = localStorage.getItem(metaKey(uid));
    meta = m ? (JSON.parse(m) as Meta) : null;
    const q = localStorage.getItem(queueKey(uid));
    queue = q ? (JSON.parse(q) as SyncOp[]) : [];
    const last = Number(localStorage.getItem(LAST_SYNC_KEY));
    setStatus({ lastSyncAt: last > 0 ? last : null });
  } catch {
    deviceId = deviceId || newId();
    meta = null;
    queue = [];
  }
  watchStorage();

  const begin = async () => {
    if (!meta) {
      joining = join(uid).catch((err) => {
        console.warn('Sync: could not join yet:', err);
        pullFailed = true;
      });
      refreshStatus();
      await joining;
      joining = null;
      if (!meta) {
        // Try again shortly; changes made meanwhile are picked up by the join.
        setTimeout(() => {
          if (userId === uid && !meta) {
            userId = null;
            startSync(uid);
          }
        }, 10_000);
        refreshStatus();
        return;
      }
    }
    schedulePull(0);
    schedulePush(0);
  };
  void begin();

  channel = supabase
    .channel(`sync-ops-${uid}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sync_ops', filter: `user_id=eq.${uid}` }, (payload) => {
      const row = payload.new as { device_id?: string };
      if (row?.device_id === deviceId && queue.length === 0) {
        // Our own op: still advance the cursor, but there is no hurry.
        schedulePull(1_000);
        return;
      }
      schedulePull(0);
    })
    .subscribe((state) => {
      setStatus({ live: state === 'SUBSCRIBED' });
      // After a reconnect, catch up on anything missed while the socket was down.
      if (state === 'SUBSCRIBED') schedulePull(0);
    });

  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('focus', onWake);
  window.addEventListener('online', onWake);
  window.addEventListener('offline', refreshStatus);
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      schedulePull(0);
      schedulePush(0);
    }
  }, POLL_MS);
}

export function stopSync(): void {
  if (typeof window === 'undefined') return;
  if (channel) void supabase.removeChannel(channel);
  channel = null;
  if (pushTimer) clearTimeout(pushTimer);
  if (pullTimer) clearTimeout(pullTimer);
  if (pollTimer) clearInterval(pollTimer);
  pushTimer = pullTimer = pollTimer = null;
  document.removeEventListener('visibilitychange', onWake);
  window.removeEventListener('focus', onWake);
  window.removeEventListener('online', onWake);
  window.removeEventListener('offline', refreshStatus);
  unwatchStorage();
  userId = null;
  meta = null;
  queue = [];
  setStatus({ status: 'synced', live: false });
}

/** Send anything waiting and fetch anything new. Resolves true when fully up to date. */
export async function syncNow(): Promise<boolean> {
  if (!userId) return false;
  if (joining) await joining;
  const sent = await push();
  const fetched = await pull();
  refreshStatus();
  return sent && fetched;
}

/**
 * Erase keys on this device only. Nothing is sent to the account, and the device
 * forgets where it was in the log, so its next start takes the account's copy.
 */
export function eraseThisDevice(keys: string[]): void {
  applying += 1;
  try {
    for (const k of keys) localStorage.removeItem(k);
    if (userId) {
      localStorage.removeItem(metaKey(userId));
      localStorage.removeItem(queueKey(userId));
    }
  } finally {
    applying -= 1;
  }
  queue = [];
  meta = null;
}

/** The page changed, and the new page reads fresh data when it opens. */
export function clearStaleKeys(): void {
  staleKeys.clear();
}

/** Keys whose pages read them only when they open, for the reload-when-idle fallback. */
export function routesFor(keys: string[]): string[] {
  const out = new Set<string>();
  for (const k of keys) for (const r of specFor(k)?.routes ?? []) out.add(r);
  return [...out];
}

export { KEY_SPECS };
