import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/* ---------- a fake Supabase: the op log, snapshots and a realtime socket ---------- */

interface Row {
  id: number;
  user_id: string;
  op_id: string;
  device_id: string;
  key: string;
  type: string;
  path: string[];
  value: unknown;
  client_ts: string;
}

const server = {
  ops: [] as Row[],
  snapshots: new Map<string, { user_id: string; last_op_id: number; state: Record<string, unknown> }>(),
  nextId: 1,
  sockets: [] as Array<(payload: { new: Row }) => void>,
  failPush: false,
  legacy: {} as Record<string, unknown[]>,
  nudges: 0,
  reset() {
    this.legacy = {};
    this.nudges = 0;
    this.ops = [];
    this.snapshots.clear();
    this.nextId = 1;
    this.sockets = [];
    this.failPush = false;
  },
  /** Another device saves an op. */
  insertFromOtherDevice(op: Omit<Row, 'id' | 'user_id' | 'op_id' | 'device_id' | 'client_ts'>) {
    const row: Row = { id: this.nextId++, user_id: 'u1', op_id: `other-${this.nextId}`, device_id: 'phone', client_ts: new Date().toISOString(), ...op };
    this.ops.push(row);
    this.sockets.forEach((cb) => cb({ new: row }));
  },
};

function query(table: string) {
  const filters: { eq?: string; gt?: number; limit?: number } = {};
  const result = () => {
    if (table === 'sync_ops') {
      const rows = server.ops
        .filter((r) => r.user_id === filters.eq && r.id > (filters.gt ?? 0))
        .sort((a, b) => a.id - b.id)
        .slice(0, filters.limit ?? 1000);
      return { data: JSON.parse(JSON.stringify(rows)), error: null };
    }
    return { data: server.legacy[table] ?? [], error: null };
  };
  const q = {
    select: () => q,
    eq: (_c: string, v: string) => ((filters.eq = v), q),
    gt: (_c: string, v: number) => ((filters.gt = v), q),
    order: () => q,
    limit: (n: number) => ((filters.limit = n), q),
    maybeSingle: async () => {
      if (table !== 'sync_snapshots') return { data: server.legacy[table]?.[0] ?? null, error: null };
      const s = server.snapshots.get(filters.eq ?? '');
      return { data: s ? JSON.parse(JSON.stringify({ last_op_id: s.last_op_id, state: s.state })) : null, error: null };
    },
    then: (res: (v: unknown) => unknown) => Promise.resolve(result()).then(res),
    upsert: async (rows: unknown, opts?: { ignoreDuplicates?: boolean }) => {
      if (table === 'sync_ops') {
        if (server.failPush) return { error: { message: 'offline' } };
        for (const r of rows as Row[]) {
          if (server.ops.some((o) => o.user_id === r.user_id && o.op_id === r.op_id)) continue;
          const row = { ...JSON.parse(JSON.stringify(r)), id: server.nextId++ } as Row;
          server.ops.push(row);
          server.sockets.forEach((cb) => cb({ new: row }));
        }
        return { error: null };
      }
      const r = rows as { user_id: string; last_op_id: number; state: Record<string, unknown> };
      if (opts?.ignoreDuplicates && server.snapshots.has(r.user_id)) return { error: null };
      server.snapshots.set(r.user_id, JSON.parse(JSON.stringify(r)));
      return { error: null };
    },
  };
  return q;
}

vi.mock('@/lib/supabase', () => ({
  hasSupabaseConfig: true,
  supabase: {
    from: (t: string) => query(t),
    channel: () => {
      const ch = {
        on: (_t: string, _f: unknown, cb: (p: { new: Row }) => void) => (server.sockets.push(cb), ch),
        subscribe: (cb?: (s: string) => void) => (cb?.('SUBSCRIBED'), ch),
        send: async () => {
          server.nudges += 1;
          return 'ok';
        },
      };
      return ch;
    },
    removeChannel: async () => {},
  },
}));

/* ---------- a minimal browser ---------- */

class MemoryStorage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}

const win = new EventTarget() as EventTarget & { localStorage: MemoryStorage; location: { pathname: string; reload: () => void } };
const doc = new EventTarget() as EventTarget & { visibilityState: string };

beforeEach(() => {
  server.reset();
  const storage = new MemoryStorage();
  win.localStorage = storage;
  win.location = { pathname: '/', reload: () => {} };
  doc.visibilityState = 'visible';
  vi.stubGlobal('Storage', MemoryStorage);
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('navigator', { onLine: true });
  vi.resetModules();
});

afterEach(async () => {
  const engine = await import('./engine');
  engine.stopSync();
  vi.unstubAllGlobals();
});

const LIFETIME = 'dhikrly_tasbeeh_lifetime_v1';
const ISTIGHFAR = 'dhikrly_10k_istighfar_v1';
const REMINDERS = 'duas_notifications_v1';
const settle = async (engine: typeof import('./engine')) => {
  for (let i = 0; i < 5; i++) {
    await engine.syncNow();
    await new Promise((r) => setTimeout(r, 5));
  }
};

describe('sync engine', () => {
  it('the first device makes its data the starting point, without sending ops', async () => {
    localStorage.setItem(LIFETIME, '40');
    localStorage.setItem(REMINDERS, JSON.stringify({ morningEnabled: true }));
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    expect(server.snapshots.get('u1')?.state).toEqual({ [LIFETIME]: 40, [REMINDERS]: { morningEnabled: true } });
    expect(server.ops).toHaveLength(0);
  });

  it('a change here goes out as one small op, and taps become one counter op', async () => {
    localStorage.setItem(LIFETIME, '40');
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    localStorage.setItem(LIFETIME, '41');
    localStorage.setItem(LIFETIME, '42');
    localStorage.setItem(LIFETIME, '43');
    await settle(engine);
    expect(server.ops.map((o) => [o.key, o.type, o.value])).toEqual([[LIFETIME, 'incr', 3]]);
  });

  it('a change from another device arrives and is applied, and counts add up', async () => {
    localStorage.setItem(ISTIGHFAR, JSON.stringify({ count: 100, dailyHistory: { d: 100 }, history: [1] }));
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    const applied = vi.fn();
    window.addEventListener(engine.SYNC_APPLIED_EVENT, applied);

    // Both devices count at the same time.
    localStorage.setItem(ISTIGHFAR, JSON.stringify({ count: 133, dailyHistory: { d: 133 }, history: [1, 33] }));
    server.insertFromOtherDevice({ key: ISTIGHFAR, type: 'incr', path: ['count'], value: 10 });
    server.insertFromOtherDevice({ key: ISTIGHFAR, type: 'incr', path: ['dailyHistory', 'd'], value: 10 });
    server.insertFromOtherDevice({ key: REMINDERS, type: 'set', path: ['eveningEnabled'], value: true });
    await settle(engine);

    const ist = JSON.parse(localStorage.getItem(ISTIGHFAR)!);
    expect(ist.count).toBe(143);
    expect(ist.dailyHistory.d).toBe(143);
    expect(ist.history).toEqual([1, 33]);
    expect(JSON.parse(localStorage.getItem(REMINDERS)!)).toEqual({ eveningEnabled: true });
    expect(applied).toHaveBeenCalled();
    // What was applied from the account is not sent back.
    expect(server.ops.filter((o) => o.device_id !== 'phone').map((o) => o.value)).toEqual([33, 33]);
  });

  it('changes made offline wait on the device and go out once it is back', async () => {
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    server.failPush = true;
    localStorage.setItem(LIFETIME, '5');
    await engine.syncNow();
    expect(server.ops).toHaveLength(0);
    expect(engine.getSyncSnapshot().status).toBe('error');
    server.failPush = false;
    await settle(engine);
    expect(server.ops.map((o) => o.value)).toEqual([5]);
    expect(engine.getSyncSnapshot().status).toBe('synced');
  });

  it('a page that read old numbers cannot write them over newer ones', async () => {
    win.location.pathname = '/tasbeeh';
    localStorage.setItem(LIFETIME, '40');
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    const stale = vi.fn();
    window.addEventListener(engine.SYNC_STALE_EVENT, stale);

    server.insertFromOtherDevice({ key: LIFETIME, type: 'incr', path: [], value: 500 });
    await settle(engine);
    expect(localStorage.getItem(LIFETIME)).toBe('540');

    // The open page still thinks it is 40 and saves 41.
    localStorage.setItem(LIFETIME, '41');
    expect(localStorage.getItem(LIFETIME)).toBe('540');
    expect(stale).toHaveBeenCalled();
    await settle(engine);
    expect(server.ops.filter((o) => o.device_id !== 'phone')).toHaveLength(0);
  });

  it('a second device keeps what it had and takes the rest from the account', async () => {
    server.snapshots.set('u1', { user_id: 'u1', last_op_id: 0, state: { [LIFETIME]: 40, [REMINDERS]: { morningEnabled: true } } });
    server.insertFromOtherDevice({ key: LIFETIME, type: 'incr', path: [], value: 10 });
    localStorage.setItem(LIFETIME, '70');
    localStorage.setItem('dhikrly_bookmarked_books_v1', JSON.stringify(['riyad']));
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    expect(localStorage.getItem(LIFETIME)).toBe('70');
    expect(JSON.parse(localStorage.getItem(REMINDERS)!)).toEqual({ morningEnabled: true });
    const mine = server.ops.filter((o) => o.device_id !== 'phone').map((o) => [o.key, o.type, o.value]);
    expect(mine).toEqual([
      [LIFETIME, 'incr', 20],
      ['dhikrly_bookmarked_books_v1', 'add', 'riyad'],
    ]);
  });

  it('the first join brings in what the old sync kept on the server', async () => {
    server.legacy.daily_progress = [{ date: '2026-12-18', checked: { morning1: true } }];
    server.legacy.salah_progress = [{ date: '2026-12-18', log: { prayers: { fajr: 'ontime' } } }];
    server.legacy.user_data = [
      {
        streak: { current: 4, istighfar_10k: { count: 1300, dailyHistory: { '2026-12-18': 300 } } },
        notif_settings: { device_sync: { groups: { tasbih: { data: { [LIFETIME]: '900' } } } } },
      },
    ];
    localStorage.setItem(LIFETIME, '950');
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    expect(JSON.parse(localStorage.getItem('duas_checked_v3')!)).toEqual({ '2026-12-18': { morning1: true } });
    expect(JSON.parse(localStorage.getItem('salah_log_v1')!)['2026-12-18'].prayers.fajr).toBe('ontime');
    expect(JSON.parse(localStorage.getItem(ISTIGHFAR)!).count).toBe(1300);
    expect(JSON.parse(localStorage.getItem('duas_streak_v3')!)).toEqual({ current: 4 });
    expect(localStorage.getItem(LIFETIME)).toBe('950');
    expect(server.snapshots.get('u1')?.state[ISTIGHFAR]).toMatchObject({ count: 1300 });
    expect(server.ops).toHaveLength(0);
  });

  it('sign-in dropping and coming back during the first join sends the catch-up once', async () => {
    server.snapshots.set('u1', { user_id: 'u1', last_op_id: 0, state: { [ISTIGHFAR]: { count: 100 } } });
    localStorage.setItem(ISTIGHFAR, JSON.stringify({ count: 2513 }));
    const engine = await import('./engine');
    engine.startSync('u1');
    engine.stopSync();
    engine.startSync('u1');
    engine.stopSync();
    engine.startSync('u1');
    await settle(engine);
    const mine = server.ops.filter((o) => o.device_id !== 'phone');
    expect(mine.map((o) => [o.type, o.path.join('.'), o.value])).toEqual([['incr', 'count', 2413]]);
  });

  it('after sending, the other devices get one nudge rather than a message per row', async () => {
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    for (let i = 1; i <= 20; i++) localStorage.setItem(LIFETIME, String(i));
    await settle(engine);
    expect(server.ops).toHaveLength(1);
    expect(server.nudges).toBe(1);
  });

  it('gives the same id to the same catch-up, so a repeat is ignored', async () => {
    const engine = await import('./engine');
    expect(engine.stableId('a|b')).toBe(engine.stableId('a|b'));
    expect(engine.stableId('a|b')).not.toBe(engine.stableId('a|c'));
    expect(engine.stableId('x')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('a field set to null on another device ("not prayed") stays as null, not deleted', async () => {
    localStorage.setItem('salah_log_v1', JSON.stringify({ d: { prayers: { fajr: 'prayed', dhuhr: null } } }));
    const engine = await import('./engine');
    engine.startSync('u1');
    await settle(engine);
    server.insertFromOtherDevice({ key: 'salah_log_v1', type: 'set', path: ['d', 'prayers', 'fajr'], value: null });
    await settle(engine);
    expect(JSON.parse(localStorage.getItem('salah_log_v1')!)).toEqual({ d: { prayers: { fajr: null, dhuhr: null } } });
    // Saving the same day again sends nothing more.
    localStorage.setItem('salah_log_v1', JSON.stringify({ d: { prayers: { fajr: null, dhuhr: null } } }));
    await settle(engine);
    expect(server.ops.filter((o) => o.device_id !== 'phone')).toHaveLength(0);
  });
});
