import { describe, expect, it } from 'vitest';
import { arcPath, formatCountdown, pointOnDial, timeToAngle } from './prayerDial';

const at = (h: number, m = 0) => new Date(2026, 11, 14, h, m, 0);

describe('prayer dial geometry', () => {
  it('puts midnight at the top and noon at the bottom', () => {
    expect(timeToAngle(at(0))).toBe(0);
    expect(timeToAngle(at(6))).toBe(90);
    expect(timeToAngle(at(12))).toBe(180);
    expect(pointOnDial(0, 100, 120)).toEqual({ x: 120, y: 20 });
    expect(pointOnDial(180, 100, 120)).toEqual({ x: 120, y: 220 });
  });

  it('draws clockwise arcs and uses the large-arc flag past 180°', () => {
    expect(arcPath(180, 270, 100, 120)).toContain(' 0 0 1 ');
    expect(arcPath(0, 270, 100, 120)).toContain(' 0 1 1 ');
    expect(arcPath(90, 90, 100, 120)).toBe('');
    // Wraps past midnight (Isha → after midnight).
    expect(arcPath(300, 20, 100, 120)).toContain(' 0 0 1 ');
  });

  it('formats countdowns as h:mm, rounding up to the next minute', () => {
    expect(formatCountdown(42 * 60_000 + 1)).toBe('0:43');
    expect(formatCountdown((2 * 60 + 5) * 60_000)).toBe('2:05');
    expect(formatCountdown(-5)).toBe('0:00');
  });
});
