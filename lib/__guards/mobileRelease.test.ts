import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Android releases', () => {
  it('names one version in pubspec.yaml, Config and the newest whats_new.json entry', () => {
    const notes = JSON.parse(read('mobile/assets/whats_new.json')) as { version: string }[];
    const pubspec = read('mobile/pubspec.yaml').match(/^version:\s*([\d.]+)\+\d+/m)?.[1];
    const config = read('mobile/lib/core/config.dart').match(/static const version = '([\d.]+)'/)?.[1];
    expect(pubspec).toBe(notes[0].version);
    expect(config).toBe(notes[0].version);
  });

  it('lists versions newest first, each with something in it', () => {
    const notes = JSON.parse(read('mobile/assets/whats_new.json')) as Record<string, unknown>[];
    const n = (v: unknown) => String(v).split('.').map(Number);
    for (let i = 1; i < notes.length; i++) {
      const [a, b] = [n(notes[i - 1].version), n(notes[i].version)];
      expect(a[0] * 1e6 + a[1] * 1e3 + a[2]).toBeGreaterThan(b[0] * 1e6 + b[1] * 1e3 + b[2]);
    }
    for (const e of notes) {
      const lines = ['added', 'improved', 'fixed', 'removed'].flatMap((k) => (e[k] as string[] | undefined) ?? []);
      expect(lines.length).toBeGreaterThan(0);
    }
  });
});
