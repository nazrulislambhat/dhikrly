'use client';

import { useEffect, useState } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { playWordAudio, type QuranWord } from '@/lib/quranWbw';

interface QuranWordModalProps {
  dark: boolean;
  word: QuranWord | null;
  surahNumber: number;
  ayahNumber: number;
  onClose: () => void;
}

export default function QuranWordModal({
  word,
  surahNumber,
  ayahNumber,
  onClose,
}: QuranWordModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!word) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [word, onClose]);

  if (!word) return null;

  const handlePlay = () => {
    setIsPlaying(true);
    playWordAudio(word.audioUrl, word.text);
    setTimeout(() => setIsPlaying(false), 1200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Word analysis"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pk-frame pk-frame--raised relative w-full max-w-sm bg-bg-raised p-6 text-center text-ink shadow-overlay">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close word details"
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
        >
          <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Ayah Location Badge */}
        <div className="mb-4 inline-flex items-center gap-2 border border-line bg-bg px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
          <InlayFlower size={14} stroke="var(--lapis)" center="var(--jasper)" />
          <span>
            Surah {surahNumber}:{ayahNumber} · Word {word.position}
          </span>
        </div>

        {/* Big Arabic Word Display */}
        <div className="my-2 border border-line bg-bg py-5">
          <p
            className="font-arabic text-4xl leading-[1.8] text-lapis sm:text-5xl"
            dir="rtl"
            lang="ar"
            translate="no"
          >
            {word.text}
          </p>
        </div>

        {/* Transliteration */}
        {word.transliteration && (
          <p className="mt-3 text-sm italic text-ink-3">
            “{word.transliteration}”
          </p>
        )}

        {/* English Translation */}
        <div className="mt-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
            Word Translation
          </span>
          <p className="mt-1 font-display text-xl font-medium text-ink">
            {word.translation || '—'}
          </p>
        </div>

        {/* Isolated Audio Pronunciation Button */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handlePlay}
            className={`pk-btn min-h-[44px] px-5 text-xs ${
              isPlaying
                ? 'border-malachite bg-malachite text-on-accent'
                : 'pk-btn--primary'
            }`}
          >
            <span>{isPlaying ? 'Playing…' : 'Hear Pronunciation'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
