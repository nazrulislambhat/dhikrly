/**
 * Arabic Text Normalization & Recitation Evaluation Engine
 * Designed for AI Quran Hifdh Recitation Coach & Voice Alignment.
 */

/**
 * Normalizes Arabic text for Quran recitation comparison:
 * 1. Strips all Harakat / Tashkeel (diacritics: Fathah, Dammah, Kasrah, Sukoon, Shaddah, Tanween).
 * 2. Strips Quranic pause / stop marks (Waqf signs: ۚ, ۖ, ۗ, ۘ, ۙ, ۜ, etc.).
 * 3. Normalizes different shapes of Alif (أ, إ, آ, ٱ -> ا).
 * 4. Normalizes Ta Marbuta (ة -> ه) and Alif Maqsura (ى -> ي).
 * 5. Removes Tatweel / Kashida (ـ) and non-Arabic punctuation.
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';

  return (
    text
      // Remove Quranic annotation signs & waqf markers (U+06D6 to U+06ED)
      .replace(/[\u06D6-\u06ED]/g, '')
      // Remove Harakat (Tashkeel: U+064B to U+065F)
      .replace(/[\u064B-\u065F]/g, '')
      // Remove Tatweel (Kashida)
      .replace(/\u0640/g, '')
      // Handle Uthmani orthography: وٰ and ىٰ become ا (e.g. الصلاة, الزكاة)
      .replace(/[وى]\u0670/g, 'ا')
      // Normalize الرحمن specifically (standard modern Arabic spelling)
      .replace(/رحم\u0670ن/g, 'رحمن')
      // Dagger Alif (Alif Khanjariyah) represents phonetic Alif (e.g. مالك, العالمين)
      .replace(/\u0670/g, 'ا')
      // Normalize Alifs
      .replace(/[أإآٱ]/g, 'ا')
      // Normalize Ta Marbuta to Ha
      .replace(/ة/g, 'ه')
      // Normalize Alif Maqsura to Ya
      .replace(/ى/g, 'ي')
      // Remove non-Arabic punctuation, numbers, and extra symbols
      .replace(/[^\u0621-\u064A\s]/g, '')
      // Collapse multiple whitespaces
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export interface RecitationMatchResult {
  isMatch: boolean;
  accuracy: number; // 0 to 1
  matchedWordsCount: number;
  totalWordsCount: number;
  wordMatches: boolean[]; // whether each word in the target verse was matched
  recognizedWords: string[];
}

/**
 * Compares recognized spoken Arabic words against target Quran verse text.
 */
export function evaluateRecitation(
  recognizedText: string,
  targetVerseArabic: string,
  matchThreshold = 0.7
): RecitationMatchResult {
  const normTarget = normalizeArabic(targetVerseArabic);
  const normSpoken = normalizeArabic(recognizedText);

  const targetWords = normTarget.split(/\s+/).filter(Boolean);
  const spokenWords = normSpoken.split(/\s+/).filter(Boolean);

  if (targetWords.length === 0) {
    return {
      isMatch: true,
      accuracy: 1,
      matchedWordsCount: 0,
      totalWordsCount: 0,
      wordMatches: [],
      recognizedWords: spokenWords,
    };
  }

  const wordMatches = new Array<boolean>(targetWords.length).fill(false);
  let matchedCount = 0;
  let spokenIdx = 0;

  for (let i = 0; i < targetWords.length; i++) {
    const targetWord = targetWords[i];
    let found = false;

    // Sequential search with a look-ahead window of 4 words
    for (let j = spokenIdx; j < Math.min(spokenWords.length, spokenIdx + 4); j++) {
      if (isWordSimilar(targetWord, spokenWords[j])) {
        wordMatches[i] = true;
        matchedCount++;
        spokenIdx = j + 1;
        found = true;
        break;
      }
    }

    // Fallback: check if the target word is present anywhere in spoken words
    if (!found) {
      const looseIdx = spokenWords.findIndex(
        (spk, idx) => idx >= spokenIdx && isWordSimilar(targetWord, spk)
      );
      if (looseIdx >= 0) {
        wordMatches[i] = true;
        matchedCount++;
        spokenIdx = looseIdx + 1;
      }
    }
  }

  const accuracy = targetWords.length > 0 ? matchedCount / targetWords.length : 1;
  const isMatch = accuracy >= matchThreshold;

  return {
    isMatch,
    accuracy: Math.round(accuracy * 100) / 100,
    matchedWordsCount: matchedCount,
    totalWordsCount: targetWords.length,
    wordMatches,
    recognizedWords: spokenWords,
  };
}

/**
 * Fuzzy similarity between two Arabic words.
 * Handles conjunctions (Waw/Fa), minor speech slips, and single-letter variance.
 */
export function isWordSimilar(w1: string, w2: string): boolean {
  if (w1 === w2) return true;
  if (!w1 || !w2) return false;

  // Handle attached Waw (و) or Fa (ف) conjunction prefixes
  if (w1.length > 2 && w2.length > 2) {
    if (w1.startsWith('و') && w1.slice(1) === w2) return true;
    if (w2.startsWith('و') && w2.slice(1) === w1) return true;
    if (w1.startsWith('ف') && w1.slice(1) === w2) return true;
    if (w2.startsWith('ف') && w2.slice(1) === w1) return true;
  }

  // Handle Hamza variations (e.g. شئ vs شيء)
  if (Math.abs(w1.length - w2.length) > 1) return false;

  let diff = 0;
  let i = 0;
  let j = 0;
  while (i < w1.length && j < w2.length) {
    if (w1[i] !== w2[j]) {
      diff++;
      if (diff > 1) return false;
      if (w1.length > w2.length) i++;
      else if (w2.length > w1.length) j++;
      else {
        i++;
        j++;
      }
    } else {
      i++;
      j++;
    }
  }

  return true;
}
