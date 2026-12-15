import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { computeDayScore, normalizeDayLog, emptyDay } from './salahStorage';
import { computeQuranStats } from './quranTracker';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {} }),
  usePathname: () => '/insights',
  useSearchParams: () => new URLSearchParams(),
}));

describe('Insights and Salah robustness', () => {
  it('safely handles missing or corrupt prayers in computeDayScore', () => {
    expect(computeDayScore(undefined)).toBe(0);
    expect(computeDayScore(null)).toBe(0);
    expect(computeDayScore({} as any)).toBe(0);
    expect(computeDayScore({ date: '2026-10-29', prayers: null as any } as any)).toBe(0);
    expect(computeDayScore({ date: '2026-10-29', prayers: undefined as any } as any)).toBe(0);

    const validDay = emptyDay('2026-10-29');
    validDay.prayers.fajr = 'prayed';
    validDay.prayers.dhuhr = 'jamah';
    expect(computeDayScore(validDay)).toBe(2 / 5);
  });

  it('normalizes partial or corrupted DayLog entries', () => {
    const normalized = normalizeDayLog({ date: '2026-10-28' } as any, '2026-10-28');
    expect(normalized.date).toBe('2026-10-28');
    expect(normalized.prayers).toBeDefined();
    expect(normalized.prayers.fajr).toBeNull();
    expect(normalized.sunnah).toBeDefined();
    expect(normalized.tahajjud).toBeDefined();
  });

  it('safely handles missing or invalid arrays in computeQuranStats', () => {
    const stats = computeQuranStats({
      completedSurahs: undefined as any,
      logs: undefined as any,
      updatedAt: '',
    });
    expect(stats.completedSurahsCount).toBe(0);
    expect(stats.dailyTrend.length).toBeGreaterThan(0);
  });

  it('renders InsightsPage with corrupt or realistic localStorage without throwing', async () => {
    const store: Record<string, string> = {
      salah_log_v1: JSON.stringify({
        '2026-10-28': {
          date: '2026-10-28',
        },
      }),
    };

    (global as any).window = {
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
      localStorage: {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, val: string) => { store[key] = val; },
        removeItem: (key: string) => { delete store[key]; },
      },
      location: { origin: 'http://localhost:3000' },
    };
    (global as any).localStorage = (global.window as any).localStorage;
    // A window implies the frame-timing globals browser libraries read on import.
    (global as any).requestAnimationFrame = (cb: () => void) => setTimeout(cb, 0);
    (global as any).cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
    (global as any).document = {
      documentElement: {
        classList: {
          toggle: () => {},
        },
      },
    };

    const { InsightsView } = await import('@/components/insights/InsightsView');
    const html = ReactDOMServer.renderToString(React.createElement(InsightsView));
    expect(html).toContain('>Insights<');
  }, 15000);

  it('renders Salah Analytics tab (prayers tab) cleanly with BarChart and metrics', async () => {
    const { InsightsView } = await import('@/components/insights/InsightsView');
    const html = ReactDOMServer.renderToString(React.createElement(InsightsView as any, { initialTab: 'prayers' }));
    expect(html).toContain('Prayer-by-Prayer Fulfillment');
    expect(html).toContain('Personalized Spiritual Guidance');
  });

  it('renders Quran Tracker tab cleanly with BarChart and grid', async () => {
    const { InsightsView } = await import('@/components/insights/InsightsView');
    const html = ReactDOMServer.renderToString(React.createElement(InsightsView as any, { initialTab: 'quran' }));
    expect(html).toContain('Qur’an Journey &amp; Reading Tracker');
    expect(html).toContain('Daily Ayahs Read');
  });

  it('renders Milestones tab cleanly', async () => {
    const { InsightsView } = await import('@/components/insights/InsightsView');
    const html = ReactDOMServer.renderToString(React.createElement(InsightsView as any, { initialTab: 'milestones' }));
    expect(html).toContain('Spiritual Milestones &amp; Badges');
  });

  it('renders 10k Istighfar Sanctuary tab cleanly with Tasbeeh dial and milestones', async () => {
    const { InsightsView } = await import('@/components/insights/InsightsView');
    const html = ReactDOMServer.renderToString(React.createElement(InsightsView as any, { initialTab: 'istighfar' }));
    expect(html).toContain('10,000 Istighfār Spiritual Insights');
    expect(html).toContain('Interactive Tasbīḥ Counter');
    expect(html).toContain('10,000 Spiritual Milestone Roadmap');
    expect(html).toContain('Authenticated Scriptural Virtues of Istighfār');
  });
});
