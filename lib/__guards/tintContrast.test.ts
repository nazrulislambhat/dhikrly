import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Solid tint behind tint-coloured text makes the text vanish. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'node_modules' ? [] : files(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

describe('tint contrast', () => {
  it('never pairs a solid tint background with tint text', () => {
    const offenders = ['app', 'components']
      .flatMap((d) => files(d))
      .filter((f) => /(^|\s|['"`])bg-tint\s+text-tint(\s|['"`])/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
