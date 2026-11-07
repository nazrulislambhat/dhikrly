import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  saveDayLog,
  getDayLog,
  getAllLogs,
  emptyDay,
  isPrayed,
} from './salahStorage';
import { markLocalEdit } from './localEdits';
import type { DayLog } from '@/types/salah';

class MockStorage {
  private store: Record<string, string> = {};
  getItem(key: string): string | null {
    return this.store[key] ?? null;
  }
  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }
  removeItem(key: string): void {
    delete this.store[key];
  }
  clear(): void {
    this.store = {};
  }
}

describe('Nimaz (Salah) Save & Sync Engine', () => {
  let listeners: Record<string, Array<() => void>> = {};

  beforeEach(() => {
    listeners = {};
    const mockStorage = new MockStorage();
    globalThis.localStorage = mockStorage as unknown as Storage;
    globalThis.window = {
      localStorage: mockStorage as unknown as Storage,
      dispatchEvent: (e: { type: string }) => {
        (listeners[e.type] ?? []).forEach((fn) => fn());
        return true;
      },
      addEventListener: (type: string, fn: () => void) => {
        if (!listeners[type]) listeners[type] = [];
        listeners[type].push(fn);
      },
      removeEventListener: (type: string, fn: () => void) => {
        if (listeners[type]) {
          listeners[type] = listeners[type].filter((cb) => cb !== fn);
        }
      },
    } as unknown as Window & typeof globalThis;
    // @ts-expect-error Mocking global Event
    globalThis.Event = class Event {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    };
    vi.restoreAllMocks();
  });

  it('persists day log to localStorage and dispatches dhikrly:salah-logs-updated', () => {
    const eventSpy = vi.fn();
    window.addEventListener('dhikrly:salah-logs-updated', eventSpy);

    const testDate = '2026-11-02';
    const log: DayLog = {
      ...emptyDay(testDate),
      prayers: {
        fajr: 'prayed',
        dhuhr: 'jamah',
        asr: 'prayed',
        maghrib: 'jamah',
        isha: 'prayed',
      },
    };

    saveDayLog(log);

    // 1. Verify storage persistence
    const saved = getDayLog(testDate);
    expect(saved.prayers.fajr).toBe('prayed');
    expect(saved.prayers.dhuhr).toBe('jamah');
    expect(saved.prayers.maghrib).toBe('jamah');

    // 2. Verify window event dispatched so all insight graphs across the app update
    expect(eventSpy).toHaveBeenCalledTimes(1);

    window.removeEventListener('dhikrly:salah-logs-updated', eventSpy);
  });

  it('correctly tracks prayer fulfillment and markLocalEdit for all 5 daily prayers', () => {
    const testDate = '2026-11-02';
    const log: DayLog = {
      ...emptyDay(testDate),
      prayers: {
        fajr: 'prayed',
        dhuhr: 'jamah',
        asr: 'delayed',
        maghrib: 'missed',
        isha: null,
      },
    };

    saveDayLog(log);

    // Prayers considered fulfilled (performed)
    const prayers = Object.values(log.prayers);
    const fulfilled = prayers.filter(isPrayed);
    expect(fulfilled.length).toBe(3); // fajr, dhuhr, asr (delayed counts as prayed)

    // Mark local edits for sync queue
    markLocalEdit('salah', testDate, 'prayer:fajr');
    markLocalEdit('salah', testDate, 'prayer:dhuhr');
    markLocalEdit('salah', testDate, 'sunnah:fajrPre');

    const all = getAllLogs();
    expect(all[testDate]).toBeDefined();
    expect(all[testDate].prayers.fajr).toBe('prayed');
  });

  it('ensures global insights listener receives notification upon Nimaz save', () => {
    let insightsRefreshed = false;
    const insightsHandler = () => {
      insightsRefreshed = true;
    };

    window.addEventListener('dhikrly:salah-logs-updated', insightsHandler);

    // User hits Save & Sync button on Nimaz page
    saveDayLog({
      ...emptyDay('2026-11-02'),
      prayers: { fajr: 'prayed', dhuhr: 'jamah', asr: 'prayed', maghrib: 'prayed', isha: 'jamah' },
    });

    expect(insightsRefreshed).toBe(true);

    window.removeEventListener('dhikrly:salah-logs-updated', insightsHandler);
  });
});
