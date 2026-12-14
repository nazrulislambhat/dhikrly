import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** Load public/sw.js in a sandbox to unit-test its pure helpers. */
function loadWorker() {
  const source = readFileSync(path.resolve(__dirname, '../public/sw.js'), 'utf8');
  const context: Record<string, unknown> = {
    self: { addEventListener: () => {}, location: { origin: 'https://dhikrly.com' } },
    caches: {},
    clients: {},
    location: { origin: 'https://dhikrly.com' },
    URL,
    Response: class {},
    console,
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context as {
    discoverAssets: (url: string, type: string, text: string) => string[];
    fontFilesFromGoogleCss: (css: string) => string[];
  };
}

describe('service worker offline pack helpers', () => {
  const sw = loadWorker();

  it('finds Next.js chunks and stylesheets referenced by a page, including escaped RSC payloads', () => {
    const html =
      '<link rel="stylesheet" href="/_next/static/css/app.css"/><script src="/_next/static/chunks/main-abc.js" async></script>' +
      '<script>self.__next_f.push([1,"\\"/_next/static/chunks/app/today/page-123.js\\""])</script>';
    const found = sw.discoverAssets('/today', 'text/html; charset=utf-8', html);
    expect(found).toContain('/_next/static/css/app.css');
    expect(found).toContain('/_next/static/chunks/main-abc.js');
    expect(found).toContain('/_next/static/chunks/app/today/page-123.js');
  });

  it('follows the Google Fonts stylesheet from app CSS', () => {
    const css = "@import url('https://fonts.googleapis.com/css2?family=Amiri&display=swap');";
    expect(sw.discoverAssets('/_next/static/css/app.css', 'text/css', css)).toContain(
      'https://fonts.googleapis.com/css2?family=Amiri&display=swap',
    );
  });

  it('keeps only Arabic and Latin font files', () => {
    const css = [
      '/* arabic */ @font-face { src: url(https://fonts.gstatic.com/a.woff2) format("woff2"); }',
      '/* cyrillic */ @font-face { src: url(https://fonts.gstatic.com/c.woff2) format("woff2"); }',
      '/* latin */ @font-face { src: url(https://fonts.gstatic.com/l.woff2) format("woff2"); }',
    ].join('\n');
    expect(sw.fontFilesFromGoogleCss(css)).toEqual([
      'https://fonts.gstatic.com/a.woff2',
      'https://fonts.gstatic.com/l.woff2',
    ]);
  });
});
