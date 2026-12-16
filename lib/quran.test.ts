import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QURAN_SETTINGS,
  getSurahStartPage,
  SURAH_START_PAGES,
} from './quran';

describe('quran helpers & defaults', () => {
  it('defaults to continuous recitation with inline transliteration, dual translations, and configurable sizes', () => {
    expect(DEFAULT_QURAN_SETTINGS.playbackMode).toBe('surah');
    expect(DEFAULT_QURAN_SETTINGS.autoPlayNext).toBe(true);
    expect(DEFAULT_QURAN_SETTINGS.showTranslation).toBe(true);
    expect(DEFAULT_QURAN_SETTINGS.showDualTranslation).toBe(true);
    expect(DEFAULT_QURAN_SETTINGS.showTransliteration).toBe(true);
    expect(DEFAULT_QURAN_SETTINGS.translationFontSize).toBe(15);
    expect(DEFAULT_QURAN_SETTINGS.transliterationFontSize).toBe(13);
  });

  it('maps all 114 surahs monotonically across Mushaf pages 1 to 604', () => {
    expect(SURAH_START_PAGES).toHaveLength(114);
    for (let i = 0; i < SURAH_START_PAGES.length; i += 1) {
      const page = SURAH_START_PAGES[i];
      expect(page).toBeGreaterThanOrEqual(1);
      expect(page).toBeLessThanOrEqual(604);
      if (i > 0) {
        expect(page).toBeGreaterThanOrEqual(SURAH_START_PAGES[i - 1]);
      }
    }
    expect(getSurahStartPage(1)).toBe(1);
    expect(getSurahStartPage(2)).toBe(2);
    expect(getSurahStartPage(36)).toBe(440);
    expect(getSurahStartPage(112)).toBe(604);
    expect(getSurahStartPage(114)).toBe(604);
  });

  it('falls back to page 1 for invalid surah numbers', () => {
    expect(getSurahStartPage(0)).toBe(1);
    expect(getSurahStartPage(115)).toBe(1);
    expect(getSurahStartPage(Number.NaN)).toBe(1);
  });
});
