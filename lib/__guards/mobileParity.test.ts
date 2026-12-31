import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RECITERS } from '@/lib/quran';

const root = join(__dirname, '..', '..');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'node_modules' ? [] : walk(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

describe('Web and Android parity guards', () => {
  it('uses var(--scrim) instead of var(--ink)/opacity or bg-black/ for modal overlays', () => {
    const bad = ['app', 'components']
      .flatMap((d) => walk(join(root, d)))
      .filter((f) => {
        const src = readFileSync(f, 'utf8');
        return /bg-\[var\(--ink\)\]\/\d+/.test(src) || /fixed inset-0[^"'`]*bg-black\/\d+/.test(src);
      })
      .map((f) => f.slice(root.length + 1));
    expect(bad).toEqual([]);
  });

  it('keeps web and Android Qur’an reciter IDs identical', () => {
    const dart = readFileSync(join(root, 'mobile/lib/services/quran_text.dart'), 'utf8');
    const dartIds = [...dart.matchAll(/\(id:\s*'([^']+)',\s*name:/g)].map((m) => m[1]).sort();
    const webIds = DEFAULT_RECITERS.map((r) => r.identifier).sort();
    expect(dartIds).toEqual(webIds);
  });

  it('keeps Muṣḥaf mode removed from the web Qur’an reader', () => {
    const page = readFileSync(join(root, 'app/quran/page.tsx'), 'utf8');
    expect(page).not.toContain('mushaf-surah-select');
    expect(page).not.toContain('Muṣḥaf pages');
  });

  it('keeps both web and Android reading from the shared /api/masjids endpoint', () => {
    const web = readFileSync(join(root, 'app/masjids/page.tsx'), 'utf8');
    const finder = readFileSync(join(root, 'components/salah/MasjidFinder.tsx'), 'utf8');
    const dart = readFileSync(join(root, 'mobile/lib/ui/masjids_page.dart'), 'utf8');
    expect(web).toContain('/api/masjids?lat=');
    expect(finder).toContain('/api/masjids?lat=');
    expect(dart).toContain('/api/masjids?lat=');
  });
});
