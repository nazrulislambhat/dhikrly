import { NextResponse } from 'next/server';
import type { QuranEdition } from '@/lib/quran';
import { DEFAULT_RECITERS } from '@/lib/quran';
import { cleanIndopak } from '@/lib/indopak';
import surahsData from '@/data/surahs.json';

const API_BASE = 'https://api.alquran.cloud/v1';
const DAY = 60 * 60 * 24;

interface ApiEnvelope<T> {
  code: number;
  status: string;
  data: T;
}

interface ApiErrorEnvelope {
  status?: string;
  data?: string;
}

interface QuranComIndopakVerse {
  verse_key: string;
  text_indopak: string;
}

function isIndopakVerse(value: unknown): value is QuranComIndopakVerse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'verse_key' in value &&
    typeof value.verse_key === 'string' &&
    'text_indopak' in value &&
    typeof value.text_indopak === 'string'
  );
}

interface QuranChapterEdition {
  edition: { identifier: string };
  surah?: unknown;
  ayahs: { number: number; numberInSurah: number; text: string; audio?: string; page: number }[];
}

function normalizeIndopakVerses(verses: QuranComIndopakVerse[]) {
  return verses.map((verse) => ({
    ...verse,
    text_indopak: cleanIndopak(verse.text_indopak),
  }));
}

// Global verse offset helper for audio / global numbers
function getGlobalVerseOffset(surahNumber: number): number {
  let offset = 0;
  for (const s of surahsData) {
    if (s.number < surahNumber) {
      offset += s.numberOfAyahs;
    }
  }
  return offset;
}

async function getUpstream<T>(path: string, revalidate: number): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) return null;

    const result = (await response.json()) as ApiEnvelope<T> | ApiErrorEnvelope;
    if ('code' in result && result.code === 200 && 'data' in result) {
      return result.data;
    }
    return null;
  } catch (err) {
    console.warn(`Upstream api.alquran.cloud fetch failed for ${path}:`, err);
    return null;
  }
}

async function getIndopakPage(page: number): Promise<QuranComIndopakVerse[]> {
  try {
    const response = await fetch(
      `https://api.quran.com/api/v4/quran/verses/indopak?page_number=${page}`,
      { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) },
    );
    if (!response.ok) return [];
    const result = (await response.json()) as { verses?: unknown };
    if (!Array.isArray(result.verses) || !result.verses.every(isIndopakVerse)) {
      return [];
    }
    return normalizeIndopakVerses(result.verses);
  } catch {
    return [];
  }
}

async function getIndopakChapter(chapter: number): Promise<QuranComIndopakVerse[]> {
  try {
    const response = await fetch(
      `https://api.quran.com/api/v4/quran/verses/indopak?chapter_number=${chapter}`,
      { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) },
    );
    if (!response.ok) return [];
    const result = (await response.json()) as { verses?: unknown };
    if (!Array.isArray(result.verses) || !result.verses.every(isIndopakVerse)) {
      return [];
    }
    return normalizeIndopakVerses(result.verses);
  } catch {
    return [];
  }
}

// Fallback chapter fetcher using api.quran.com when alquran.cloud is unavailable
async function getChapterFromQuranCom(
  chapterNumber: number,
  translation: string,
  reciter: string,
): Promise<QuranChapterEdition[]> {
  const [uthmaniRes, indopakVerses, pageRes, transRes] = await Promise.all([
    fetch(`https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=${chapterNumber}`, {
      next: { revalidate: DAY },
      signal: AbortSignal.timeout(10_000),
    }).then((r) => r.json()),
    getIndopakChapter(chapterNumber),
    fetch(
      `https://api.quran.com/api/v4/verses/by_chapter/${chapterNumber}?fields=page_number&per_page=300`,
      { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) },
    ).then((r) => r.json()),
    fetch(
      `https://api.quran.com/api/v4/quran/translations/20?chapter_number=${chapterNumber}`,
      { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) },
    ).then((r) => r.json()).catch(() => ({ translations: [] })),
  ]);

  const uthmaniList = (uthmaniRes.verses ?? []) as { verse_key: string; text_uthmani: string }[];
  const pageList = (pageRes.verses ?? []) as { verse_key: string; page_number: number }[];
  const translations = (transRes.translations ?? []) as { text: string }[];

  const pageByKey = new Map(pageList.map((v) => [v.verse_key, v.page_number]));
  const indopakByKey = new Map(indopakVerses.map((v) => [v.verse_key, v.text_indopak]));

  const globalOffset = getGlobalVerseOffset(chapterNumber);

  const arabicAyahs = uthmaniList.map((v, i) => {
    const numberInSurah = i + 1;
    const key = `${chapterNumber}:${numberInSurah}`;
    const text = indopakByKey.get(key) || v.text_uthmani;
    const page = pageByKey.get(key) || 1;
    return {
      number: globalOffset + numberInSurah,
      numberInSurah,
      text,
      page,
    };
  });

  const translationAyahs = arabicAyahs.map((ayah, i) => {
    const raw = translations[i]?.text ?? '';
    // Strip footnote annotations like <sup foot_note=195932>1</sup>
    const cleanText = raw.replace(/<sup[^>]*>.*?<\/sup>/gi, '').trim();
    return {
      number: ayah.number,
      numberInSurah: ayah.numberInSurah,
      text: cleanText || ayah.text,
      page: ayah.page,
    };
  });

  const surahPad = String(chapterNumber).padStart(3, '0');
  const getAudioUrl = (globalNumber: number, ayahInSurah: number) => {
    const ayahPad = String(ayahInSurah).padStart(3, '0');
    const code = `${surahPad}${ayahPad}`;
    if (reciter === 'ar.alafasy' || reciter.includes('alafasy')) {
      return `https://verses.quran.foundation/Alafasy/mp3/${code}.mp3`;
    }
    if (reciter === 'ar.husary') {
      return `https://mirrors.quranicaudio.com/everyayah/Husary_64kbps/${code}.mp3`;
    }
    if (reciter === 'ar.minshawi') {
      return `https://verses.quran.foundation/Minshawi/Murattal/mp3/${code}.mp3`;
    }
    if (reciter === 'ar.abdurrahmaansudais') {
      return `https://verses.quran.foundation/Sudais/mp3/${code}.mp3`;
    }
    if (reciter === 'ar.abdulbasitmurattal') {
      return `https://verses.quran.foundation/AbdulBaset/Murattal/mp3/${code}.mp3`;
    }
    return `https://cdn.islamic.network/quran/audio/128/${reciter}/${globalNumber}.mp3`;
  };

  const audioAyahs = arabicAyahs.map((ayah) => {
    return {
      number: ayah.number,
      numberInSurah: ayah.numberInSurah,
      text: '',
      audio: getAudioUrl(ayah.number, ayah.numberInSurah),
      page: ayah.page,
    };
  });

  const surahMeta = surahsData.find((s) => s.number === chapterNumber);

  return [
    { edition: { identifier: 'quran-uthmani' }, surah: surahMeta, ayahs: arabicAyahs },
    { edition: { identifier: translation }, surah: surahMeta, ayahs: translationAyahs },
    { edition: { identifier: reciter }, surah: surahMeta, ayahs: audioAyahs },
  ];
}

const FALLBACK_TRANSLATIONS: QuranEdition[] = [
  { identifier: 'en.sahih', name: 'Saheeh International', englishName: 'Saheeh International', language: 'en', type: 'translation', format: 'text' },
  { identifier: 'en.pickthall', name: 'Pickthall', englishName: 'Pickthall', language: 'en', type: 'translation', format: 'text' },
  { identifier: 'en.yusufali', name: 'Yusuf Ali', englishName: 'Yusuf Ali', language: 'en', type: 'translation', format: 'text' },
  { identifier: 'ur.jalandhry', name: 'Jalandhry', englishName: 'Jalandhry', language: 'ur', type: 'translation', format: 'text' },
  { identifier: 'fr.hamidullah', name: 'Hamidullah', englishName: 'Muhammad Hamidullah', language: 'fr', type: 'translation', format: 'text' },
  { identifier: 'id.indonesian', name: 'Indonesian Ministry', englishName: 'Indonesian Ministry of Religious Affairs', language: 'id', type: 'translation', format: 'text' },
  { identifier: 'tr.diyanet', name: 'Diyanet Isleri', englishName: 'Diyanet Isleri', language: 'tr', type: 'translation', format: 'text' },
];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const resource = params.get('resource');

  try {
    if (resource === 'surahs') {
      // Return static reliable data (all 114 surahs)
      return NextResponse.json(surahsData);
    }

    if (resource === 'languages') {
      const data = await getUpstream<string[]>('/edition/language', DAY);
      if (data && data.length > 0) return NextResponse.json(data);
      return NextResponse.json(['en', 'ar', 'ur', 'fr', 'id', 'tr', 'es', 'de', 'ru', 'bn', 'hi', 'ms']);
    }

    if (resource === 'translations') {
      const language = params.get('language') ?? 'en';
      if (!/^[a-z]{2,3}$/i.test(language)) {
        return NextResponse.json({ error: 'Invalid language code.' }, { status: 400 });
      }
      const editions = await getUpstream<QuranEdition[]>(
        `/edition/language/${encodeURIComponent(language)}`,
        DAY,
      );
      if (editions && editions.length > 0) {
        const data = editions.filter(
          (edition) => edition.type === 'translation' && edition.format === 'text',
        );
        if (data.length > 0) return NextResponse.json(data);
      }
      const filtered = FALLBACK_TRANSLATIONS.filter((e) => e.language === language.toLowerCase());
      return NextResponse.json(filtered.length > 0 ? filtered : FALLBACK_TRANSLATIONS);
    }

    if (resource === 'reciters') {
      const editions = await getUpstream<QuranEdition[]>('/edition/format/audio', DAY);
      if (editions && editions.length > 0) {
        const data = editions.filter((edition) => edition.language === 'ar');
        if (data.length > 0) return NextResponse.json(data);
      }
      return NextResponse.json(DEFAULT_RECITERS);
    }

    if (resource === 'chapter') {
      const number = Number(params.get('number'));
      const translation = params.get('translation') ?? 'en.sahih';
      const reciter = params.get('reciter') ?? 'ar.alafasy';
      const includeTranslit = params.get('includeTransliteration') === 'true';
      if (!Number.isInteger(number) || number < 1 || number > 114) {
        return NextResponse.json({ error: 'Surah number must be from 1 to 114.' }, { status: 400 });
      }

      const includeUrdu = params.get('includeUrdu') === 'true';
      // Try upstream first
      const editionIds = [
        'quran-uthmani',
        encodeURIComponent(translation),
        encodeURIComponent(reciter),
        ...(includeTranslit ? ['en.transliteration'] : []),
        ...(includeUrdu && !translation.startsWith('ur.') ? ['ur.jalandhry'] : []),
      ];
      const editions = editionIds.join(',');

      const upstreamData = await getUpstream<QuranChapterEdition[]>(
        `/surah/${number}/editions/${editions}`,
        DAY,
      );

      if (upstreamData && upstreamData.length >= 3) {
        const arabic = upstreamData.find((ed) => ed.edition.identifier === 'quran-uthmani');
        if (arabic) {
          const indopak = await getIndopakChapter(number);
          const indopakByVerse = new Map(indopak.map((ayah) => [ayah.verse_key, ayah.text_indopak]));
          const verses = arabic.ayahs.map((ayah) => {
            const text = indopakByVerse.get(`${number}:${ayah.numberInSurah}`) || ayah.text;
            return { ...ayah, text };
          });
          const dataWithIndopak = upstreamData.map((ed) =>
            ed === arabic ? { ...ed, ayahs: verses } : ed,
          );
          return NextResponse.json(dataWithIndopak);
        }
      }

      // Upstream failed or returned 503 — use api.quran.com fallback
      const fallbackData = await getChapterFromQuranCom(number, translation, reciter);
      if (includeTranslit) {
        const translitEd = await getUpstream<QuranChapterEdition>(
          `/surah/${number}/en.transliteration`,
          DAY,
        ).catch(() => null);
        if (translitEd) {
          fallbackData.push(translitEd);
        }
      }
      if (includeUrdu && !translation.startsWith('ur.')) {
        const urduEd = await getUpstream<QuranChapterEdition>(
          `/surah/${number}/ur.jalandhry`,
          DAY,
        ).catch(() => null);
        if (urduEd) {
          fallbackData.push(urduEd);
        }
      }
      return NextResponse.json(fallbackData);
    }

    if (resource === 'wbw') {
      const number = Number(params.get('number'));
      if (!Number.isInteger(number) || number < 1 || number > 114) {
        return NextResponse.json({ error: 'Surah number must be from 1 to 114.' }, { status: 400 });
      }
      const wbwRes = await fetch(
        `https://api.quran.com/api/v4/verses/by_chapter/${number}?words=true&fields=text_uthmani&word_fields=text_uthmani,text_indopak,translation,transliteration,audio_url&per_page=300`,
        { next: { revalidate: DAY }, signal: AbortSignal.timeout(12_000) },
      );
      if (!wbwRes.ok) {
        return NextResponse.json({ verses: [] });
      }
      const wbwJson = (await wbwRes.json()) as { verses?: unknown[] };
      return NextResponse.json({ verses: wbwJson.verses ?? [] });
    }

    if (resource === 'segments') {
      const number = Number(params.get('number'));
      const reciter = params.get('reciter') ?? 'ar.alafasy';
      if (!Number.isInteger(number) || number < 1 || number > 114) {
        return NextResponse.json({ error: 'Surah number must be from 1 to 114.' }, { status: 400 });
      }
      const RECITER_QDC_IDS: Record<string, number> = {
        'ar.abdulbasitmurattal': 2,
        'ar.abdurrahmaansudais': 3,
        'ar.husary': 6,
        'ar.alafasy': 7,
        'ar.minshawi': 9,
        'ar.mahermuaiqly': 12,
      };
      const qdcId = RECITER_QDC_IDS[reciter] ?? 7;
      try {
        const segRes = await fetch(
          `https://api.quran.com/api/v4/chapter_recitations/${qdcId}/${number}?segments=true`,
          { next: { revalidate: DAY }, signal: AbortSignal.timeout(8_000) },
        );
        if (!segRes.ok) {
          return NextResponse.json({ segments: {} });
        }
        const segJson = (await segRes.json()) as {
          audio_file?: {
            timestamps?: {
              verse_key: string;
              timestamp_from: number;
              timestamp_to: number;
              duration: number;
              segments?: number[][];
            }[];
          };
        };
        const out: Record<number, [number, number, number][]> = {};
        for (const item of segJson.audio_file?.timestamps ?? []) {
          const ayahNum = Number(item.verse_key.split(':')[1]);
          if (!Number.isInteger(ayahNum)) continue;
          const base = item.timestamp_from ?? 0;
          const dur = Math.max(1, (item.timestamp_to ?? base + (item.duration ?? 1)) - base);
          const list: [number, number, number][] = [];
          for (const seg of item.segments ?? []) {
            if (!Array.isArray(seg) || seg.length < 3) continue;
            const [pos, startMs, endMs] = seg;
            if (!Number.isFinite(pos) || !Number.isFinite(startMs) || !Number.isFinite(endMs)) continue;
            const startRatio = Math.max(0, Math.min(1, (startMs - base) / dur));
            const endRatio = Math.max(startRatio, Math.min(1, (endMs - base) / dur));
            list.push([pos, Number(startRatio.toFixed(4)), Number(endRatio.toFixed(4))]);
          }
          if (list.length > 0) {
            out[ayahNum] = list;
          }
        }
        return NextResponse.json({ segments: out });
      } catch {
        return NextResponse.json({ segments: {} });
      }
    }

    if (resource === 'page') {
      const page = Number(params.get('number'));
      const translation = params.get('translation') ?? 'en.sahih';
      const secondaryTranslation = params.get('secondaryTranslation')?.trim() || '';
      const includeTranslit = params.get('includeTransliteration') === 'true';
      const reciter = params.get('reciter') ?? 'ar.alafasy';
      if (!Number.isInteger(page) || page < 1 || page > 604) {
        return NextResponse.json({ error: 'Mushaf page must be from 1 to 604.' }, { status: 400 });
      }

      const [editions, secondaryEdition, translitEdition, indopak] = await Promise.all([
        Promise.all([
          getUpstream<unknown>(`/page/${page}/quran-uthmani`, DAY),
          getUpstream<unknown>(`/page/${page}/${encodeURIComponent(translation)}`, DAY),
          getUpstream<unknown>(`/page/${page}/${encodeURIComponent(reciter)}`, DAY),
        ]),
        secondaryTranslation && secondaryTranslation !== translation
          ? getUpstream<unknown>(`/page/${page}/${encodeURIComponent(secondaryTranslation)}`, DAY)
          : Promise.resolve(null),
        includeTranslit
          ? getUpstream<unknown>(`/page/${page}/en.transliteration`, DAY)
          : Promise.resolve(null),
        getIndopakPage(page),
      ]);

      if (editions[0] && editions[1] && editions[2]) {
        const resultEditions = [
          ...editions,
          ...(secondaryEdition ? [secondaryEdition] : []),
          ...(translitEdition ? [translitEdition] : []),
        ];
        return NextResponse.json({ editions: resultEditions, indopak });
      }

      // Fallback via api.quran.com
      const quranComTranslationId = translation.startsWith('ur.') ? 234 : 20;
      const translationIds = [
        quranComTranslationId,
        ...(secondaryTranslation && secondaryTranslation !== translation
          ? [secondaryTranslation.startsWith('ur.') ? 234 : 20]
          : []),
      ];
      let pageRes: {
        verses?: {
          id: number;
          verse_number: number;
          verse_key: string;
          text_uthmani: string;
          page_number: number;
          translations?: { resource_id?: number; text: string }[];
        }[];
      } = {};
      try {
        const upstreamRes = await fetch(
          `https://api.quran.com/api/v4/verses/by_page/${page}?words=false&translations=${translationIds.join(',')}&fields=text_uthmani,page_number`,
          { next: { revalidate: DAY }, signal: AbortSignal.timeout(10_000) },
        );
        if (upstreamRes.ok) {
          pageRes = (await upstreamRes.json()) as typeof pageRes;
        }
      } catch (fallbackErr) {
        console.warn(`Fallback api.quran.com page fetch failed for page ${page}:`, fallbackErr);
      }

      const verses = (pageRes.verses ?? []) as {
        id: number;
        verse_number: number;
        verse_key: string;
        text_uthmani: string;
        page_number: number;
        translations?: { resource_id?: number; text: string }[];
      }[];

      const uthmaniPage = {
        edition: { identifier: 'quran-uthmani' },
        ayahs: verses.map((v) => {
          const sNum = Number(v.verse_key?.split(':')[0]) || 1;
          const surahMeta = surahsData.find((s) => s.number === sNum);
          return {
            number: v.id,
            numberInSurah: v.verse_number,
            text: v.text_uthmani,
            page: v.page_number,
            surah: surahMeta
              ? {
                  number: surahMeta.number,
                  name: surahMeta.name,
                  englishName: surahMeta.englishName,
                  englishNameTranslation: surahMeta.englishNameTranslation,
                  numberOfAyahs: surahMeta.numberOfAyahs,
                  revelationType: surahMeta.revelationType,
                }
              : undefined,
          };
        }),
      };

      const primaryResourceId = quranComTranslationId;
      const secondaryResourceId =
        secondaryTranslation && secondaryTranslation !== translation
          ? secondaryTranslation.startsWith('ur.')
            ? 234
            : 20
          : null;

      const buildFallbackTranslationAyahs = (targetResId: number, fallbackIdx: number) =>
        verses.map((v) => {
          const sNum = Number(v.verse_key?.split(':')[0]) || 1;
          const surahMeta = surahsData.find((s) => s.number === sNum);
          const matched =
            v.translations?.find((t) => t.resource_id === targetResId) ??
            v.translations?.[fallbackIdx];
          return {
            number: v.id,
            numberInSurah: v.verse_number,
            text: (matched?.text ?? '').replace(/<sup[^>]*>.*?<\/sup>/gi, '').trim(),
            page: v.page_number,
            surah: surahMeta
              ? {
                  number: surahMeta.number,
                  name: surahMeta.name,
                  englishName: surahMeta.englishName,
                  englishNameTranslation: surahMeta.englishNameTranslation,
                  numberOfAyahs: surahMeta.numberOfAyahs,
                  revelationType: surahMeta.revelationType,
                }
              : undefined,
          };
        });

      const translationPage = {
        edition: { identifier: translation },
        ayahs: buildFallbackTranslationAyahs(primaryResourceId, 0),
      };

      const secondaryTranslationPage = secondaryResourceId
        ? {
            edition: { identifier: secondaryTranslation },
            ayahs: buildFallbackTranslationAyahs(secondaryResourceId, 1),
          }
        : null;

      const reciterId = reciter.includes('alafasy') ? 'ar.alafasy' : reciter;
      const reciterPage = {
        edition: { identifier: reciter },
        ayahs: verses.map((v) => {
          const sNum = Number(v.verse_key?.split(':')[0]) || 1;
          const surahMeta = surahsData.find((s) => s.number === sNum);
          return {
            number: v.id,
            numberInSurah: v.verse_number,
            text: '',
            audio: `https://cdn.islamic.network/quran/audio/128/${reciterId}/${v.id}.mp3`,
            page: v.page_number,
            surah: surahMeta
              ? {
                  number: surahMeta.number,
                  name: surahMeta.name,
                  englishName: surahMeta.englishName,
                  englishNameTranslation: surahMeta.englishNameTranslation,
                  numberOfAyahs: surahMeta.numberOfAyahs,
                  revelationType: surahMeta.revelationType,
                }
              : undefined,
          };
        }),
      };

      return NextResponse.json({
        editions: secondaryTranslationPage
          ? [uthmaniPage, translationPage, reciterPage, secondaryTranslationPage]
          : [uthmaniPage, translationPage, reciterPage],
        indopak,
      });
    }

    return NextResponse.json({ error: 'Unknown Quran resource.' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load Quran data.';
    console.error('Quran API request failed:', message);
    return NextResponse.json(
      { error: message },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
