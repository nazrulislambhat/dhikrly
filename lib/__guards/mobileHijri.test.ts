import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-hijri.mjs';

describe('Android app Hijri dates', () => {
  it('use a table made from the same Umm al-Qura data as the website', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/hijri_table.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-hijri.mjs').toBe(generate());
  });
});
