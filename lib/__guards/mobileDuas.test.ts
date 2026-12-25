import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-dua-data.mjs';

describe('Android app duʿāʾ', () => {
  it('match the website: dua_data.dart is up to date', async () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/dua_data.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-dua-data.mjs').toBe(await generate());
  }, 30000);
});
