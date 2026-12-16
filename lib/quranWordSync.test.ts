import { describe, expect, it } from 'vitest';
import {
  alignDisplayWordToWbw,
  computeSyncedWordIndex,
  normalizeArabicToken,
  tokenizeArabicWords,
  type NormalizedWordSegment,
} from './quranWordSync';
import type { QuranWord } from './quranWbw';

describe('tokenizeArabicWords', () => {
  it('merges standalone waqf/pause marks into the preceding word rather than creating orphan tokens', () => {
    const tokens = tokenizeArabicWords('ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ ۝٢');
    expect(tokens).toEqual([
      'ذَٰلِكَ',
      'ٱلْكِتَٰبُ',
      'لَا',
      'رَيْبَ ۛ',
      'فِيهِ ۛ',
      'هُدًى',
      'لِّلْمُتَّقِينَ',
    ]);
  });
});

describe('alignDisplayWordToWbw', () => {
  it('matches clicked Indopak words accurately even when compound words shift indices', () => {
    // Displayed Indopak splits "يَا" and "أَيُّهَا" into 2 tokens, whereas Quran.com WBW combines "يَـٰٓأَيُّهَا" into 1 token
    const displayWords = tokenizeArabicWords('يَا أَيُّهَا النَّاسُ اعْبُدُوا رَبَّكُمُ');
    const wbwWords: QuranWord[] = [
      { id: 1, position: 1, text: 'يَـٰٓأَيُّهَا', charType: 'word', translation: 'O you' },
      { id: 2, position: 2, text: 'ٱلنَّاسُ', charType: 'word', translation: 'mankind' },
      { id: 3, position: 3, text: 'ٱعْبُدُوا۟', charType: 'word', translation: 'worship' },
      { id: 4, position: 4, text: 'رَبَّكُمُ', charType: 'word', translation: 'your Lord' },
      { id: 5, position: 5, text: '٢١', charType: 'end' },
    ];

    // Index 2 on screen is "النَّاسُ" (shifted from index 1 in WBW!), index 3 is "اعْبُدُوا"
    expect(alignDisplayWordToWbw(displayWords, 2, wbwWords).word?.translation).toBe('mankind');
    expect(alignDisplayWordToWbw(displayWords, 3, wbwWords).word?.translation).toBe('worship');
    expect(alignDisplayWordToWbw(displayWords, 4, wbwWords).word?.translation).toBe('your Lord');
  });

  it('picks the correct occurrence when the same word appears twice in an ayah', () => {
    const displayWords = tokenizeArabicWords('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ اللَّهِ');
    const wbwWords: QuranWord[] = [
      { id: 1, position: 1, text: 'بِسْمِ', charType: 'word', translation: 'In name' },
      { id: 2, position: 2, text: 'ٱللَّهِ', charType: 'word', translation: 'Allah first' },
      { id: 3, position: 3, text: 'ٱلرَّحْمَـٰنِ', charType: 'word', translation: 'Most Gracious' },
      { id: 4, position: 4, text: 'ٱلرَّحِيمِ', charType: 'word', translation: 'Most Merciful' },
      { id: 5, position: 5, text: 'ٱللَّهِ', charType: 'word', translation: 'Allah second' },
    ];

    expect(alignDisplayWordToWbw(displayWords, 1, wbwWords).word?.translation).toBe('Allah first');
    expect(alignDisplayWordToWbw(displayWords, 4, wbwWords).word?.translation).toBe('Allah second');
  });

  it('normalizes hamza/alif/indopak characters reliably', () => {
    expect(normalizeArabicToken('إِنَّآ')).toBe('انا');
    expect(normalizeArabicToken('ٱلصَّلَوٰةَ')).toBe('الصلوة'.replace('ة', 'ه'));
  });
});

describe('computeSyncedWordIndex', () => {
  it('follows real reciter segment ratios with lookahead compensation so highlighting does not lag', () => {
    const arabicWords = ['بِسْمِ', 'ٱللَّهِ', 'ٱلرَّحْمَـٰنِ', 'ٱلرَّحِيمِ'];
    const segments: NormalizedWordSegment[] = [
      [1, 0, 0.1],
      [2, 0.1, 0.25],
      [3, 0.25, 0.45],
      [4, 0.45, 0.96],
    ];
    // At 1.4s in a 6s file -> ratio with +150ms lookahead = 1.55 / 6 = 0.258 -> segment 3 (index 2)
    const idx = computeSyncedWordIndex({
      currentTimeSec: 1.4,
      durationSec: 6.0,
      playbackRate: 1,
      arabicWords,
      segments,
    });
    expect(idx).toBe(2);
  });

  it('completes word progression before trailing MP3 reverb tail in fallback acoustic mode', () => {
    const arabicWords = ['إِنَّا', 'أَعْطَيْنَاكَ', 'الْكَوْثَرَ'];
    // Near 88% of total MP3 duration (inside trailing reverb tail) should highlight final word, not fall behind
    const idx = computeSyncedWordIndex({
      currentTimeSec: 3.52,
      durationSec: 4.0,
      arabicWords,
    });
    expect(idx).toBe(2);
  });
});
