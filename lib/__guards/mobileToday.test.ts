import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-zone-cities.mjs';
import { generate as generatePractice } from '../../scripts/mobile/gen-practice-data.mjs';
import { generate as generateMore } from '../../scripts/mobile/gen-more-data.mjs';

describe('Android app Today', () => {
  it('guesses the same city from the time zone as the website', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/zone_cities.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-zone-cities.mjs').toBe(generate());
  });

  it('shows the same adhkār, tasbīḥ dhikr and surahs as the website, word for word', async () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/practice_data.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-practice-data.mjs').toBe(await generatePractice());
  });

  it('shows the same 99 Names, Sunnah and books as the website, word for word', async () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/more_data.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-more-data.mjs').toBe(await generateMore());
  });
});
