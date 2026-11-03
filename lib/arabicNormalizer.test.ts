import { describe, it, expect } from 'vitest';
import {
  normalizeArabic,
  evaluateRecitation,
  isWordSimilar,
} from './arabicNormalizer';

describe('arabicNormalizer', () => {
  it('strips harakat and diacritics cleanly from Uthmani text', () => {
    // Bismillah with full Tashkeel and Madd
    const input = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
    const result = normalizeArabic(input);
    expect(result).toBe('بسم الله الرحمن الرحيم');
  });

  it('normalizes Al-Fatihah Ayah 2 with Waqf marks', () => {
    const input = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ ۝٢';
    const result = normalizeArabic(input);
    expect(result).toBe('الحمد لله رب العالمين');
  });

  it('normalizes variations of Alif and Ta Marbuta', () => {
    expect(normalizeArabic('إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ')).toBe(
      'اياك نعبد واياك نستعين'
    );
    expect(normalizeArabic('الصَّلَاةُ')).toBe('الصلاه');
    expect(normalizeArabic('هُدًى لِّلْمُتَّقِينَ')).toBe('هدي للمتقين');
  });

  it('correctly evaluates 100% accurate Quran recitation', () => {
    const target = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
    const spoken = 'بسم الله الرحمن الرحيم';

    const evalResult = evaluateRecitation(spoken, target);
    expect(evalResult.isMatch).toBe(true);
    expect(evalResult.accuracy).toBe(1);
    expect(evalResult.matchedWordsCount).toBe(4);
    expect(evalResult.totalWordsCount).toBe(4);
    expect(evalResult.wordMatches.every(Boolean)).toBe(true);
  });

  it('evaluates recitation with acceptable accuracy when minor words slip', () => {
    const target = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ';
    // User recited 3 out of 4 words
    const spoken = 'الحمد لله رب';

    const evalResult = evaluateRecitation(spoken, target, 0.7);
    expect(evalResult.matchedWordsCount).toBe(3);
    expect(evalResult.totalWordsCount).toBe(4);
    expect(evalResult.accuracy).toBe(0.75);
    expect(evalResult.isMatch).toBe(true);
  });

  it('rejects recitation when accuracy falls below threshold', () => {
    const target = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ';
    // User only said 1 word
    const spoken = 'قل';

    const evalResult = evaluateRecitation(spoken, target, 0.7);
    expect(evalResult.isMatch).toBe(false);
    expect(evalResult.matchedWordsCount).toBe(1);
    expect(evalResult.accuracy).toBeLessThan(0.7);
  });

  it('handles word similarity with Waw / Fa conjunctions', () => {
    expect(isWordSimilar('اياك', 'واياك')).toBe(true);
    expect(isWordSimilar('واياك', 'اياك')).toBe(true);
    expect(isWordSimilar('الحمد', 'الحمد')).toBe(true);
    expect(isWordSimilar('نعبد', 'نستعين')).toBe(false);
  });
});
