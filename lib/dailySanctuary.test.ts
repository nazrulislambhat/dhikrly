import { describe, it, expect } from 'vitest';
import {
  getEffectiveLocation,
  getDailyQuranVerse,
  getDailyAdhkarDua,
  getClosestMasjid,
  CURATED_QURAN_VERSES,
  CURATED_DAILY_ADHKAR,
} from './dailySanctuary';

describe('dailySanctuary', () => {
  it('returns valid effective location with coordinates and timezone', () => {
    const loc = getEffectiveLocation();
    expect(loc).toBeDefined();
    expect(typeof loc.lat).toBe('number');
    expect(typeof loc.lng).toBe('number');
    expect(typeof loc.city).toBe('string');
    expect(typeof loc.country).toBe('string');
    expect(typeof loc.timezone).toBe('string');
  });

  it('returns daily Quran verses deterministically and supports offset shuffling', () => {
    const v1 = getDailyQuranVerse(new Date('2026-11-07T12:00:00Z'), 0);
    const v2 = getDailyQuranVerse(new Date('2026-11-07T12:00:00Z'), 0);
    const vNext = getDailyQuranVerse(new Date('2026-11-07T12:00:00Z'), 1);

    expect(v1.surahName).toBe(v2.surahName);
    expect(v1.arabic).toBe(v2.arabic);
    expect(v1.reflection).toBeDefined();

    // Shuffled verse should be different unless array length is 1
    if (CURATED_QURAN_VERSES.length > 1) {
      expect(vNext.reference).not.toBe(v1.reference);
    }
  });

  it('returns daily Adhkar & Duas deterministically and supports offset shuffling', () => {
    const d1 = getDailyAdhkarDua(new Date('2026-11-07T12:00:00Z'), 0);
    const d2 = getDailyAdhkarDua(new Date('2026-11-07T12:00:00Z'), 0);
    const dNext = getDailyAdhkarDua(new Date('2026-11-07T12:00:00Z'), 1);

    expect(d1.id).toBe(d2.id);
    expect(d1.title).toBe(d2.title);
    expect(d1.arabic).toBeDefined();
    expect(d1.defaultCount).toBeGreaterThan(0);

    if (CURATED_DAILY_ADHKAR.length > 1) {
      expect(dNext.id).not.toBe(d1.id);
    }
  });

  it('generates closest masjid information', () => {
    const loc = {
      city: 'Srinagar',
      country: 'Kashmir',
      lat: 34.0837,
      lng: 74.7973,
      timezone: 'Asia/Kolkata',
    };

    const masjid = getClosestMasjid(loc);
    expect(masjid).toBeDefined();
    expect(masjid.name).toContain('Srinagar');
    expect(masjid.distance).toBeDefined();
    expect(masjid.timings).toBeDefined();
  });
});

