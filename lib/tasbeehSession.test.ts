import { describe, expect, it } from 'vitest';
import { sanitizeTasbeehSession } from './tasbeehSession';

const base = {
  date: '2026-12-14',
  presetId: 'subhanallah',
  name: 'Subḥān Allāh',
  nameAr: 'سُبْحَانَ اللَّهِ',
  count: 12,
  target: 33,
  rounds: 1,
  todayTotal: 45,
};

describe('sanitizeTasbeehSession', () => {
  it("keeps today's session", () => {
    expect(sanitizeTasbeehSession(base, '2026-12-14')).toEqual(base);
  });

  it("drops an earlier day's session so the widget starts at zero", () => {
    expect(sanitizeTasbeehSession(base, '2026-12-15')).toBeNull();
  });

  it('accepts "no limit" (target 0)', () => {
    expect(sanitizeTasbeehSession({ ...base, target: 0 }, '2026-12-14')?.target).toBe(0);
  });

  it('rejects malformed values', () => {
    expect(sanitizeTasbeehSession({ ...base, count: -1 }, '2026-12-14')).toBeNull();
    expect(sanitizeTasbeehSession({ ...base, count: 1.5 }, '2026-12-14')).toBeNull();
    expect(sanitizeTasbeehSession('nope', '2026-12-14')).toBeNull();
  });

  it('falls back to the count when the daily total is missing', () => {
    const { todayTotal: _omit, ...old } = base;
    void _omit;
    expect(sanitizeTasbeehSession(old, '2026-12-14')?.todayTotal).toBe(12);
  });
});
