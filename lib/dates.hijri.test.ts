import { describe, expect, it } from 'vitest';
import { getHijriDayMonthYear } from './dates';

describe('getHijriDayMonthYear', () => {
  it('reads day, month, year with no era', () => {
    const s = getHijriDayMonthYear(new Date('2026-12-18T12:00:00Z'), 'Asia/Kolkata');
    expect(s).toMatch(/^\d{1,2} [A-Za-zʿʾ’'ā ḥ-]+ \d{4}$/);
    expect(s).not.toContain('AH');
    expect(s.endsWith('1448')).toBe(true);
  });
});
