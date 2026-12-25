import { describe, expect, it } from 'vitest';
import { applyBatch, applyOp, coalesce, diffValue, mergeForJoin, specFor, type SyncOp } from './ops';

const spec = (k: string) => specFor(k)!;
let n = 0;
const op = (o: Partial<SyncOp> & Pick<SyncOp, 'key' | 'type' | 'path'>): SyncOp => ({ op_id: `o${++n}`, client_ts: '2026-12-19T00:00:00Z', ...o });
const replay = (start: unknown, ops: { type: SyncOp['type']; path: string[]; value?: unknown }[]) =>
  ops.reduce<unknown>((v, o) => applyOp(v, o), start);

describe('specFor', () => {
  it('finds exact keys and per-day prefixes', () => {
    expect(specFor('duas_checked_v3')?.name).toBe('adhkar');
    expect(specFor('dhikrly_sunnah_completed_2026-12-19')?.name).toBe('sunnah');
    expect(specFor('dhikrly_sunnah_completed_')).toBeNull();
    expect(specFor('duas_settings_v3')?.name).toBe('appearance');
    expect(specFor('dhikrly_accent_v1')?.name).toBe('accent');
  });
});

describe('appearance', () => {
  it('syncs the theme mode but keeps dark, sound and the sidebar on this device', () => {
    const before = { dark: false, sound: true, sidebarFollowsTime: true, themeMode: 'glaze' };
    const after = { dark: true, sound: false, sidebarFollowsTime: false, themeMode: 'night' };
    const ops = diffValue('duas_settings_v3', before, after, spec('duas_settings_v3'));
    expect(ops).toEqual([{ key: 'duas_settings_v3', type: 'set', path: ['themeMode'], value: 'night' }]);
  });

  it('syncs the accent as a plain string', () => {
    const ops = diffValue('dhikrly_accent_v1', 'emerald', 'rose', spec('dhikrly_accent_v1'));
    expect(ops).toEqual([{ key: 'dhikrly_accent_v1', type: 'set', path: [], value: 'rose' }]);
  });
});

describe('diffValue and applyOp', () => {
  it('ticks become one field each, and replaying them gives the same value', () => {
    const before = { '2026-12-18': { a: true } };
    const after = { '2026-12-18': { a: true }, '2026-12-19': { b: true, c: true } };
    const ops = diffValue('duas_checked_v3', before, after, spec('duas_checked_v3'));
    expect(ops).toEqual([
      { key: 'duas_checked_v3', type: 'set', path: ['2026-12-19', 'b'], value: true },
      { key: 'duas_checked_v3', type: 'set', path: ['2026-12-19', 'c'], value: true },
    ]);
    expect(replay(before, ops)).toEqual(after);
  });

  it('counters are added to, and the undo stack stays on the device', () => {
    const s = spec('dhikrly_10k_istighfar_v1');
    const before = { count: 10, completedRounds: 0, dailyHistory: { '2026-12-19': 10 }, history: [10], selectedFormulaId: 'a' };
    const after = { count: 43, completedRounds: 0, dailyHistory: { '2026-12-19': 43 }, history: [10, 33], selectedFormulaId: 'a' };
    const ops = diffValue('k', before, after, s);
    expect(ops).toEqual([
      { key: 'k', type: 'incr', path: ['count'], value: 33 },
      { key: 'k', type: 'incr', path: ['dailyHistory', '2026-12-19'], value: 33 },
    ]);
  });

  it('two devices counting at once both count', () => {
    const s = spec('dhikrly_10k_istighfar_v1');
    const base = { count: 100, dailyHistory: { d: 100 } };
    const a = diffValue('k', base, { count: 133, dailyHistory: { d: 133 } }, s);
    const b = diffValue('k', base, { count: 110, dailyHistory: { d: 110 } }, s);
    expect(replay(base, [...a, ...b])).toEqual({ count: 143, dailyHistory: { d: 143 } });
    expect(replay(base, [...b, ...a])).toEqual({ count: 143, dailyHistory: { d: 143 } });
  });

  it('lists change item by item, so adds on two devices both stay', () => {
    const s = spec('dhikrly_quran_tracker_v1');
    const base = { completedSurahs: [1], logs: [] };
    const a = diffValue('q', base, { completedSurahs: [1, 2], logs: [] }, s);
    const b = diffValue('q', base, { completedSurahs: [1, 36], logs: [] }, s);
    expect(replay(base, [...a, ...b])).toEqual({ completedSurahs: [1, 2, 36], logs: [] });
    const removed = diffValue('q', { completedSurahs: [1, 2] }, { completedSurahs: [2] }, s);
    expect(removed).toEqual([{ key: 'q', type: 'del', path: ['completedSurahs'], value: 1 }]);
  });

  it('a whole-number key such as the lifetime total is a counter', () => {
    const ops = diffValue('l', 40, 41, spec('dhikrly_tasbeeh_lifetime_v1'));
    expect(ops).toEqual([{ key: 'l', type: 'incr', path: [], value: 1 }]);
    expect(replay(100, ops)).toBe(101);
  });

  it('removing a key or a field is an unset', () => {
    expect(diffValue('n', { 1: true, 2: true }, { 1: true }, spec('dhikrly_names_memorized_v1'))).toEqual([
      { key: 'n', type: 'unset', path: ['2'] },
    ]);
    expect(diffValue('n', { 1: true }, undefined, spec('dhikrly_names_memorized_v1'))).toEqual([{ key: 'n', type: 'unset', path: [] }]);
    expect(applyOp({ a: 1 }, { type: 'unset', path: [] })).toBeUndefined();
  });

  it('a new day on one device does not wipe ticks another device made that day', () => {
    const s = spec('duas_checked_v3');
    const a = diffValue('t', {}, { d: { x: true } }, s);
    const b = diffValue('t', {}, { d: { y: true } }, s);
    expect(replay({}, [...a, ...b])).toEqual({ d: { x: true, y: true } });
  });
});

describe('coalesce', () => {
  it('folds taps on one counter into one op and keeps the newest value of a field', () => {
    const q = [
      op({ key: 'k', type: 'incr', path: ['count'], value: 1 }),
      op({ key: 'k', type: 'set', path: ['selectedFormulaId'], value: 'a' }),
      op({ key: 'k', type: 'incr', path: ['count'], value: 1 }),
      op({ key: 'k', type: 'set', path: ['selectedFormulaId'], value: 'b' }),
      op({ key: 'k', type: 'incr', path: ['count'], value: 1 }),
    ];
    const out = coalesce(q);
    expect(out.map((o) => [o.type, o.path.join('.'), o.value])).toEqual([
      ['incr', 'count', 3],
      ['set', 'selectedFormulaId', 'b'],
    ]);
  });

  it('does not fold across a change to a parent field', () => {
    const q = [
      op({ key: 'k', type: 'set', path: ['d', 'a'], value: true }),
      op({ key: 'k', type: 'unset', path: ['d'] }),
      op({ key: 'k', type: 'set', path: ['d', 'a'], value: false }),
    ];
    expect(coalesce(q)).toHaveLength(3);
  });
});

describe('applyBatch', () => {
  it('applies other devices’ ops and skips this device’s counters', () => {
    const values = { k: { count: 5 } };
    const batch = [
      op({ id: 1, device_id: 'me', key: 'k', type: 'incr', path: ['count'], value: 5 }),
      op({ id: 2, device_id: 'pc', key: 'k', type: 'incr', path: ['count'], value: 3 }),
    ];
    expect(applyBatch(values, batch, 'me', [])).toEqual({ k: { count: 8 } });
  });

  it('respects server order when another device set the same field first', () => {
    const values = { r: { morningEnabled: true } };
    const batch = [
      op({ id: 9, device_id: 'pc', key: 'r', type: 'set', path: ['morningEnabled'], value: false }),
      op({ id: 10, device_id: 'me', key: 'r', type: 'set', path: ['morningEnabled'], value: true }),
    ];
    expect(applyBatch(values, batch, 'me', [])).toEqual({});
  });

  it('keeps unsent changes on top of a field another device replaced', () => {
    const values = { r: { morningEnabled: true } };
    const pending = [op({ key: 'r', type: 'set', path: ['morningEnabled'], value: true })];
    const batch = [op({ id: 3, device_id: 'pc', key: 'r', type: 'set', path: ['morningEnabled'], value: false })];
    expect(applyBatch(values, batch, 'me', pending)).toEqual({});
  });
});

describe('mergeForJoin', () => {
  it('keeps the larger count, every list item, and the account copy otherwise', () => {
    const s = spec('dhikrly_10k_istighfar_v1');
    expect(mergeForJoin({ count: 40, selectedFormulaId: 'a', dailyHistory: { x: 5 } }, { count: 30, selectedFormulaId: 'b', dailyHistory: { y: 2 } }, s)).toEqual({
      count: 40,
      selectedFormulaId: 'b',
      dailyHistory: { y: 2, x: 5 },
    });
    expect(mergeForJoin([1, 2], [2, 3], spec('dhikrly_bookmarked_books_v1'))).toEqual([2, 3, 1]);
  });
});
