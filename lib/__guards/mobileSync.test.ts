import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-sync-specs.mjs';

describe('Android app sync', () => {
  it('splits keys into ops with the same specs as the website', async () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/packages/dhikrly_core/lib/src/sync/key_specs.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-sync-specs.mjs').toBe(await generate());
  });
});
