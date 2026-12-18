import { describe, expect, it } from 'vitest';
import { canMark, formatCountdown, prayerRowState } from './todayView';

describe('todayView', () => {
  it('formats countdowns in words', () => {
    expect(formatCountdown(33)).toBe('33 min');
    expect(formatCountdown(86)).toBe('1 hr 26 min');
    expect(formatCountdown(420)).toBe('7 hr');
    expect(formatCountdown(-4)).toBe('0 min');
  });

  it('works out row states', () => {
    expect(prayerRowState('fajr', 'prayed', 'asr')).toBe('done');
    expect(prayerRowState('dhuhr', 'jamah', 'asr')).toBe('done');
    expect(prayerRowState('asr', null, 'asr')).toBe('next');
    expect(prayerRowState('isha', null, 'asr')).toBe('later');
    expect(prayerRowState('fajr', 'missed', 'asr')).toBe('missed');
  });

  it('only lets a prayer be marked after its time starts', () => {
    const t = new Date('2026-12-18T15:36:00');
    expect(canMark(t, new Date('2026-12-18T15:00:00'))).toBe(false);
    expect(canMark(t, new Date('2026-12-18T15:40:00'))).toBe(true);
  });
});
