import { getOfflineVerseWords } from '@/lib/offline/storage';
import { speakArabicText } from '@/lib/duaAudio';

export interface QuranWord {
  id: number;
  position: number;
  text: string;
  transliteration?: string;
  translation?: string;
  audioUrl?: string;
  charType: 'word' | 'end';
}

interface RawQuranWordApi {
  id: number;
  position: number;
  text_uthmani?: string;
  text?: string;
  transliteration?: { text?: string };
  translation?: { text?: string };
  audio_url?: string;
  char_type_name?: string;
}

const wbwCache = new Map<string, QuranWord[]>();

export async function fetchVerseWords(
  surahNumber: number,
  ayahNumber: number,
): Promise<QuranWord[]> {
  const cacheKey = `${surahNumber}:${ayahNumber}`;
  if (wbwCache.has(cacheKey)) {
    return wbwCache.get(cacheKey)!;
  }

  // 1. Check Offline IndexedDB Surah Package first (100% offline capable)
  try {
    const idbWords = await getOfflineVerseWords(surahNumber, ayahNumber);
    if (idbWords && idbWords.length > 0) {
      wbwCache.set(cacheKey, idbWords);
      return idbWords;
    }
  } catch {
    // ignore IDB read failure
  }

  // 2. Check localStorage cache
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(`dhikrly_wbw_${cacheKey}`);
      if (stored) {
        const parsed = JSON.parse(stored) as QuranWord[];
        wbwCache.set(cacheKey, parsed);
        return parsed;
      }
    } catch {
      // ignore
    }
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/verses/by_key/${surahNumber}:${ayahNumber}?words=true&word_fields=text_uthmani,translation,transliteration,audio_url`,
      { headers: { Accept: 'application/json' } },
    );

    if (!res.ok) throw new Error(`WBW request failed: ${res.status}`);
    const data = (await res.json()) as { verse?: { words?: RawQuranWordApi[] } };
    const rawWords = data?.verse?.words || [];

    const words: QuranWord[] = rawWords.map((w) => ({
      id: w.id,
      position: w.position,
      text: w.text_uthmani || w.text || '',
      transliteration: w.transliteration?.text || '',
      translation: w.translation?.text || '',
      audioUrl: w.audio_url ? `https://audio.qurancdn.com/${w.audio_url}` : undefined,
      charType: w.char_type_name === 'end' ? 'end' : 'word',
    }));

    if (words.length > 0) {
      wbwCache.set(cacheKey, words);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(`dhikrly_wbw_${cacheKey}`, JSON.stringify(words));
        } catch {
          // ignore
        }
      }
    }

    return words;
  } catch (error) {
    console.warn(`Could not load WBW data for ${surahNumber}:${ayahNumber}:`, error);
    return [];
  }
}

let activeWordAudio: HTMLAudioElement | null = null;

export function playWordAudio(audioUrl?: string, wordText?: string): void {
  if (!audioUrl) {
    // Fallback to speech synthesis using male reciter voice
    if (wordText) {
      speakArabicText(wordText);
    }
    return;
  }

  if (activeWordAudio) {
    activeWordAudio.pause();
    activeWordAudio = null;
  }

  const audio = new Audio(audioUrl);
  activeWordAudio = audio;
  audio.play().catch(() => {
    if (wordText) {
      speakArabicText(wordText);
    }
  });
}
