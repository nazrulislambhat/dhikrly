/**
 * The muṣḥaf view: the Qur’an one printed page at a time, following the
 * 604-page Madīnah muṣḥaf. Pages come from /api/quran?resource=page, or from
 * the surahs saved for offline use when there is no connection.
 */
import surahsData from '@/data/surahs.json';
import { getMushafPageFromOfflinePacks } from '@/lib/offlineQuran';

export const MUSHAF_PAGES = 604;

/** First page of each juzʾ in the Madīnah muṣḥaf. */
const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442,
  462, 482, 502, 522, 542, 562, 582,
];

export function juzForPage(page: number): number {
  for (let i = JUZ_START_PAGES.length - 1; i >= 0; i--) {
    if (page >= JUZ_START_PAGES[i]) return i + 1;
  }
  return 1;
}

export function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(MUSHAF_PAGES, Math.max(1, Math.round(page)));
}

/** The pair of pages that face each other: the odd page on the right, the even on the left. */
export function spreadFor(page: number): [right: number, left: number | null] {
  const right = clampPage(page) % 2 === 1 ? clampPage(page) : clampPage(page) - 1;
  return [right, right + 1 <= MUSHAF_PAGES ? right + 1 : null];
}

export interface MushafVerse {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  transliteration?: string;
  audio?: string;
}

export interface MushafPage {
  page: number;
  juz: number;
  verses: MushafVerse[];
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function arabicNumber(n: number): string {
  return String(n)
    .split('')
    .map((c) => AR_DIGITS[Number(c)] ?? c)
    .join('');
}

const BASMALA = /^\uFEFF?\s*بِسْمِ\s+\S+\s+\S+\s+\S+\s*/;

/** Verse 1 of every surah but al-Fātiḥah and at-Tawbah carries the basmala in some editions; the page shows it on its own line instead. */
export function withoutBasmala(surah: number, ayah: number, text: string): string {
  if (ayah !== 1 || surah === 1 || surah === 9) return text.replace(/^\uFEFF/, '');
  const stripped = text.replace(BASMALA, '');
  return stripped.length > 0 ? stripped : text;
}

export function surahArabicName(surah: number): string {
  return (surahsData as { number: number; name: string }[]).find((s) => s.number === surah)?.name ?? '';
}

export function surahEnglishName(surah: number): string {
  return (surahsData as { number: number; englishName: string }[]).find((s) => s.number === surah)?.englishName ?? '';
}

interface PageEdition {
  edition?: { identifier?: string };
  data?: { ayahs?: PageAyah[] };
  ayahs?: PageAyah[];
}
interface PageAyah {
  number: number;
  juz?: number;
  numberInSurah: number;
  text?: string;
  audio?: string;
  surah?: { number: number };
}
interface IndopakVerse {
  verse_key: string;
  text_indopak: string;
}

function ayahsOf(edition: PageEdition | undefined): PageAyah[] {
  return edition?.ayahs ?? edition?.data?.ayahs ?? [];
}

/** Turns the API's page response into verses. Exported for tests. */
export function parsePageResponse(page: number, body: unknown): MushafPage {
  const root = (body ?? {}) as { editions?: unknown[]; indopak?: IndopakVerse[] };
  const editions = (root.editions ?? []) as PageEdition[];
  const byId = (pred: (id: string) => boolean) => editions.find((e) => pred(e.edition?.identifier ?? ''));
  const arabic = byId((id) => id === 'quran-uthmani') ?? editions[0];
  const audio = editions.find((e) => ayahsOf(e).some((a) => a.audio));
  const translation = editions.find(
    (e) => e !== arabic && e !== audio && (e.edition?.identifier ?? '') !== 'en.transliteration',
  );
  const indopak = new Map((root.indopak ?? []).map((v) => [v.verse_key, v.text_indopak]));
  const trans = ayahsOf(translation);
  const translit = ayahsOf(byId((id) => id === 'en.transliteration'));
  const aud = ayahsOf(audio);
  const verses = ayahsOf(arabic).map((a, i) => {
    const surah = a.surah?.number ?? 1;
    const key = `${surah}:${a.numberInSurah}`;
    const text = indopak.get(key) || a.text || '';
    return {
      surah,
      ayah: a.numberInSurah,
      arabic: withoutBasmala(surah, a.numberInSurah, text),
      translation: (trans[i]?.text ?? '').trim(),
      transliteration: translit[i]?.text?.trim() || undefined,
      audio: aud[i]?.audio,
    };
  });
  const juz = ayahsOf(arabic)[0]?.juz ?? juzForPage(page);
  return { page, juz, verses };
}

const cache = new Map<string, MushafPage>();

export async function loadMushafPage(
  page: number,
  opts: { translation: string; reciter: string; signal?: AbortSignal },
): Promise<MushafPage> {
  const p = clampPage(page);
  const key = `${p}|${opts.translation}|${opts.reciter}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const offline = async (): Promise<MushafPage | null> => {
    const saved = await getMushafPageFromOfflinePacks(p, opts.reciter).catch(() => []);
    if (!saved.length) return null;
    return {
      page: p,
      juz: juzForPage(p),
      verses: saved.map((v) => {
        const surah = v.surahNumber ?? 1;
        return {
          surah,
          ayah: v.number,
          arabic: withoutBasmala(surah, v.number, v.arabic),
          translation: v.translation ?? '',
          transliteration: v.transliteration || undefined,
          audio: v.audio,
        };
      }),
    };
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const saved = await offline();
    if (saved) return saved;
    throw new Error('This page isn’t saved for offline use yet.');
  }

  try {
    const qs = new URLSearchParams({
      resource: 'page',
      number: String(p),
      translation: opts.translation,
      reciter: opts.reciter,
      includeTransliteration: 'true',
    });
    const res = await fetch(`/api/quran?${qs}`, { signal: opts.signal });
    if (!res.ok) throw new Error('Could not load this page.');
    const parsed = parsePageResponse(p, await res.json());
    if (!parsed.verses.length) throw new Error('Could not load this page.');
    cache.set(key, parsed);
    return parsed;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    const saved = await offline();
    if (saved) return saved;
    throw err instanceof Error ? err : new Error('Could not load this page.');
  }
}
