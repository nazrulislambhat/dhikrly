import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../../scripts/mobile/gen-tokens.mjs';

describe('Android app colours', () => {
  it('match the website: mobile/lib/theme/tokens.dart is up to date', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/lib/theme/tokens.dart'), 'utf8');
    expect(dart, 'run node scripts/mobile/gen-tokens.mjs').toBe(generate());
  });

  it('carry emerald as the default and every web accent', () => {
    const dart = fs.readFileSync(path.join(process.cwd(), 'mobile/lib/theme/tokens.dart'), 'utf8');
    expect(dart).toContain("const String defaultAccentId = 'emerald';");
    for (const id of ['emerald', 'blue', 'teal', 'plum', 'rose', 'amber', 'gold', 'graphite']) {
      expect(dart).toContain(`id: '${id}'`);
    }
  });
});
