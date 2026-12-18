'use client';

import { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { playWordAudio, type QuranWord } from '@/lib/quranWbw';
import { Mark } from '@/components/ui/Mark';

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
      className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4 sheet-scrim bg-[var(--scrim)]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm sheet-panel rounded-t-[24px] sm:rounded-[var(--radius-card)] bg-bg p-6 shadow-dialog relative text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close word details"
          className="absolute top-4 right-4 grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-page px-3 py-1 text-xs font-medium text-ink-2 mb-4">
          <Mark state="next" size={14} />
          <span>
            Sūrah {surahNumber}:{ayahNumber} · Word {word.position}
          </span>
        </div>

        <div className="my-2 py-5 rounded-[18px] bg-page border border-hairline">
          <p className="font-quran text-4xl sm:text-5xl leading-relaxed text-ink">
            {word.text}
          </p>
        </div>

        {word.transliteration && (
          <p className="mt-3 text-sm italic text-cobalt">
            {word.transliteration}
          </p>
        )}

        <div className="mt-3">
          <span className="text-xs text-ink-3">Meaning</span>
          <p className="mt-0.5 font-display text-lg font-bold text-ink">
            {word.translation || '—'}
          </p>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handlePlay}
            className="z-pill z-pill-primary h-10 px-5 text-xs"
          >
            <Volume2 className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} aria-hidden="true" />
            <span>{isPlaying ? 'Playing…' : 'Hear pronunciation'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
