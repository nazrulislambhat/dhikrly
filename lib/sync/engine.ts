/**
 * Change-log sync, the device part. Works like Todoist's sync:
 *
 * 1. A change on this device is saved locally at once (so it works offline) and
 *    turned into small ops (see ops.ts), kept in a queue on the device.
 * 2. A quarter of a second later the queue is sent to the server, which numbers
 *    every op. Each op has its own id, so sending it twice never counts twice.
 * 3. Every open device keeps a websocket to Supabase Realtime. After saving ops,
 *    a device sends one "changed" nudge on the person's channel (as Todoist
 *    sends "sync needed"); the others fetch everything after the last number
 *    they have seen and apply it. One nudge per send, not one message per row.
 * 4. A new device starts from a snapshot of everything, then the ops after it.
 * 5. Only one tab per device runs the sync (a Web Lock picks it). Other tabs add
 *    their changes to the shared queue and refresh from storage events, so two
 *    tabs never count the same change twice. The lock also means a device can
 *    only ever join once, even if sign-in flickers.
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
  SPECS_VERSION,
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
const LIVE_KEY = 'dhikrly_sync_live_v2';

const PUSH_DELAY_MS = 250;
const PAGE = 1000;
const SNAPSHOT_EVERY = 500;
/** How often to check anyway: rarely while the live connection is up, often while it is down. */
const POLL_LIVE_MS = 5_000;
const POLL_OFFLINE_MS = 3_000;

interface Meta {
  /** Number of the last op applied on this device. */
  cursor: number;
  /** Op number the newest snapshot this device knows of goes up to. */
  snapshotAt: number;
  /** The list of synced keys this device joined under (SPECS_VERSION). */
  specs?: string;
}

/* ---------- state ---------- */

let userId: string | null = null;
let deviceId = '';
/** Bumped on every start and stop, so work from an old session can tell it is stale. */
let session = 0;
let isLeader = false;
let releaseLeader: (() => void) | null = null;
let meta: Meta | null = null;
let channel: RealtimeChannel | null = null;
let applying = 0;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pullTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let pushing: Promise<boolean> | null = null;
let pulling: Promise<boolean> | null = null;
let pullAgain = false;
let joining: Promise<boolean> | null = null;
let pushFailed = false;
let pullFailed = false;
/**
 * Keys that changed from another device or tab while the open page shows them,
 * on a page that reads them only when it opens. Until the page reloads, its
 * writes to these keys would put old numbers back, so they are undone instead.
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

function readNumber(key: string): number | null {
  try {
    const v = Number(localStorage.getItem(key));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

function refreshStatus() {
  if (!userId) return setStatus({ status: 'synced' });
  if (typeof navigator !== 'undefined' && !navigator.onLine) return setStatus({ status: 'offline' });
  const waiting = readQueue().length > 0;
  if (!isLeader) {
    // Another tab runs the sync; this one reports what it can see.
    return setStatus({ status: waiting ? 'syncing' : 'synced', lastSyncAt: readNumber(LAST_SYNC_KEY), live: localStorage.getItem(LIVE_KEY) === '1' });
  }
  if (pushFailed || pullFailed) return setStatus({ status: 'error' });
  if (waiting || pushing || pulling || joining) return setStatus({ status: 'syncing' });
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

/** This device has joined the account's log (in any tab). */
function hasJoined(): boolean {
  return !!userId && getRaw(metaKey(userId)) !== null;
}

function onLocalWrite(key: string, before: string | null, after: string | null) {
  // Before the first join, the join itself reads everything on the device.
  if (!userId || applying > 0 || !hasJoined()) return;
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

/* ---------- the shared queue ---------- */

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** A UUID-shaped id that is always the same for the same text. */
export function stableId(text: string): string {
  let hex = '';
  for (let seed = 0; seed < 4; seed++) {
    let h = (0x811c9dc5 ^ (seed * 0x9e3779b9)) >>> 0;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    hex += h.toString(16).padStart(8, '0');
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function readQueue(): SyncOp[] {
  if (!userId) return [];
  try {
    const raw = getRaw(queueKey(userId));
    return raw ? (JSON.parse(raw) as SyncOp[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(q: SyncOp[]) {
  if (!userId) return;
  try {
    if (q.length > 0) (originalSet ?? Storage.prototype.setItem).call(localStorage, queueKey(userId), JSON.stringify(q));
    else (originalRemove ?? Storage.prototype.removeItem).call(localStorage, queueKey(userId));
  } catch {
    // Storage full: the change is on the device, and the next join finds it.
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

function enqueue(drafts: OpDraft[], idFor?: (d: OpDraft, i: number) => string) {
  const at = new Date().toISOString();
  const q = readQueue();
  drafts.forEach((d, i) => q.push({ ...d, op_id: idFor ? idFor(d, i) : newId(), client_ts: at, device_id: deviceId }));
  writeQueue(coalesce(q));
  refreshStatus();
  if (isLeader) schedulePush();
}

/* ---------- server ---------- */

function schedulePush(delay = PUSH_DELAY_MS) {
  if (!isLeader) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void push();
  }, delay);
}

function schedulePull(delay = 0) {
  if (!isLeader) return;
  if (pullTimer) clearTimeout(pullTimer);
  pullTimer = setTimeout(() => {
    pullTimer = null;
    void pull();
  }, delay);
}

function nudgeOthers() {
  if (!channel) return;
  void channel.send({ type: 'broadcast', event: 'changed', payload: { at: Date.now() } }).catch(() => {
    // Others still catch up on their next check.
  });
}

async function push(): Promise<boolean> {
  if (!userId || !isLeader || joining || !meta) return false;
  if (pushing) return pushing;
  if (readQueue().length === 0) return true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    refreshStatus();
    return false;
  }
  const uid = userId;
  const mySession = session;
  pushing = (async () => {
    let sent = 0;
    try {
      for (;;) {
        if (session !== mySession) return false;
        const batch = readQueue().slice(0, 500);
        if (batch.length === 0) break;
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
        const done = new Set(batch.map((o) => o.op_id));
        writeQueue(readQueue().filter((o) => !done.has(o.op_id)));
        sent += batch.length;
      }
      pushFailed = false;
      if (sent > 0) {
        nudgeOthers();
        // Move the cursor past our own ops, in order.
        schedulePull(300);
      }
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
    // A null value is real for 'set' ("not prayed"); other ops carry none.
    for (const r of rows) out.push({ ...r, value: r.value === null && r.type !== 'set' ? undefined : r.value });
    if (rows.length < PAGE) return out;
    from = rows[rows.length - 1].id ?? from;
  }
}

async function pull(): Promise<boolean> {
  if (!userId || !isLeader || !meta || joining) return false;
  if (pulling) {
    pullAgain = true;
    return pulling;
  }
  const uid = userId;
  const mySession = session;
  pulling = (async () => {
    try {
      const batch = (await fetchOps(uid, meta!.cursor)).filter((op) => specFor(op.key));
      if (session !== mySession || !meta) return false;
      if (batch.length > 0) {
        const keys = [...new Set(batch.map((o) => o.key))];
        // Taps still held in memory are saved (and become ops) before anything is applied.
        if (keys.includes(ISTIGHFAR_10K_STORAGE_KEY)) flushIstighfar10kState();
        const values: Record<string, unknown> = {};
        for (const k of keys) values[k] = readValue(k);
        const changed = applyBatch(values, batch, deviceId, readQueue());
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
  if (!userId || !meta || !isLeader || readQueue().length > 0) return;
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
 * Runs only in the tab holding the device's sync lock, so only once per device.
 */
async function join(uid: string, mySession: number): Promise<boolean> {
  // Taps still held in memory are saved first, so they are part of the picture.
  flushIstighfar10kState();
  const snap = await supabase.from('sync_snapshots').select('last_op_id, state').eq('user_id', uid).maybeSingle();
  if (snap.error) throw new Error(snap.error.message);
  let base = snap.data as JoinSnapshot | null;
  let ops = await fetchOps(uid, base?.last_op_id ?? 0);
  if (session !== mySession) return false;

  if (!base && ops.length === 0) {
    // The first device on the new sync. Bring in what the old sync kept on the
    // server, keeping this device's own values where both have one, and make
    // the result the starting point.
    const legacy = await readLegacyState(uid).catch((err) => {
      console.warn('Sync: could not read the old sync data:', err);
      return {} as Record<string, unknown>;
    });
    if (session !== mySession) return false;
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
    flushIstighfar10kState();
    const ins = await supabase
      .from('sync_snapshots')
      .upsert({ user_id: uid, last_op_id: 0, state: localState() }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (ins.error) throw new Error(ins.error.message);
    const again = await supabase.from('sync_snapshots').select('last_op_id, state').eq('user_id', uid).maybeSingle();
    if (again.error) throw new Error(again.error.message);
    base = again.data as JoinSnapshot | null;
    ops = await fetchOps(uid, base?.last_op_id ?? 0);
    if (session !== mySession) return false;
  }

  const server: Record<string, unknown> = { ...(base?.state ?? {}) };
  for (const op of ops) if (specFor(op.key)) server[op.key] = applyOp(server[op.key], op);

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
          ? {
              ...(merged as Record<string, unknown>),
              ...Object.fromEntries(spec.local.filter((p) => p in (current as object)).map((p) => [p, (current as Record<string, unknown>)[p]])),
            }
          : merged;
      writeRemote(key, keep);
      changedKeys.push(key);
    }
    drafts.push(...diffValue(key, server[key], merged, spec));
  }

  const cursor = Math.max(base?.last_op_id ?? 0, ...ops.map((o) => o.id ?? 0));
  meta = { cursor, snapshotAt: base?.last_op_id ?? 0, specs: SPECS_VERSION };
  saveMeta();
  // The same catch-up always gets the same ids, so sending it twice adds nothing.
  if (drafts.length > 0) {
    enqueue(drafts, (d, i) => stableId(`${deviceId}|join|${cursor}|${i}|${d.key}|${d.type}|${d.path.join('/')}|${JSON.stringify(d.value)}`));
  }
  announce(changedKeys);
  return true;
}

/* ---------- lifecycle ---------- */

function onWake() {
  if (document.visibilityState === 'hidden') return;
  schedulePull(0);
  schedulePush(0);
}

function onStorage(e: StorageEvent) {
  if (!userId || e.storageArea !== localStorage || !e.key) return;
  if (e.key === queueKey(userId)) {
    // Another tab queued a change: the tab running the sync sends it.
    if (isLeader) schedulePush();
    refreshStatus();
    return;
  }
  if (e.key === LAST_SYNC_KEY || e.key === LIVE_KEY) {
    refreshStatus();
    return;
  }
  // Another tab changed a synced key (from the account, or from the person):
  // this tab's page needs to know too.
  if (specFor(e.key)) announce([e.key]);
}

async function lead(uid: string, mySession: number) {
  isLeader = true;
  try {
    const m = localStorage.getItem(metaKey(uid));
    meta = m ? (JSON.parse(m) as Meta) : null;
    // Keys were added to the sync since this device joined: join again, which
    // merges what it has under them with the account and changes nothing else.
    if (meta && meta.specs !== SPECS_VERSION) meta = null;
  } catch {
    meta = null;
  }

  channel = supabase
    .channel(`dhikrly-sync-ops-${uid}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'changed' }, () => schedulePull(0))
    .subscribe((state) => {
      const live = state === 'SUBSCRIBED';
      setStatus({ live });
      try {
        localStorage.setItem(LIVE_KEY, live ? '1' : '0');
      } catch {
        // Not critical.
      }
      // After a reconnect, catch up on anything missed while the socket was down.
      if (live) schedulePull(0);
    });

  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('focus', onWake);
  window.addEventListener('online', onWake);
  window.addEventListener('pageshow', onWake);
  // Mobile browsers drop websockets often; a nudge sent during a reconnect is lost.
  // Checking every few seconds while the socket is down keeps changes within seconds.
  let lastPoll = 0;
  pollTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const every = snapshot.live ? POLL_LIVE_MS : POLL_OFFLINE_MS;
    if (Date.now() - lastPoll < every) return;
    lastPoll = Date.now();
    schedulePull(0);
    schedulePush(0);
  }, 1_000);

  while (!meta && session === mySession) {
    joining = join(uid, mySession).catch((err) => {
      console.warn('Sync: could not join yet:', err);
      pullFailed = true;
      return false;
    });
    refreshStatus();
    await joining;
    joining = null;
    refreshStatus();
    if (!meta && session === mySession) await new Promise((r) => setTimeout(r, 10_000));
  }
  if (session !== mySession) return;
  pullFailed = false;
  schedulePull(0);
  schedulePush(0);
}

function unlead() {
  isLeader = false;
  if (channel) void supabase.removeChannel(channel);
  channel = null;
  if (pushTimer) clearTimeout(pushTimer);
  if (pullTimer) clearTimeout(pullTimer);
  if (pollTimer) clearInterval(pollTimer);
  pushTimer = pullTimer = pollTimer = null;
  document.removeEventListener('visibilitychange', onWake);
  window.removeEventListener('focus', onWake);
  window.removeEventListener('online', onWake);
  window.removeEventListener('pageshow', onWake);
  meta = null;
}

/** Start syncing for a signed-in person. Safe to call again for the same person. */
export function startSync(uid: string): void {
  if (typeof window === 'undefined' || !hasSupabaseConfig || !uid) return;
  if (userId === uid) return;
  stopSync();
  userId = uid;
  session += 1;
  const mySession = session;
  pushFailed = pullFailed = false;
  try {
    deviceId = localStorage.getItem(DEVICE_KEY) || '';
    if (!deviceId) {
      deviceId = newId();
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
  } catch {
    deviceId = deviceId || newId();
  }
  watchStorage();
  window.addEventListener('storage', onStorage);
  window.addEventListener('offline', refreshStatus);
  refreshStatus();

  // One tab per device runs the sync. Others wait their turn, and take over if it closes.
  const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (!locks) {
    void lead(uid, mySession);
    return;
  }
  claimLeader(locks, uid, mySession, false);
  // A tab in the background can be frozen by the browser (Android does this to
  // a PWA or tab you switch away from) while it still holds the lock, and then
  // nothing on this device fetches. The tab the person is looking at takes over.
  onVisibleClaim = () => {
    if (document.visibilityState !== 'visible' || isLeader || stealing || session !== mySession) return;
    stealing = true;
    claimLeader(locks, uid, mySession, true);
  };
  document.addEventListener('visibilitychange', onVisibleClaim);
  window.addEventListener('pageshow', onVisibleClaim);
  if (document.visibilityState === 'visible') setTimeout(() => onVisibleClaim?.(), 1_500);
}

let onVisibleClaim: (() => void) | null = null;
let stealing = false;

function claimLeader(locks: LockManager, uid: string, mySession: number, steal: boolean) {
  void locks
    .request(`dhikrly-sync-${uid}`, steal ? { steal: true } : {}, async () => {
      if (steal) stealing = false;
      if (session !== mySession || isLeader) return;
      await lead(uid, mySession);
      if (session !== mySession) return;
      await new Promise<void>((resolve) => {
        releaseLeader = resolve;
      });
    })
    .catch((err: unknown) => {
      if (steal) stealing = false;
      if (session !== mySession) return;
      if ((err as { name?: string })?.name === 'AbortError') {
        // Another tab took over: stop here and wait for the lock again.
        if (isLeader) unlead();
        releaseLeader = null;
        claimLeader(locks, uid, mySession, false);
        return;
      }
      // Locks unavailable (private mode in some browsers): run here.
      if (!isLeader) void lead(uid, mySession);
    });
}

export function stopSync(): void {
  if (typeof window === 'undefined') return;
  session += 1;
  if (isLeader) unlead();
  releaseLeader?.();
  releaseLeader = null;
  if (onVisibleClaim) {
    document.removeEventListener('visibilitychange', onVisibleClaim);
    window.removeEventListener('pageshow', onVisibleClaim);
    onVisibleClaim = null;
  }
  window.removeEventListener('storage', onStorage);
  window.removeEventListener('offline', refreshStatus);
  unwatchStorage();
  userId = null;
  joining = null;
  setStatus({ status: 'synced', live: false });
}

/** Send anything waiting and fetch anything new. Resolves true when fully up to date. */
export async function syncNow(): Promise<boolean> {
  if (!userId) return false;
  // Another tab runs the sync for this device; it sends this tab's changes too.
  if (!isLeader) {
    refreshStatus();
    return readQueue().length === 0;
  }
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
