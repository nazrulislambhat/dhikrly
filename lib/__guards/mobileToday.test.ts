import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-zone-cities.mjs';

describe('Android app Today', () => {
  it('guesses the same city from the time zone as the website', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/zone_cities.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-zone-cities.mjs').toBe(generate());
  });
});
