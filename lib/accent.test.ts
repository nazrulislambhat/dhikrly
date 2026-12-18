import { describe, expect, it, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACCENTS, ACCENT_KEY, DEFAULT_ACCENT, getAccent, isAccentId } from './accent';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('accent colours', () => {
  // No DOM in these tests: give getAccent a window with a small store.
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    clear: () => store.clear(),
  };
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('window', { localStorage });
  });

  it('has blue as the default and eight choices', () => {
    expect(DEFAULT_ACCENT).toBe('blue');
    expect(ACCENTS).toHaveLength(8);
    expect(ACCENTS[0].id).toBe('blue');
  });

  it('falls back to blue for missing or unknown values', () => {
    expect(getAccent()).toBe('blue');
    localStorage.setItem(ACCENT_KEY, 'neon');
    expect(getAccent()).toBe('blue');
    localStorage.setItem(ACCENT_KEY, 'teal');
    expect(getAccent()).toBe('teal');
    expect(isAccentId('rose')).toBe(true);
  });

  it('passes WCAG AA in light (on white) and dark (on the dark background)', () => {
    for (const a of ACCENTS) {
      expect(contrast(a.light, '#ffffff'), `${a.id} light`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(a.dark, '#0e1116'), `${a.id} dark`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has light and dark rules in accents.css for every choice but blue', () => {
    const css = readFileSync(join(process.cwd(), 'app/swiss/accents.css'), 'utf8');
    for (const a of ACCENTS.filter((x) => x.id !== 'blue')) {
      expect(css).toContain(`[data-accent="${a.id}"] { --tint: ${a.light};`);
      expect(css).toContain(`html.dark[data-accent="${a.id}"] { --tint: ${a.dark};`);
    }
  });
});
