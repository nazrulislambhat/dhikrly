import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Android app juz’ boundaries', () => {
  it('match lib/offline/juzData.ts', () => {
    const web = [...read('lib/offline/juzData.ts').matchAll(/\{ juz: (\d+),.*?surah: (\d+), ayah: (\d+) \}/g)].map(
      (m) => `${m[1]}:${m[2]}:${m[3]}`,
    );
    const dart = [...read('mobile/packages/dhikrly_core/lib/src/juz.dart').matchAll(/JuzStart\((\d+),.*?(\d+), (\d+)\),/g)].map(
      (m) => `${m[1]}:${m[2]}:${m[3]}`,
    );
    expect(web).toHaveLength(30);
    expect(dart).toEqual(web);
  });
});
