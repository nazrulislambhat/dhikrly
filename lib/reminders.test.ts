import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from './quickAdd';
import { createReminder, nextDue, occursOn, sanitizeReminders } from './reminders';

const NOW = new Date(2026, 11, 14, 10, 0); // Monday 10:00
const at = (h: number, m: number) => { const d = new Date(NOW); d.setHours(h, m, 0, 0); return d; };
const TIMES = { fajr: at(5, 17), dhuhr: at(12, 15), asr: at(16, 29), maghrib: at(18, 2), isha: at(19, 20) };
const fmt = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const make = (t: string) => createReminder(t, parseQuickAdd(t, NOW), NOW);

describe('reminders', () => {
  it('weekly Friday after Jumuʿah is next due on Friday at Dhuhr time', () => {
    const n = nextDue(make('Read al-Kahf every Friday after Jumuʿah'), NOW, TIMES, fmt);
    expect(n.dueToday).toBe(false);
    expect(n.day?.getDay()).toBe(5);
    expect(n.label).toBe('Fri 18 Dec · after Jumuʿah (12:15)');
  });

  it('after every ṣalāh points at the next prayer today', () => {
    const n = nextDue(make('33 tasbīḥ after every ṣalāh'), NOW, TIMES, fmt);
    expect(n.label).toBe('Today · after every ṣalāh (12:15)');
  });

  it('ticked today moves to the next occurrence', () => {
    const r = make('Read Yā-Sīn after Fajr');
    r.doneOn = ['2026-12-14'];
    const n = nextDue(r, NOW, TIMES, fmt);
    expect(n.doneToday).toBe(true);
    expect(n.label).toBe('Tomorrow · after Fajr (5:17)');
  });

  it('after every ṣalāh late in the day points at Isha, not tomorrow’s Fajr', () => {
    const late = new Date(2026, 11, 14, 19, 0);
    const n = nextDue(make('33 tasbīḥ after every ṣalāh'), late, TIMES, fmt);
    expect(n.label).toBe('Today · after every ṣalāh (19:20)');
  });

  it('one-off tomorrow at 8', () => {
    expect(nextDue(make('Duʿā for my exam tomorrow at 8'), NOW, TIMES, fmt).label).toBe('Tomorrow · 8:00 AM');
  });

  it('a past one-off reports Past', () => {
    const r = make('Give sadaqah');
    r.repeat = { kind: 'once', date: '2026-12-01' };
    expect(nextDue(r, NOW, TIMES, fmt).label).toBe('Past');
  });

  it('occursOn and sanitize', () => {
    const r = make('Fast Monday and Thursday');
    expect(occursOn(r, NOW)).toBe(true);
    expect(sanitizeReminders([r, { id: 1 }, null, 'x'])).toHaveLength(1);
    expect(sanitizeReminders({})).toEqual([]);
  });
});
