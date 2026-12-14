import { describe, expect, it } from 'vitest';
import { DEFAULT_CARDS, sanitizeCardLayout } from './todayCards';

describe('today card layout', () => {
  it('defaults to every card in the default order', () => {
    expect(sanitizeCardLayout(null)).toEqual({ order: DEFAULT_CARDS, hidden: [] });
  });

  it('keeps a saved order, drops unknown cards and adds new ones at the end', () => {
    const r = sanitizeCardLayout({ order: ['qibla', 'next', 'bogus', 'qibla'], hidden: ['qada', 'nope'] });
    expect(r.order.slice(0, 2)).toEqual(['qibla', 'next']);
    expect(r.order).toHaveLength(DEFAULT_CARDS.length);
    expect(new Set(r.order).size).toBe(DEFAULT_CARDS.length);
    expect(r.hidden).toEqual(['qada']);
  });
});
