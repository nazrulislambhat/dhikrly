/**
 * Each verse's words with their meanings, one sūrah at a time, from
 * Quran.com's word-by-word data through /api/quran?resource=wbw. The words
 * carry Quran.com's positions, so the recitation's word timings line up with
 * them exactly. Kept in IndexedDB so a sūrah read once has its meanings offline.
 */
import { get, set } from 'idb-keyval';
import { cleanIndopak } from './indopak';
import type { QuranWord } from '@/lib/quranWbw';

export interface VerseWord {
  /** 1-based position in the verse, as Quran.com and the word timings count. */
  position: number;
  /** The word in the same script as the rest of the reader (Indo-Pak where Quran.com has it). */
  text: string;
  /** The Uthmānī spelling. */
  uthmani: string;
  gloss: string;
  transliteration?: string;
  audioUrl?: string;
}

export type ChapterWords = Record<number, VerseWord[]>;

interface RawWord {
  position: number;
  char_type_name?: string;
  text_uthmani?: string;
  text_indopak?: string;
  text?: string;
  translation?: { text?: string };
  transliteration?: { text?: string };
  audio_url?: string;
}
interface RawVerse {
  verse_number: number;
  words?: RawWord[];
}

const KEY = (surah: number) => `dhikrly_words_v2_${surah}`;
const memory = new Map<number, ChapterWords>();
const pending = new Map<number, Promise<ChapterWords>>();

/** Turns the API's verses into words by verse. Exported for tests. */
export function parseChapterWords(body: unknown): ChapterWords {
  const verses = ((body ?? {}) as { verses?: RawVerse[] }).verses ?? [];
  const out: ChapterWords = {};
  for (const v of verses) {
    const words = (v.words ?? [])
      .filter((w) => w.char_type_name !== 'end')
      .map((w) => {
        const uthmani = (w.text_uthmani || w.text || '').trim();
        return {
          position: w.position,
          text: cleanIndopak(w.text_indopak ?? '') || uthmani,
          uthmani,
          gloss: (w.translation?.text ?? '').trim(),
          transliteration: w.transliteration?.text || undefined,
          audioUrl: w.audio_url ? `https://audio.qurancdn.com/${w.audio_url}` : undefined,
        };
      })
      .filter((w) => w.text.length > 0);
    if (words.length) out[v.verse_number] = words;
  }
  return out;
}

export function cachedChapterWords(surah: number): ChapterWords | undefined {
  return memory.get(surah);
}

export function loadChapterWords(surah: number): Promise<ChapterWords> {
  const hit = memory.get(surah);
  if (hit) return Promise.resolve(hit);
  const inFlight = pending.get(surah);
  if (inFlight) return inFlight;
  const job = (async () => {
    try {
      const saved = await get<ChapterWords>(KEY(surah)).catch(() => undefined);
      if (saved && Object.keys(saved).length) {
        memory.set(surah, saved);
        return saved;
      }
      const res = await fetch(`/api/quran?resource=wbw&number=${surah}`);
      if (!res.ok) throw new Error('Could not load word meanings.');
      const words = parseChapterWords(await res.json());
      if (Object.keys(words).length) {
        memory.set(surah, words);
        void set(KEY(surah), words).catch(() => {});
      }
      return words;
    } finally {
      pending.delete(surah);
    }
  })();
  pending.set(surah, job);
  return job;
}

/** The words as the word-sync code expects them. */
export function asSyncWords(words: VerseWord[]): QuranWord[] {
  return words.map((w, i) => ({ id: i, position: w.position, text: w.text, charType: 'word' as const }));
}
