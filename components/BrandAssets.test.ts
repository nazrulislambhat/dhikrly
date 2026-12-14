import { describe, expect, it } from 'vitest';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { BrandLogo, BrandSymbol } from './BrandLogo';
import { BrandIcon, type BrandIconName } from './BrandIcon';
import { offlinePackAssets } from '@/lib/offlinePack';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('BrandLogo & BrandSymbol', () => {
  it('renders official horizontal logos for light and dark themes', () => {
    const html = renderToStaticMarkup(React.createElement(BrandLogo, { size: 'md' }));
    expect(html).toContain('/logos/dhikrly-logo-horizontal-transparent.svg');
    expect(html).toContain('/logos/dhikrly-logo-horizontal-on-pine.svg');
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'logos/dhikrly-logo-horizontal-transparent.svg'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'logos/dhikrly-logo-horizontal-on-pine.svg'))).toBe(true);
  });

  it('renders official brand symbols', () => {
    const tileHtml = renderToStaticMarkup(React.createElement(BrandSymbol, { variant: 'tile' }));
    expect(tileHtml).toContain('/symbol/dhikrly-symbol-gold-on-pine.svg');
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'symbol/dhikrly-symbol-gold-on-pine.svg'))).toBe(true);

    const adaptiveHtml = renderToStaticMarkup(React.createElement(BrandSymbol, { variant: 'adaptive' }));
    expect(adaptiveHtml).toContain('/symbol/dhikrly-symbol-pine.svg');
    expect(adaptiveHtml).toContain('/symbol/dhikrly-symbol-gold.svg');
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'symbol/dhikrly-symbol-pine.svg'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'symbol/dhikrly-symbol-gold.svg'))).toBe(true);
  });
});

describe('BrandIcon', () => {
  const icons: BrandIconName[] = [
    'compass',
    'crescent',
    'lamp',
    'mihrab',
    'open-book',
    'prayer-beads',
  ];

  it('renders every official icon SVG from public/icons/', () => {
    for (const name of icons) {
      const html = renderToStaticMarkup(React.createElement(BrandIcon, { name }));
      expect(html).toContain(`/icons/${name}.svg`);
      expect(fs.existsSync(path.join(PUBLIC_DIR, `icons/${name}.svg`))).toBe(true);
    }
  });
});

describe('Public brand assets integrity', () => {
  it('verifies all manifest.json icons exist in public/ and none reference legacy icon paths', () => {
    const manifestRaw = fs.readFileSync(path.join(PUBLIC_DIR, 'manifest.json'), 'utf8');
    const manifest = JSON.parse(manifestRaw) as {
      icons: { src: string }[];
      screenshots?: { src: string }[];
      shortcuts?: { icons?: { src: string }[] }[];
    };

    const allSrcs = [
      ...manifest.icons.map((i) => i.src),
      ...(manifest.screenshots ?? []).map((s) => s.src),
      ...(manifest.shortcuts ?? []).flatMap((s) => (s.icons ?? []).map((i) => i.src)),
    ];

    expect(allSrcs.length).toBeGreaterThan(0);
    for (const src of allSrcs) {
      expect(src).not.toMatch(/^\/icon-\d+\.png$/);
      expect(fs.existsSync(path.join(PUBLIC_DIR, src.replace(/^\//, '')))).toBe(true);
    }
  });

  it('verifies every offlinePackAssets() entry exists in public/', () => {
    const assets = offlinePackAssets();
    expect(assets.length).toBeGreaterThan(0);
    for (const asset of assets) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, asset.replace(/^\//, '')))).toBe(true);
    }
  });
});
