import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import { DhikrlyLogo, DhikrlyMark } from './Logo';

describe('DhikrlyMark', () => {
  it('draws the D as the sun on the day sky, hidden beside a label', () => {
    const html = renderToStaticMarkup(React.createElement(DhikrlyMark, { size: 30 }));
    expect(html).toContain('class="dl-mark"');
    expect(html).toContain('d="M35 20A30 30 0 0 1 35 80Z"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('width="30"');
  });

  it('can stand still and carry its own name', () => {
    const html = renderToStaticMarkup(React.createElement(DhikrlyMark, { still: true, label: 'Dhikrly' }));
    expect(html).toContain('data-still="true"');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Dhikrly"');
  });
});

describe('DhikrlyLogo', () => {
  it('is read as one word', () => {
    const html = renderToStaticMarkup(React.createElement(DhikrlyLogo, { size: 24 }));
    expect(html).toMatch(/^<span role="img" aria-label="Dhikrly"/);
    expect(html).toContain('<span aria-hidden="true"');
    expect(html).toContain('hikrly');
  });
});

describe('mark animation', () => {
  const css = fs.readFileSync('app/swiss/components.css', 'utf8');
  it('lasts 12 seconds, starts at midday and stops under reduced motion', () => {
    expect(css).toContain('.dl-mark * { animation-duration: 12s; animation-iteration-count: infinite; animation-delay: -4.8s; }');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.dl-mark \* \{ animation: none !important; \}/);
  });
  it('uses only the logo tokens for colour', () => {
    const block = css.slice(css.indexOf('@keyframes logo-sky'), css.indexOf('.dl-mark { display'));
    expect(block).not.toMatch(/#[0-9a-f]{3,6}/i);
  });
});
