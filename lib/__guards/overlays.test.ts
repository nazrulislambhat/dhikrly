import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'node_modules' ? [] : files(p, ext);
    return ext.test(name) ? [p] : [];
  });
}

/**
 * A pop-up is `position: fixed`. If any element around it keeps a transform,
 * filter or will-change, the pop-up is placed inside that element instead of
 * over the screen: it opens in the middle of a long page, out of sight.
 */
describe('Pop-ups cover the whole screen', () => {
  it('screen and page wrappers never keep a transform after their entrance animation', () => {
    const css = files(join(root, 'app'), /\.css$/)
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    const wrappers = /(#app-main|#site-main|\.z-content-wrap|\.z-shell-wrap|main)\b[^{]*\{[^}]*\}/g;
    const offending = [...css.matchAll(wrappers)]
      .map((m) => m[0])
      .filter((rule) => /animation:[^;]*\b(both|forwards)\b/.test(rule) || /(transform|filter|will-change|contain)\s*:/.test(rule));
    expect(offending).toEqual([]);
  });

  it('every full-screen overlay is marked as a modal dialog, so the page behind it stops scrolling', () => {
    const missing = ['app', 'components']
      .flatMap((d) => files(join(root, d), /\.tsx$/))
      .filter((f) => {
        const src = readFileSync(f, 'utf8');
        return /fixed inset-0[^"'`]*bg-\[var\(--scrim\)\]/.test(src) && !src.includes('aria-modal="true"');
      })
      .map((f) => f.slice(root.length + 1));
    expect(missing).toEqual([]);
  });
});
