import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Sacred text uses --font-quran (Amiri). If Amiri is not loaded, browsers fall back
 * to a system font, and many have no verse-end mark (U+06DD), so Sūrat al-Ikhlāṣ and
 * others show empty boxes where the ۝ marks should be.
 */
const root = join(__dirname, '..', '..');
const tokens = readFileSync(join(root, 'app/swiss/tokens.css'), 'utf8');

function amiriFaces() {
  return [...tokens.matchAll(/@font-face\s*{[^}]*font-family:\s*'Amiri'[^}]*}/g)].map((m) => m[0]);
}

function covers(range: string, code: number) {
  return range.split(',').some((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-');
    const lo = parseInt(a, 16);
    const hi = b ? parseInt(b, 16) : lo;
    return code >= lo && code <= hi;
  });
}

describe('Qur’an font', () => {
  it('sacred text asks for Amiri first', () => {
    expect(tokens).toMatch(/--font-quran:\s*Amiri\b/);
  });

  it('loads Amiri for the verse-end mark in regular and bold, from files that exist', () => {
    const faces = amiriFaces();
    for (const weight of [400, 700]) {
      const face = faces.find((f) => f.includes(`font-weight: ${weight}`) && /unicode-range:\s*([^;]+)/.test(f) && covers(f.match(/unicode-range:\s*([^;]+)/)![1], 0x06dd));
      expect(face, `Amiri ${weight} covering U+06DD`).toBeTruthy();
      const src = face!.match(/url\('([^']+)'\)/)![1];
      expect(existsSync(join(root, 'app/swiss', src)), src).toBe(true);
    }
  });
});
