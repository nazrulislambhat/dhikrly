import type { QuranWord } from '@/lib/quranWbw';

// [wordPosition1Based, startRatio (0..1), endRatio (0..1)]
export type NormalizedWordSegment = [number, number, number];

// Standalone Quranic stop/waqf/sajdah marks that sometimes follow whitespace in Indopak/Uthmani
const STANDALONE_WAQF_RE = /^[\u0615-\u061E\u06D6-\u06ED\u06DE\u06E9ۘۖۗۙۚۛۜ۔۞۩]+$/u;
const VERSE_END_TOKEN_RE = /^[۝۞﴿﴾\d٠-٩۰-۹\s]+$/u;

/**
 * Splits Quranic Arabic verse text into clickable spoken words, attaching
 * standalone waqf/stop signs to the preceding word rather than creating orphan tokens.
 */
export function tokenizeArabicWords(text: string): string[] {
  const raw = text.trim().split(/\s+/).filter(Boolean);
  const words: string[] = [];

  for (const tok of raw) {
    if (VERSE_END_TOKEN_RE.test(tok)) continue;
    if (STANDALONE_WAQF_RE.test(tok)) {
      if (words.length > 0) {
        words[words.length - 1] = `${words[words.length - 1]} ${tok}`;
      }
      continue;
    }
    words.push(tok);
  }

  return words.length > 0 ? words : raw;
}

/**
 * Normalizes Uthmani & Indopak Arabic tokens into comparable consonant/vowel skeletons
 * so clicking any word on screen maps accurately to its Quran.com WBW entry.
 */
export function normalizeArabicToken(token: string): string {
  return token
    .normalize('NFC')
    // Strip harakat, dagger alef, sukun, shadda, maddah, rub-el-hizb, sajdah, waqf marks, tatweel
    .replace(/[\u0610-\u061E\u064B-\u065F\u0670\u06D6-\u06ED\u06DE\u06E9\u0640\u06E5\u06E6]/gu, '')
    // Normalize alef & hamza carriers
    .replace(/[ٱأإآٲ]/gu, 'ا')
    // Normalize ya variants (Indopak Farsi yeh / alef maqsura / ya hamza)
    .replace(/[ىئيی]/gu, 'ي')
    // Normalize ta marbuta / heh
    .replace(/[ةۀ]/gu, 'ه')
    .replace(/ؤ/gu, 'و')
    .replace(/ک/gu, 'ك')
    // Keep only basic Arabic letters
    .replace(/[^\u0621-\u064A]/gu, '');
}

function bigramSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length === 1 || b.length === 1) {
    return a.includes(b) || b.includes(a) ? 0.6 : 0;
  }
  const bigramsA = new Set<string>();
  for (let i = 0; i < a.length - 1; i++) bigramsA.add(a.slice(i, i + 2));
  let hits = 0;
  const total = a.length - 1 + (b.length - 1);
  for (let i = 0; i < b.length - 1; i++) {
    if (bigramsA.has(b.slice(i, i + 2))) hits++;
  }
  return (2 * hits) / total;
}

/**
 * Aligns a clicked/displayed Arabic token index to the exact Quran.com spoken QuranWord entry.
 */
export function alignDisplayWordToWbw(
  displayWords: string[],
  displayIndex: number,
  wbwWords: QuranWord[],
): { word: QuranWord | null; spokenIndex: number } {
  const spoken = wbwWords.filter((w) => w.charType !== 'end' && normalizeArabicToken(w.text).length > 0);
  if (spoken.length === 0) {
    const fallback = wbwWords[displayIndex] ?? wbwWords[0] ?? null;
    return { word: fallback, spokenIndex: 0 };
  }

  const maxDisp = Math.max(1, displayWords.length - 1);
  const maxSpoken = Math.max(0, spoken.length - 1);
  const expectedIdx =
    displayWords.length <= 1
      ? 0
      : Math.min(maxSpoken, Math.round((displayIndex / maxDisp) * maxSpoken));

  const targetNorm = normalizeArabicToken(displayWords[displayIndex] ?? '');
  if (!targetNorm) {
    return { word: spoken[expectedIdx] ?? spoken[0], spokenIndex: expectedIdx };
  }

  // Compound context (e.g. Indopak "يا" + "أيها" vs Uthmani single token "يأيها")
  const combinedNext =
    displayIndex + 1 < displayWords.length
      ? normalizeArabicToken(`${displayWords[displayIndex]}${displayWords[displayIndex + 1]}`)
      : '';
  const combinedPrev =
    displayIndex - 1 >= 0
      ? normalizeArabicToken(`${displayWords[displayIndex - 1]}${displayWords[displayIndex]}`)
      : '';

  let bestIdx = expectedIdx;
  let bestScore = -Infinity;

  for (let i = 0; i < spoken.length; i++) {
    const dist = Math.abs(i - expectedIdx);
    // Do not jump way across the verse when searching identical words unless nothing near matches
    const candNorm = normalizeArabicToken(spoken[i].text);
    let matchScore = 0;

    if (candNorm === targetNorm) {
      matchScore = 100;
    } else if (
      (combinedNext && candNorm === combinedNext) ||
      (combinedPrev && candNorm === combinedPrev) ||
      (candNorm.length >= 2 && targetNorm.length >= 2 && (candNorm.includes(targetNorm) || targetNorm.includes(candNorm)))
    ) {
      matchScore = 70 * Math.min(candNorm.length, targetNorm.length) / Math.max(candNorm.length, targetNorm.length);
    } else {
      matchScore = bigramSimilarity(targetNorm, candNorm) * 55;
    }

    // Penalize positional drift so repeated words ("Allah") match the exact occurrence clicked
    const totalScore = matchScore - dist * 5.5;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestIdx = i;
    }
  }

  // Require at least modest lexical similarity; otherwise trust scaled expectedIdx
  if (bestScore < 12) {
    return { word: spoken[expectedIdx] ?? spoken[0], spokenIndex: expectedIdx };
  }

  return { word: spoken[bestIdx], spokenIndex: bestIdx };
}

/**
 * Maps a 1-based Quran.com WBW position to our displayed tokenized array index.
 */
export function mapWbwPositionToDisplayIndex(
  wordPos1Based: number,
  displayWords: string[],
  wbwWords?: QuranWord[],
): number {
  if (displayWords.length === 0) return 0;
  if (wbwWords && wbwWords.length > 0) {
    const targetWord =
      wbwWords.find((w) => w.position === wordPos1Based) ??
      wbwWords[wordPos1Based - 1];
    if (targetWord) {
      const targetNorm = normalizeArabicToken(targetWord.text);
      const expected = Math.min(
        displayWords.length - 1,
        Math.max(
          0,
          Math.round(
            ((wordPos1Based - 1) / Math.max(1, wbwWords.filter((w) => w.charType !== 'end').length - 1)) *
              Math.max(0, displayWords.length - 1),
          ),
        ),
      );
      let bestIdx = expected;
      let bestScore = -Infinity;
      for (let i = 0; i < displayWords.length; i++) {
        const candNorm = normalizeArabicToken(displayWords[i]);
        const sim = candNorm === targetNorm ? 100 : bigramSimilarity(targetNorm, candNorm) * 60;
        const score = sim - Math.abs(i - expected) * 6;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      if (bestScore >= 18) return bestIdx;
    }
  }

  const ratio = Math.max(0, wordPos1Based - 1) / Math.max(1, (wbwWords?.filter((w) => w.charType !== 'end').length ?? displayWords.length) - 1);
  return Math.min(displayWords.length - 1, Math.max(0, Math.round(ratio * (displayWords.length - 1))));
}

/**
 * Estimates Tajwid acoustic duration weights per Arabic word (accounts for Maddah, long vowels, and Shadda).
 */
export function getArabicWordAcousticWeights(words: string[]): number[] {
  return words.map((raw) => {
    const clean = normalizeArabicToken(raw);
    const letterCount = Math.max(1, Array.from(clean).length);
    const maddahCount = (raw.match(/[\u0653\u0670]/gu) ?? []).length;
    const shaddaCount = (raw.match(/\u0651/gu) ?? []).length;
    const longVowelCount = (clean.match(/[اوي]/gu) ?? []).length;
    return letterCount + maddahCount * 2.4 + shaddaCount * 0.9 + longVowelCount * 0.7;
  });
}

/**
 * Computes the highlighted display word index at the current audio playback timestamp.
 * Uses real Quran.com verse segments with forward lookahead when available, and a
 * reverb-trimmed, Tajwid-weighted acoustic curve otherwise so highlighting stays in time.
 */
export function computeSyncedWordIndex({
  currentTimeSec,
  durationSec,
  playbackRate = 1,
  arabicWords,
  segments,
  wbwWords,
}: {
  currentTimeSec: number;
  durationSec: number;
  playbackRate?: number;
  arabicWords: string[];
  segments?: NormalizedWordSegment[];
  wbwWords?: QuranWord[];
}): number {
  if (arabicWords.length === 0) return 0;
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;

  // Compensate HTMLAudio currentTime decode buffer + React paint latency (~150ms scaled)
  const lookaheadSec = 0.15 * Math.max(0.75, Math.min(1.5, playbackRate));
  const targetTime = currentTimeSec + lookaheadSec;

  if (segments && segments.length > 0) {
    const ratio = Math.min(0.999, Math.max(0, targetTime / durationSec));
    // Find segment containing target ratio, or the latest segment whose startRatio <= ratio
    let activePos: number | null = null;
    for (const seg of segments) {
      const [wordPos, startR, endR] = seg;
      if (ratio >= startR && ratio <= endR) {
        activePos = wordPos;
        break;
      }
      if (ratio >= startR) {
        activePos = wordPos;
      }
    }
    if (activePos !== null) {
      return mapWbwPositionToDisplayIndex(activePos, arabicWords, wbwWords);
    }
    return mapWbwPositionToDisplayIndex(segments[0][0], arabicWords, wbwWords);
  }

  // Fallback acoustic model: exclude brief lead-in breath and typical trailing reverb silence
  const leadIn = Math.min(0.14, durationSec * 0.03);
  const tailSilence = Math.min(0.85, durationSec * 0.14);
  const activeSpan = Math.max(0.35, durationSec - leadIn - tailSilence);
  const effectiveElapsed = Math.max(0, targetTime - leadIn);
  const progress = Math.min(0.9999, effectiveElapsed / activeSpan);

  const weights = getArabicWordAcousticWeights(arabicWords);
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const elapsedWeight = progress * totalWeight;
  let accumulated = 0;
  const idx = weights.findIndex((w) => {
    accumulated += w;
    return elapsedWeight < accumulated;
  });

  return idx < 0 ? arabicWords.length - 1 : idx;
}
