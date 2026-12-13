import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OFFLINE_PACK_STATE,
  OFFLINE_PACK_ROUTES,
  offlinePackUrls,
  progressPercent,
  sanitizeOfflinePackState,
  shouldOfferOfflinePack,
} from './offlinePack';

describe('offline pack', () => {
  it('covers every redesigned screen and only same-origin paths', () => {
    for (const route of ['/today', '/salah', '/adhkar', '/quran', '/tasbeeh', '/qibla', '/halal', '/masjids', '/sunnah', '/settings']) {
      expect(OFFLINE_PACK_ROUTES).toContain(route);
    }
    const urls = offlinePackUrls();
    expect(urls.every((u) => u.startsWith('/'))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain('/sounds/tasbeeh/amber/count-1.wav');
  });

  it('offers the download only once, and only where it can work', () => {
    expect(shouldOfferOfflinePack(DEFAULT_OFFLINE_PACK_STATE, true)).toBe(true);
    expect(shouldOfferOfflinePack(DEFAULT_OFFLINE_PACK_STATE, false)).toBe(false);
    expect(shouldOfferOfflinePack({ ...DEFAULT_OFFLINE_PACK_STATE, status: 'declined' }, true)).toBe(false);
    expect(shouldOfferOfflinePack({ ...DEFAULT_OFFLINE_PACK_STATE, status: 'ready' }, true)).toBe(false);
  });

  it('treats an interrupted download as an error instead of a stuck spinner', () => {
    expect(sanitizeOfflinePackState({ status: 'downloading', saved: 3, total: 9 }).status).toBe('error');
  });

  it('rejects malformed stored state', () => {
    expect(sanitizeOfflinePackState('nope')).toEqual(DEFAULT_OFFLINE_PACK_STATE);
    const s = sanitizeOfflinePackState({ status: 'weird', saved: -4, total: 1.5, failed: [1, '/x'], persisted: 'yes' });
    expect(s).toMatchObject({ status: 'unset', saved: 0, total: 0, failed: ['/x'], persisted: false });
  });

  it('reports progress as a bounded percentage', () => {
    expect(progressPercent({ saved: 0, total: 0 })).toBe(0);
    expect(progressPercent({ saved: 5, total: 20 })).toBe(25);
    expect(progressPercent({ saved: 30, total: 20 })).toBe(100);
  });
});
