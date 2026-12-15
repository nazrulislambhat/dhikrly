import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReleaseEntry } from './UpdateBanner';
import type { Release } from '@/hooks/useAppUpdate';

describe('ReleaseEntry', () => {
  it('renders correctly when all release fields are present', () => {
    const release: Release = {
      version: '2.4.2',
      date: '2026-10-30',
      title: 'Khushu Batch Completion',
      added: ['Feature A'],
      improved: ['Fix B'],
      removed: ['Old C'],
    };

    const html = renderToStaticMarkup(
      React.createElement(ReleaseEntry, { release, dark: true, isLatest: true })
    );

    expect(html).toContain('v2.4.2');
    expect(html).toContain('Khushu Batch Completion');
    expect(html).toContain('Feature A');
    expect(html).toContain('Fix B');
    expect(html).toContain('Old C');
  });

  it('safely renders when removed, improved, or added are undefined (prevents Cannot read properties of undefined reading length)', () => {
    // Intentionally omit optional array properties as seen in changelog.json versions
    const malformedRelease: Release = {
      version: '2.4.3',
      date: '2026-11-02',
      title: 'Guided Onboarding & Hardening',
      added: ['Onboarding modal'],
      improved: ['Live Jumuah banner'],
      // removed is undefined!
    };

    expect(() => {
      renderToStaticMarkup(
        React.createElement(ReleaseEntry, { release: malformedRelease, dark: false, isLatest: true })
      );
    }).not.toThrow();

    const html = renderToStaticMarkup(
      React.createElement(ReleaseEntry, { release: malformedRelease, dark: false, isLatest: true })
    );

    expect(html).toContain('v2.4.3');
    expect(html).toContain('Guided Onboarding &amp; Hardening');
    expect(html).toContain('Onboarding modal');
    expect(html).toContain('Live Jumuah banner');
  });

  it('safely renders when all array fields are missing', () => {
    const emptyRelease = {
      version: '2.5.0',
      date: '2026-12-01',
      title: 'Minimal Release',
    } as Release;

    expect(() => {
      renderToStaticMarkup(
        React.createElement(ReleaseEntry, { release: emptyRelease, dark: true, isLatest: false })
      );
    }).not.toThrow();
  });
});
