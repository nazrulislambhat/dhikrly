import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useQuranVoiceRecognition } from './useQuranVoiceRecognition';
import { evaluateRecitation } from '@/lib/arabicNormalizer';

describe('useQuranVoiceRecognition and Arabic Recitation Evaluator', () => {
  it('correctly matches Al-Ikhlas Ayah 1', () => {
    const target = 'قُلْ هُوَ اللَّهُ أَحَدٌ';
    const spoken = 'قل هو الله احد';
    const res = evaluateRecitation(spoken, target, 0.75);

    expect(res.isMatch).toBe(true);
    expect(res.matchedWordsCount).toBe(4);
    expect(res.totalWordsCount).toBe(4);
    expect(res.accuracy).toBe(1);
  });

  it('tolerates small pronunciation variance in Ayah recitation', () => {
    const target = 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ';
    // User recites without explicit Waw separation
    const spoken = 'اياك نعبد اياك نستعين';
    const res = evaluateRecitation(spoken, target, 0.7);

    expect(res.isMatch).toBe(true);
    expect(res.matchedWordsCount).toBeGreaterThanOrEqual(3);
    expect(res.accuracy).toBeGreaterThanOrEqual(0.75);
  });

  it('rejects completely inaccurate speech', () => {
    const target = 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ';
    const spoken = 'الحمد لله رب العالمين';
    const res = evaluateRecitation(spoken, target, 0.7);

    expect(res.isMatch).toBe(false);
    expect(res.accuracy).toBeLessThan(0.3);
  });
});
