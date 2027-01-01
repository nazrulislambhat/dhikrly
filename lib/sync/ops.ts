/**
 * Change-log sync, the pure part.
 *
 * Every change on a device becomes one or more small operations ("ops") on a
 * localStorage key, like Todoist's commands: set a field, remove it, add to a
 * counter, add or remove an item in a list. The server numbers them, and every
 * device applies the same ops in the same order, so they all end up the same.
 *
 * How each key is split into ops is described by its KeySpec:
 * - fields deeper than `depth` are replaced as a whole (newest wins);
 * - `counters` are numbers that are added to, so taps on two devices both count;
 * - `sets` are lists whose items are added and removed one by one;
 * - `local` fields stay on the device (undo stacks and the like).
 *
 * Nothing here touches the browser, so it can be tested.
 */

export type OpType = 'set' | 'unset' | 'incr' | 'add' | 'del';

export interface SyncOp {
  op_id: string;
  key: string;
  type: OpType;
  path: string[];
  value?: unknown;
  client_ts: string;
  device_id?: string;
  /** The server's number for this op; absent until it has been saved. */
  id?: number;
}

export interface KeySpec {
  name: string;
  /** One exact key... */
  key?: string;
  /** ...or every key that starts with this, such as one key per day. */
  prefix?: string;
  /** How many levels of objects are split into separate fields. 0 = the whole value. */
  depth: number;
  /** Paths of numbers that are added to. `*` matches any one level. */
  counters?: string[];
  /** Paths of lists whose items are added and removed one by one. '' is the value itself. */
  sets?: string[];
  /** Paths that stay on this device. */
  local?: string[];
  /** The value may be a plain string rather than JSON. */
  raw?: boolean;
  /** Pages that read this key only when they open, and so reload when it changes. */
  routes: string[];
  /** Event the app already listens to for this key. */
  event?: string;
}

export const KEY_SPECS: KeySpec[] = [
  // Adhkār
  { name: 'adhkar', key: 'duas_checked_v3', depth: 2, routes: [], event: 'dhikrly:adhkar-updated' },
  { name: 'custom-duas', key: 'duas_custom_v1', depth: 0, routes: ['/adhkar'] },
  { name: 'streak', key: 'duas_streak_v3', depth: 1, routes: [], event: 'dhikrly:adhkar-updated' },
  {
    name: 'istighfar',
    key: 'dhikrly_10k_istighfar_v1',
    depth: 2,
    counters: ['count', 'completedRounds', 'dailyHistory.*'],
    local: ['history'],
    routes: [],
    event: 'dhikrly:10k-istighfar-updated',
  },
  // Qur'an
  {
    name: 'quran',
    key: 'dhikrly_quran_tracker_v1',
    depth: 1,
    sets: ['completedSurahs', 'logs'],
    routes: ['/quran'],
    event: 'dhikrly:quran-tracker-updated',
  },
  // Prayer
  { name: 'salah', key: 'salah_log_v1', depth: 3, routes: [], event: 'dhikrly:salah-logs-updated' },
  {
    name: 'qada',
    key: 'dhikrly_qada_tracker_v1',
    depth: 1,
    counters: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr', 'totalInitial', 'totalMadeUp', 'fasts'],
    routes: [],
    event: 'dhikrly:qada-updated',
  },
  // Tasbīḥ
  {
    name: 'tasbih',
    key: 'tasbih_counter_v1',
    depth: 1,
    counters: ['count', 'rounds'],
    local: ['previousCount', 'previousRounds'],
    routes: ['/tasbeeh'],
  },
  { name: 'tasbih-lifetime', key: 'dhikrly_tasbeeh_lifetime_v1', depth: 0, counters: [''], routes: ['/tasbeeh'] },
  { name: 'tasbih-material', key: 'dhikrly_tasbeeh_material_v1', depth: 0, raw: true, routes: ['/tasbeeh'] },
  // Names, Sunnah, Ramaḍān
  { name: 'names-memorized', key: 'dhikrly_names_memorized_v1', depth: 1, routes: ['/names'] },
  { name: 'names-favorites', key: 'dhikrly_names_favorites_v1', depth: 1, routes: ['/names'] },
  { name: 'sunnah', prefix: 'dhikrly_sunnah_completed_', depth: 1, routes: ['/sunnah'] },
  { name: 'ramadan', key: 'dhikrly_ramadan_tracker_v1', depth: 2, routes: ['/ramadan'] },
  { name: 'khatmah', key: 'dhikrly_ramadan_khatmah_v1', depth: 1, routes: ['/ramadan'] },
  // Saved items
  { name: 'books', key: 'dhikrly_bookmarked_books_v1', depth: 0, sets: [''], routes: ['/books'] },
  { name: 'library-marks', prefix: 'dhikrly_adhkar_completed_v1_', depth: 1, routes: ['/adhkar/library'] },
  { name: 'masjid-favorites', key: 'dhikrly_favorite_masjids_v1', depth: 0, sets: [''], routes: ['/masjids'] },
  // Appearance: light, dark or system, and the accent. `dark` itself stays on
  // each device, which works it out from the mode (lib/appearance.ts).
  {
    name: 'appearance',
    key: 'duas_settings_v3',
    depth: 1,
    local: ['dark', 'sound', 'sidebarFollowsTime'],
    routes: [],
    event: 'dhikrly:appearance-synced',
  },
  { name: 'accent', key: 'dhikrly_accent_v1', depth: 0, raw: true, routes: [], event: 'dhikrly:appearance-synced' },
  // Reminder settings
  { name: 'reminders', key: 'duas_notifications_v1', depth: 1, routes: ['/settings', '/adhkar'] },
  { name: 'sunnah-reminders', key: 'dhikrly_sunnah_notifs_v1', depth: 1, routes: ['/settings', '/sunnah'] },
  // Prayer settings: the location, the calculation and Asr method, and the
  // masjids with their iqāmah times.
  { name: 'salah-settings', key: 'salah_settings_v1', depth: 1, routes: ['/settings', '/salah', '/masjids', '/'] },
  { name: 'jumuah', prefix: 'dhikrly_jumuah_', depth: 1, routes: [], event: 'dhikrly:jumuah-updated' },
  // Qur'an reading: where you are, the verses read each day, bookmarks, the
  // daily goal and the reader's settings (reciter, translation, sizes).
  {
    name: 'quran-progress',
    key: 'quran_reading_progress_v1',
    depth: 2,
    sets: ['dailyVerses.*'],
    routes: ['/quran', '/'],
  },
  { name: 'quran-bookmarks', key: 'quran_bookmarks_v1', depth: 0, sets: [''], routes: ['/quran'] },
  { name: 'quran-goal', key: 'quran_daily_goal_v1', depth: 0, routes: ['/quran', '/'] },
  { name: 'quran-settings', key: 'quran_settings_v1', depth: 1, routes: ['/quran', '/settings'] },
  // Profile: name, picture, madhhab, clock, haptics and touch sound.
  { name: 'profile', key: 'dhikrly_profile_settings_v1', depth: 1, routes: ['/settings', '/'] },
  // Today's list, ʿUmrah counters and zakāt.
  { name: 'daily-list', key: 'dhikrly_daily_todos_v1', depth: 1, routes: ['/adhkar', '/'] },
  { name: 'tawaf', key: 'dhikrly_tawaf_circuit_v1', depth: 0, routes: ['/umrah'] },
  { name: 'sai', key: 'dhikrly_sai_laps_v1', depth: 0, routes: ['/umrah'] },
  // Saved zakāt calculations: { history: [{ date, net, nisab, owed, standard, year }] }.
  { name: 'zakat', key: 'dhikrly_zakat_v1', depth: 1, sets: ['history'], routes: ['/zakat'] },
  // The Android app's own reminders: which prayers chime, and al-Kahf,
  // tahajjud, suhoor and iftar. The website keeps them but has no use for them.
  { name: 'prayer-alerts', key: 'dhikrly_prayer_alerts_v1', depth: 1, routes: [] },
  { name: 'extra-reminders', key: 'dhikrly_extra_reminders_v1', depth: 1, routes: [] },
];

/**
 * Changes whenever the list above does. A device that joined under another
 * list joins again, so values it already had under newly synced keys are
 * merged with the account's instead of staying on the device.
 */
export const SPECS_VERSION = KEY_SPECS.map((s) => s.name).join(',');

export function specFor(key: string): KeySpec | null {
  for (const s of KEY_SPECS) {
    if (s.key === key) return s;
    if (s.prefix && key.startsWith(s.prefix) && key.length > s.prefix.length) return s;
  }
  return null;
}

/* ---------- values ---------- */

export function parseStored(raw: string | null, spec: KeySpec): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return spec.raw ? raw : undefined;
  }
}

export function serialize(value: unknown, spec: KeySpec): string {
  if (spec.raw && typeof value === 'string') return value;
  return JSON.stringify(value);
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    return a.length === bb.length && a.every((x, i) => deepEqual(x, bb[i]));
  }
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

function matches(path: string[], patterns: string[] | undefined): boolean {
  if (!patterns) return false;
  return patterns.some((p) => {
    const parts = p === '' ? [] : p.split('.');
    return parts.length === path.length && parts.every((part, i) => part === '*' || part === path[i]);
  });
}

const sameItem = (a: unknown, b: unknown) => deepEqual(a, b);

/* ---------- diff: what changed, as ops ---------- */

export type OpDraft = Omit<SyncOp, 'op_id' | 'client_ts' | 'device_id' | 'id'>;

/** The ops that turn `before` into `after` for one key. */
export function diffValue(key: string, before: unknown, after: unknown, spec: KeySpec): OpDraft[] {
  const out: OpDraft[] = [];
  walk(before, after, []);
  return out;

  function walk(a: unknown, b: unknown, path: string[]) {
    if (matches(path, spec.local)) return;
    if (deepEqual(a, b)) return;
    if (b === undefined) {
      out.push({ key, type: 'unset', path });
      return;
    }
    if (matches(path, spec.counters) && typeof b === 'number' && (a === undefined || typeof a === 'number')) {
      const by = b - ((a as number | undefined) ?? 0);
      if (by !== 0) out.push({ key, type: 'incr', path, value: by });
      return;
    }
    if (matches(path, spec.sets) && Array.isArray(b) && (a === undefined || Array.isArray(a))) {
      const prev = (a as unknown[] | undefined) ?? [];
      for (const item of prev) if (!b.some((x) => sameItem(x, item))) out.push({ key, type: 'del', path, value: item });
      for (const item of b) if (!prev.some((x) => sameItem(x, item))) out.push({ key, type: 'add', path, value: item });
      return;
    }
    if (path.length < spec.depth && isObj(b) && (a === undefined || isObj(a))) {
      const prev = (a as Record<string, unknown> | undefined) ?? {};
      // Parents are created when a child is applied, so a new day never wipes another device's ticks.
      for (const k of Object.keys(prev)) if (!(k in b)) walk(prev[k], undefined, [...path, k]);
      for (const k of Object.keys(b)) walk(prev[k], b[k], [...path, k]);
      return;
    }
    out.push({ key, type: 'set', path, value: b });
  }
}

/* ---------- apply: one op onto a value ---------- */

function clone<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/** Returns the new value; undefined means the key is removed. */
export function applyOp(value: unknown, op: Pick<SyncOp, 'type' | 'path' | 'value'>): unknown {
  if (op.path.length === 0) return applyAt(value, op);
  const root: Record<string, unknown> = isObj(value) ? clone(value) : {};
  let node = root;
  for (let i = 0; i < op.path.length - 1; i++) {
    const k = op.path[i];
    if (!isObj(node[k])) node[k] = {};
    node = node[k] as Record<string, unknown>;
  }
  const last = op.path[op.path.length - 1];
  const next = applyAt(node[last], op);
  if (next === undefined) delete node[last];
  else node[last] = next;
  return root;
}

function applyAt(current: unknown, op: Pick<SyncOp, 'type' | 'value'>): unknown {
  switch (op.type) {
    case 'set':
      return clone(op.value);
    case 'unset':
      return undefined;
    case 'incr':
      return (typeof current === 'number' ? current : 0) + (Number(op.value) || 0);
    case 'add': {
      const list = Array.isArray(current) ? [...current] : [];
      if (!list.some((x) => sameItem(x, op.value))) list.push(clone(op.value));
      return list;
    }
    case 'del':
      return Array.isArray(current) ? current.filter((x) => !sameItem(x, op.value)) : [];
  }
}

/* ---------- helpers for the engine ---------- */

/** One path is the same as, inside, or around the other. */
export function related(a: Pick<SyncOp, 'key' | 'path'>, b: Pick<SyncOp, 'key' | 'path'>): boolean {
  if (a.key !== b.key) return false;
  const n = Math.min(a.path.length, b.path.length);
  for (let i = 0; i < n; i++) if (a.path[i] !== b.path[i]) return false;
  return true;
}

const samePath = (a: SyncOp, b: SyncOp) => a.key === b.key && a.path.length === b.path.length && a.path.every((p, i) => p === b.path[i]);

/**
 * Shrink a queue of unsent ops: taps on the same counter become one op, and a
 * field set twice keeps the newer value. Ops on other fields keep their order.
 */
export function coalesce(queue: SyncOp[]): SyncOp[] {
  const out: SyncOp[] = [];
  for (const op of queue) {
    const lastIdx = findLastIndex(out, (o) => related(o, op));
    const last = lastIdx >= 0 ? out[lastIdx] : null;
    if (last && samePath(last, op)) {
      if (last.type === 'incr' && op.type === 'incr') {
        const by = Number(last.value) + Number(op.value);
        out[lastIdx] = { ...last, value: by, client_ts: op.client_ts };
        if (by === 0) out.splice(lastIdx, 1);
        continue;
      }
      if ((last.type === 'set' || last.type === 'unset') && (op.type === 'set' || op.type === 'unset')) {
        out[lastIdx] = op;
        continue;
      }
    }
    out.push(op);
  }
  return out;
}

function findLastIndex<T>(list: T[], fn: (x: T) => boolean): number {
  for (let i = list.length - 1; i >= 0; i--) if (fn(list[i])) return i;
  return -1;
}

/**
 * When a device first joins, keep what it already has: counters take the larger
 * number, lists keep every item, and anything else takes the account's copy.
 */
export function mergeForJoin(local: unknown, server: unknown, spec: KeySpec, path: string[] = []): unknown {
  if (local === undefined) return server;
  if (server === undefined) return local;
  if (matches(path, spec.local)) return local;
  if (matches(path, spec.counters) && typeof local === 'number' && typeof server === 'number') return Math.max(local, server);
  if (matches(path, spec.sets) && Array.isArray(local) && Array.isArray(server)) {
    const out = [...server];
    for (const item of local) if (!out.some((x) => sameItem(x, item))) out.push(item);
    return out;
  }
  if (path.length < spec.depth && isObj(local) && isObj(server)) {
    const out: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(server), ...Object.keys(local)])) {
      const v = mergeForJoin(local[k], server[k], spec, [...path, k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return server;
}

/**
 * Apply a batch of ops from the server, in order, to the values on this device.
 * - Ops this device made are already applied; set-like ones are applied again so
 *   a later server order is respected, counters are not counted twice.
 * - If another device replaced a field this device still has unsent changes
 *   under, those changes are applied again on top, as they will be on the server.
 * Returns the new values for every key that changed.
 */
export function applyBatch(
  values: Record<string, unknown>,
  batch: SyncOp[],
  deviceId: string,
  pending: SyncOp[],
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...values };
  const touched = new Set<string>();
  const replaced: SyncOp[] = [];
  const apply = (op: SyncOp) => {
    next[op.key] = applyOp(next[op.key], op);
    touched.add(op.key);
  };
  for (const op of [...batch].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))) {
    const mine = op.device_id === deviceId;
    if (!mine) {
      apply(op);
      if (op.type === 'set' || op.type === 'unset') replaced.push(op);
      continue;
    }
    if (op.type !== 'incr' || replaced.some((r) => related(r, op))) apply(op);
  }
  for (const op of pending) if (replaced.some((r) => related(r, op))) apply(op);
  const changed: Record<string, unknown> = {};
  for (const k of touched) if (!deepEqual(next[k], values[k])) changed[k] = next[k];
  return changed;
}
