'use client';

import { memo } from 'react';
import type { QuranVerse } from '@/lib/quran';
import { tokenizeArabicWords } from '@/lib/quranWordSync';
import type { VerseWord } from '@/lib/quranWords';

interface VerseListProps {
  verses: QuranVerse[];
  surah: number;
  /** Words with meanings by verse, once loaded. */
  words?: Record<number, VerseWord[]>;
  showGloss: boolean;
  showTranslation: boolean;
  showTransliteration: boolean;
  showUrdu: boolean;
  arabicSize: number;
  translationSize: number;
  transliterationSize: number;
  /** "surah:ayah" of the verse being recited. */
  activeKey?: string;
  /** Index of the word being recited, or null to mark none. */
  activeWordIndex: number | null;
  isBookmarked: (ayah: number) => boolean;
  onToggleBookmark: (ayah: number) => void;
  onPlayFrom: (verse: QuranVerse) => void;
  onWord: (verse: QuranVerse, index: number, text: string) => void;
  hifzMode: boolean;
  isRevealed: (ayah: number) => boolean;
  onReveal: (ayah: number) => void;
}

/** The words shown for a verse: Quran.com's words when loaded, so meanings and timings line up, else the verse's text. */
export function displayWords(verse: QuranVerse, words?: VerseWord[]): { text: string; gloss?: string }[] {
  if (words && words.length) return words.map((w) => ({ text: w.text, gloss: w.gloss }));
  return tokenizeArabicWords(verse.arabic).map((text) => ({ text }));
}

type Shared = Omit<VerseListProps, 'verses' | 'surah' | 'words' | 'activeKey' | 'activeWordIndex' | 'isBookmarked' | 'isRevealed'>;

const Verse = memo(function Verse({
  verse,
  surah,
  words,
  active,
  wordIndex,
  saved,
  revealed,
  ...props
}: Shared & {
  verse: QuranVerse;
  surah: number;
  words?: VerseWord[];
  active: boolean;
  wordIndex: number | null;
  saved: boolean;
  revealed: boolean;
}) {
  const key = `${surah}:${verse.number}`;
  const list = displayWords(verse, words);
  const hidden = props.hifzMode && !revealed;

  return (
    <article
      id={`quran-ayah-${verse.number}`}
      data-ayah={verse.number}
      data-surah={surah}
      data-ayah-key={key}
      aria-current={active ? 'true' : undefined}
      className="grid scroll-mt-28 grid-cols-[2rem_minmax(0,1fr)] gap-3 border-b border-line py-5 last:border-b-0"
    >
      <div className="pt-2">
        {verse.audio ? (
          <button
            type="button"
            onClick={() => props.onPlayFrom(verse)}
            aria-label={`Play from verse ${verse.number}`}
            title="Play from this verse"
            className={`h-9 w-9 -ml-1 rounded-[10px] text-[14px] font-bold tabular-nums hover:bg-fill ${
              active ? 'text-tint' : 'text-ink-3'
            }`}
          >
            {verse.number}
          </button>
        ) : (
          <span className={`text-[14px] font-bold tabular-nums ${active ? 'text-tint' : 'text-ink-3'}`}>{verse.number}</span>
        )}
      </div>

      <div className="min-w-0 space-y-2">
        {hidden ? (
          <button
            type="button"
            onClick={() => props.onReveal(verse.number)}
            className="w-full rounded-[16px] border border-dashed border-line bg-alt p-5 text-center text-[14px] font-semibold text-tint"
          >
            Show verse {verse.number}
          </button>
        ) : (
          <div dir="rtl" lang="ar" className="flex flex-wrap gap-x-2 gap-y-1">
            {list.map((w, i) => {
              const live = active && wordIndex === i;
              return (
                <button
                  type="button"
                  key={`${key}:${i}`}
                  data-word-key={`${key}:${i}`}
                  onClick={() => props.onWord(verse, i, w.text)}
                  className={`flex flex-col items-center rounded-[10px] px-1.5 py-0.5 transition-colors duration-150 ${
                    live ? 'bg-tint-soft' : 'hover:bg-fill'
                  }`}
                >
                  <span
                    className={`font-quran leading-[1.7] ${live ? 'text-tint' : 'text-ink'}`}
                    style={{ fontSize: `${props.arabicSize}px` }}
                  >
                    {w.text}
                  </span>
                  {props.showGloss && w.gloss && (
                    <span
                      dir="ltr"
                      lang="en"
                      className={`max-w-[9rem] text-center font-sans text-[12px] leading-tight ${live ? 'text-tint' : 'text-ink-3'}`}
                    >
                      {w.gloss}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {props.showTransliteration && verse.transliteration && (
          <p className="text-ink-2 italic leading-relaxed" style={{ fontSize: `${props.transliterationSize}px` }}>
            {verse.transliteration}
          </p>
        )}
        {props.showTranslation && verse.translation && (
          <p className="leading-relaxed text-ink-2" style={{ fontSize: `${props.translationSize}px` }}>
            {verse.translation}
          </p>
        )}
        {props.showTranslation && props.showUrdu && verse.translationUrdu && (
          <p dir="rtl" lang="ur" className="font-quran leading-[2] text-ink-2" style={{ fontSize: `${props.translationSize + 2}px` }}>
            {verse.translationUrdu}
          </p>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => props.onToggleBookmark(verse.number)}
            aria-pressed={saved}
            className={`h-9 rounded-[10px] px-2 text-[13px] font-semibold hover:bg-fill ${saved ? 'text-tint' : 'text-ink-3'}`}
          >
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </article>
  );
});

export default function VerseList({
  verses,
  surah: chapter,
  words,
  activeKey,
  activeWordIndex,
  isBookmarked,
  isRevealed,
  ...shared
}: VerseListProps) {
  return (
    <div>
      {verses.map((verse) => {
        const surah = verse.surahNumber ?? chapter;
        const active = activeKey === `${surah}:${verse.number}`;
        return (
          <Verse
            key={`${surah}:${verse.number}`}
            {...shared}
            verse={verse}
            surah={surah}
            words={words?.[verse.number]}
            active={active}
            wordIndex={active ? activeWordIndex : null}
            saved={isBookmarked(verse.number)}
            revealed={isRevealed(verse.number)}
          />
        );
      })}
    </div>
  );
}
