import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

describe('Android app icons', () => {
  it('are the website’s: mobile/lib/ui/dhikrly_icons.g.dart is up to date', () => {
    expect(() =>
      execFileSync('node', ['scripts/mobile/gen-icons.mjs', '--check'], { cwd: process.cwd(), stdio: 'pipe' }),
    ).not.toThrow();
  }, 30000);

  it('cover every tile on the home grid', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/lib/ui/dhikrly_icons.g.dart'), 'utf8');
    for (const n of ['book', 'qibla', 'masjid', 'halal', 'wake', 'sleep', 'beads', 'qada', 'names', 'leaf', 'fast']) {
      expect(dart).toContain(`DhikrlyIconName.${n}:`);
    }
  });
});
