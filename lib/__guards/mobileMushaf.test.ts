import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SURAH_START_PAGES } from '@/lib/quran';

describe('Muṣḥaf pages match between web and Android', () => {
  it('uses the same surah start pages', () => {
    const dart = readFileSync(join(__dirname, '..', '..', 'mobile/packages/dhikrly_core/lib/src/mushaf.dart'), 'utf8');
    const block = dart.slice(dart.indexOf('surahStartPages = <int>['), dart.indexOf('];', dart.indexOf('surahStartPages')));
    const pages = [...block.matchAll(/\b\d+\b/g)].map((m) => Number(m[0])).filter((n) => n > 0);
    expect(pages).toEqual([...SURAH_START_PAGES]);
  });
});
