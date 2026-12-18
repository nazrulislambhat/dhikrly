import { describe, expect, it } from 'vitest';
import { bottomTabFor, NAV_GROUPS, BOTTOM_TABS } from './navigation';

describe('navigation', () => {
  it('maps pages to the right bottom tab', () => {
    expect(bottomTabFor('today')).toBe('today');
    expect(bottomTabFor('home')).toBe('today');
    expect(bottomTabFor('qibla')).toBe('prayer');
    expect(bottomTabFor('tadabbur')).toBe('quran');
    expect(bottomTabFor('tasbeeh')).toBe('dhikr');
    expect(bottomTabFor('zakat')).toBe('more');
    expect(bottomTabFor('settings')).toBe('more');
  });

  it('lists every tool once', () => {
    const hrefs = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toHaveLength(19);
  });

  it('has five bottom tabs', () => {
    expect(BOTTOM_TABS.map((t) => t.label)).toEqual(['Today', 'Prayer', 'Qur’an', 'Dhikr', 'More']);
  });
});
