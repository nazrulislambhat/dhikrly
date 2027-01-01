import { describe, expect, it } from 'vitest';
import {
  fastMarkOf,
  khatmahPlan,
  markFast,
  markKhatmahRead,
  mushafPageOf,
  ODD_NIGHTS,
  ramadanDayOf,
  ramadanWhen,
  setRamadanField,
  unmarkKhatmahRead,
  withKhatmahGoal,
} from './ramadan';
import { DEFAULT_QADA_STATE } from './qadaStorage';

describe('ramadanWhen', () => {
  it('shows the coming Ramadan before it starts', () => {
    const w = ramadanWhen(new Date(2027, 0, 1))!;
    expect(w.year).toBe(1448);
    expect(w.day).toBeNull();
    expect(w.start.getUTCFullYear()).toBe(2027);
    expect(w.start.getUTCMonth()).toBe(1);
    expect([29, 30]).toContain(w.length);
  });
  it('counts the day while it runs', () => {
    const w = ramadanWhen(new Date(2027, 0, 1))!;
    const d = new Date(w.start.getTime() + 11 * 86_400_000);
    expect(ramadanWhen(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))!.day).toBe(12);
  });
  it('odd nights', () => expect(ODD_NIGHTS).toEqual([21, 23, 25, 27, 29]));
});

describe('fasts', () => {
  const qada = { ...DEFAULT_QADA_STATE, fajr: 2 };
  it('a missed fast goes into qaḍāʾ and comes off when marked fasted', () => {
    let r = markFast(null, qada, 7, 1448, 'missed');
    expect(r.qada.fasts).toBe(1);
    expect(r.qada.fajr).toBe(2);
    expect(fastMarkOf(ramadanDayOf(r.tracker, 7, 1448))).toBe('missed');
    r = markFast(r.tracker, r.qada, 7, 1448, 'missed');
    expect(r.qada.fasts).toBe(1);
    r = markFast(r.tracker, r.qada, 7, 1448, 'fasted');
    expect(r.qada.fasts).toBe(0);
  });
  it("last year's days read as empty", () => {
    const r = markFast(null, qada, 3, 1447, 'fasted');
    expect(fastMarkOf(ramadanDayOf(r.tracker, 3, 1448))).toBe('none');
    expect(fastMarkOf(ramadanDayOf({ 3: { day: 3, fasted: true } }, 3, 1448))).toBe('none');
  });
  it('other fields keep the year and the fast', () => {
    const r = markFast(null, qada, 5, 1448, 'fasted');
    const t = setRamadanField(r.tracker, 5, 1448, 'tarawih', true);
    expect(ramadanDayOf(t, 5, 1448).tarawih).toBe(true);
    expect(ramadanDayOf(t, 5, 1448).fasted).toBe(true);
  });
});

describe('khatmah plan', () => {
  it('day 1 of 30', () => {
    const p = khatmahPlan(null, 1448, 1, 30);
    expect(p.today).toEqual({ day: 1, from: 1, to: 21 });
    expect(p.coming[0]).toEqual({ day: 2, from: 22, to: 42 });
  });
  it('marking read, and taking it back', () => {
    const s = markKhatmahRead(null, khatmahPlan(null, 1448, 1, 30), 1448, 1);
    const p = khatmahPlan(s, 1448, 1, 30);
    expect(p.doneToday).toBe(true);
    expect(p.read).toBe(21);
    expect(khatmahPlan(unmarkKhatmahRead(s, p), 1448, 1, 30).read).toBe(0);
  });
  it('a missed day is shared over the days left and still ends on 604', () => {
    const p = khatmahPlan({ year: 1448, completedPages: 221 }, 1448, 13, 30);
    expect(p.today).toEqual({ day: 13, from: 222, to: 243 });
    expect(p.behind).toBeGreaterThan(0);
    let read = 221;
    for (let d = 13; d <= 30; d++) read = khatmahPlan({ year: 1448, completedPages: read }, 1448, d, 30).today!.to;
    expect(read).toBe(604);
  });
  it('night 27 and twice', () => {
    expect(khatmahPlan({ goal: 'night27' }, 1448, 1, 30).endDay).toBe(26);
    const t = khatmahPlan({ goal: 'twice' }, 1448, 1, 29);
    expect(t.total).toBe(1208);
    expect(t.today!.to).toBe(42);
    expect(mushafPageOf(605)).toBe(1);
  });
  it("last year's pages count as none", () => {
    expect(khatmahPlan({ year: 1447, completedPages: 604 }, 1448, 1, 30).read).toBe(0);
    expect(withKhatmahGoal({ year: 1447, completedPages: 300 }, 'twice', 1448).completedPages).toBe(0);
  });
  it('finished', () => {
    const p = khatmahPlan({ year: 1448, completedPages: 604 }, 1448, 28, 30);
    expect(p.finished).toBe(true);
    expect(p.today).toBeNull();
  });
});
