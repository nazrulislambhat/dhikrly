import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReleaseEntry, generateRandomUpdateSchedule } from './UpdateBanner';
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

describe('generateRandomUpdateSchedule', () => {
  it('generates strictly increasing non-landmark progress ending at 100%', () => {
    const seeds = [0.05, 0.23, 0.47, 0.68, 0.89, 0.99];
    for (const seed of seeds) {
      let call = 0;
      const schedule = generateRandomUpdateSchedule('2.4.5', () => (seed + call++ * 0.13) % 1);
      expect(schedule.length).toBeGreaterThanOrEqual(5);
      expect(schedule[0].progress).toBeGreaterThan(0);
      expect(schedule[0].progress).toBeLessThan(25);
      expect(schedule[schedule.length - 1].progress).toBe(100);

      for (let i = 0; i < schedule.length - 1; i++) {
        const pct = schedule[i].progress;
        expect(pct).not.toBe(25);
        expect(pct).not.toBe(50);
        expect(pct).not.toBe(75);
        expect(pct).toBeLessThan(schedule[i + 1].progress);
        expect(schedule[i].delayMs).toBeLessThan(schedule[i + 1].delayMs);
      }
    }
  });

  it('produces distinct trajectories across runs rather than a single hardcoded sequence', () => {
    let a = 0.11;
    let b = 0.77;
    const runA = generateRandomUpdateSchedule('2.4.5', () => {
      a = (a * 1.37 + 0.19) % 1;
      return a;
    }).map((s) => s.progress);
    const runB = generateRandomUpdateSchedule('2.4.5', () => {
      b = (b * 1.73 + 0.31) % 1;
      return b;
    }).map((s) => s.progress);

    expect(runA).not.toEqual(runB);
    expect(runA).not.toEqual([15, 40, 75, 95, 100]);
  });
});
