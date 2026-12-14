import { describe, expect, it } from 'vitest';
import { categoryLabel, foldKeepingLength, parseQuickAdd, repeatLabel, whenLabel } from './quickAdd';

// Monday 14 December 2026, 10:00 local
const NOW = new Date(2026, 11, 14, 10, 0);
const p = (t: string) => parseQuickAdd(t, NOW);
const spanText = (t: string, role: string) =>
  p(t)
    .spans.filter((s) => s.role === role)
    .map((s) => t.slice(s.start, s.end));

describe('foldKeepingLength', () => {
  it('folds accents and ʿayn without moving characters', () => {
    const t = 'Jumuʿah Sūrat';
    const f = foldKeepingLength(t);
    expect(f).toBe("jumu'ah surat");
    expect(f.length).toBe(t.length);
  });
});

describe('parseQuickAdd', () => {
  it('Read al-Kahf every Friday after Jumuʿah', () => {
    const t = 'Read Sūrat al-Kahf every Friday after Jumuʿah';
    const r = p(t);
    expect(r.category).toBe('quran');
    expect(r.surah).toBe(18);
    expect(r.repeat).toEqual({ kind: 'weekly', days: [5] });
    expect(r.when).toEqual({ kind: 'prayer', prayer: 'jumuah', relation: 'after' });
    expect(r.title).toBe('Read Sūrat al-Kahf');
    expect(spanText(t, 'what')).toEqual(['Sūrat al-Kahf']);
    expect(spanText(t, 'repeat')).toEqual(['every Friday']);
    expect(spanText(t, 'when')).toEqual(['after Jumuʿah']);
  });

  it('33 tasbīḥ after every ṣalāh', () => {
    const r = p('33 tasbīḥ after every ṣalāh');
    expect(r.category).toBe('tasbih');
    expect(r.count).toBe(33);
    expect(r.when).toEqual({ kind: 'every-prayer' });
    expect(r.repeat).toEqual({ kind: 'daily' });
    expect(r.title).toBe('33 tasbīḥ');
  });

  it('Fast Monday and Thursday', () => {
    const r = p('Fast Monday and Thursday');
    expect(r.category).toBe('fast');
    expect(r.repeat).toEqual({ kind: 'weekly', days: [1, 4] });
    expect(r.title).toBe('Fast');
    expect(repeatLabel(r.repeat, NOW)).toBe('Mon & Thu');
  });

  it('Duʿā for my exam tomorrow at 8', () => {
    const r = p('Duʿā for my exam tomorrow at 8');
    expect(r.category).toBe('dua');
    expect(r.repeat).toEqual({ kind: 'once', date: '2026-12-15' });
    expect(r.when).toEqual({ kind: 'time', hour: 8, minute: 0 });
    expect(r.title).toBe('Duʿā for my exam');
  });

  it('a prayer anchor alone becomes a daily habit', () => {
    const r = p('Read Yā-Sīn after Fajr');
    expect(r.surah).toBe(36);
    expect(r.repeat).toEqual({ kind: 'daily' });
    expect(whenLabel(r.when)).toBe('After Fajr');
  });

  it('a single day without "every" is the next one', () => {
    expect(p('Call the masjid on Friday').repeat).toEqual({ kind: 'once', date: '2026-12-18' });
    expect(p('Visit grandmother Monday').repeat).toEqual({ kind: 'once', date: '2026-12-21' });
  });

  it('plural days and weekdays repeat', () => {
    expect(p('Istighfar 100 times on Fridays').repeat).toEqual({ kind: 'weekly', days: [5] });
    expect(p('Istighfar 100 times on Fridays').count).toBe(100);
    expect(p('Duha prayer on weekdays').repeat).toEqual({ kind: 'weekly', days: [1, 2, 3, 4, 5] });
  });

  it('clock times: bare 1–6 means PM, am/pm respected', () => {
    expect(p('Call mum at 5').when).toEqual({ kind: 'time', hour: 17, minute: 0 });
    expect(p('Tahajjud at 3:30 am').when).toEqual({ kind: 'time', hour: 3, minute: 30 });
    expect(p('Sadaqah at 9pm').when).toEqual({ kind: 'time', hour: 21, minute: 0 });
  });

  it('parts of the day', () => {
    const r = p('Read al-Mulk before sleep');
    expect(r.surah).toBe(67);
    expect(r.when).toEqual({ kind: 'part', part: 'night' });
    expect(r.repeat).toEqual({ kind: 'daily' });
  });

  it('before a prayer', () => {
    expect(p('Make wudu before Maghrib').when).toEqual({ kind: 'prayer', prayer: 'maghrib', relation: 'before' });
  });

  it('plain text still makes a reminder for today', () => {
    const r = p('Give sadaqah');
    expect(r.category).toBe('sadaqah');
    expect(r.repeat).toEqual({ kind: 'once', date: '2026-12-14' });
    expect(r.when).toBeNull();
  });

  it('prayer names are not mistaken for sūrahs', () => {
    const r = p('33 tasbīḥ after Asr');
    expect(r.category).toBe('tasbih');
    expect(r.surah).toBeNull();
    expect(p('Read after Fajr').surah).toBeNull();
    expect(p('Read Surah al-Asr after Fajr').surah).toBe(103);
    expect(p('Read surah 18 on Friday').surah).toBe(18);
  });

  it('labels', () => {
    expect(categoryLabel({ category: 'quran', surah: 18 })).toBe('Qur’an · Sūrah 18 Al-Kahf');
    expect(whenLabel({ kind: 'time', hour: 20, minute: 5 })).toBe('8:05 PM');
  });
});
