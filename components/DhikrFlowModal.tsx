'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface DhikrFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  duas: Dua[];
  initialIndex?: number;
  checked: Record<string, boolean>;
  onToggle: (id: string, soundEnabled?: boolean) => void;
  dark: boolean;
  soundEnabled?: boolean;
}

export default function DhikrFlowModal(props: DhikrFlowModalProps) {
  if (!props.isOpen) return null;
  return <DhikrFlowModalInner {...props} />;
}

function DhikrFlowModalInner({
  onClose,
  duas,
  initialIndex = 0,
  checked,
  onToggle,
  soundEnabled = true,
}: DhikrFlowModalProps) {
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, Math.min(initialIndex, Math.max(0, duas.length - 1))),
  );
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [arabicFontSize, setArabicFontSize] = useState<'normal' | 'large' | 'huge'>('large');
  const [isFinished, setIsFinished] = useState(false);
  const [sessionCounts, setSessionCounts] = useState<Record<string, number>>({});

  const currentDua = duas[currentIndex] ?? null;

  const targetCount: number = useMemo(() => {
    if (!currentDua) return 1;
    return typeof currentDua.count === 'string'
      ? parseInt(currentDua.count, 10) || 1
      : typeof currentDua.count === 'number'
        ? currentDua.count
        : 1;
  }, [currentDua]);

  const isLargeCount = useMemo(() => {
    if (!currentDua) return false;
    if (targetCount >= 100) return true;
    if (typeof currentDua.count === 'string') {
      return /100|1000/.test(currentDua.count);
    }
    return false;
  }, [currentDua, targetCount]);

  const advanceTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      stopDuaAudio();
    };
  }, []);

  const isCurrentChecked = currentDua ? !!checked[currentDua.id] : false;
  const tapCount = currentDua
    ? isCurrentChecked
      ? targetCount
      : sessionCounts[currentDua.id] ?? 0
    : 0;

  const handleAudioToggle = useCallback(() => {
    if (!currentDua) return;
    if (isAudioPlaying) {
      stopDuaAudio();
      setIsAudioPlaying(false);
    } else {
      setIsAudioPlaying(true);
      speakArabicText(currentDua.ar, {
        onEnd: () => setIsAudioPlaying(false),
        onError: () => setIsAudioPlaying(false),
      });
    }
  }, [currentDua, isAudioPlaying]);

  const handleNext = useCallback(() => {
    stopDuaAudio();
    setIsAudioPlaying(false);
    if (currentIndex < duas.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsFinished(true);
    }
  }, [currentIndex, duas.length]);

  const handlePrev = useCallback(() => {
    stopDuaAudio();
    setIsAudioPlaying(false);
    if (currentIndex > 0) {
      setIsFinished(false);
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  const handleTap = useCallback(() => {
    if (!currentDua) return;

    if (tapCount >= targetCount) {
      handleNext();
      return;
    }

    const next = tapCount + 1;
    setSessionCounts((prev) => ({ ...prev, [currentDua.id]: next }));

    if (next >= targetCount) {
      if (soundEnabled) playComplete();
      if (!isCurrentChecked) {
        onToggle(currentDua.id, false);
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate([30, 40, 50]); } catch {}
      }
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        handleNext();
      }, 550);
    } else {
      if (soundEnabled) playCheck();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate(15); } catch {}
      }
    }
  }, [currentDua, tapCount, targetCount, soundEnabled, isCurrentChecked, onToggle, handleNext]);

  const handleCompleteAll = useCallback(() => {
    if (!currentDua) return;
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);

    setSessionCounts((prev) => ({ ...prev, [currentDua.id]: targetCount }));

    if (soundEnabled) playComplete();
    if (!isCurrentChecked) {
      onToggle(currentDua.id, false);
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate([30, 40, 50]); } catch {}
    }

    advanceTimerRef.current = setTimeout(() => {
      handleNext();
    }, 600);
  }, [currentDua, targetCount, soundEnabled, isCurrentChecked, onToggle, handleNext]);

  const handleResetCount = useCallback(() => {
    if (!currentDua) return;
    setSessionCounts((prev) => ({ ...prev, [currentDua.id]: 0 }));
    if (isCurrentChecked) {
      onToggle(currentDua.id, soundEnabled);
    }
  }, [currentDua, isCurrentChecked, onToggle, soundEnabled]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleTap();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key.toLowerCase() === 'c' && isLargeCount && tapCount < targetCount) {
        e.preventDefault();
        handleCompleteAll();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTap, handleNext, handlePrev, handleCompleteAll, isLargeCount, tapCount, targetCount, onClose]);

  const totalCompletedInRoutine = duas.filter((d) => !!checked[d.id]).length;
  const routinePct = Math.round(((currentIndex + 1) / (duas.length || 1)) * 100);

  const arabicSizeClasses =
    arabicFontSize === 'huge'
      ? 'text-3xl sm:text-4xl leading-[2.3] sm:leading-[2.5]'
      : arabicFontSize === 'large'
        ? 'text-2xl sm:text-3xl leading-[2.15] sm:leading-[2.35]'
        : 'text-xl sm:text-2xl leading-[2.0] sm:leading-[2.2]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Khushū‘ Flow Recitation Sanctuary"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/50 overflow-y-auto"
    >
      <div className="relative flex h-full sm:h-[92vh] sm:max-h-[860px] w-full max-w-3xl flex-col rounded-none sm:rounded-[22px] border-0 sm:border border-hairline bg-page shadow-dialog overflow-hidden">
        {/* Top Bar matching Zellige 04-adhkar reader */}
        <header className="bg-tile border-b border-hairline px-5 py-3.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-medium text-cobalt hover:underline cursor-pointer"
              aria-label="Close"
            >
              Close
            </button>

            <span className="text-xs sm:text-sm font-medium text-ink-2 tabular-nums">
              {duas.length > 0 ? `${currentIndex + 1} of ${duas.length}` : 'Adhkār'}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTransliteration((s) => !s)}
                className={`hidden sm:inline-flex items-center rounded-[10px] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  showTransliteration
                    ? 'border-cobalt bg-cobalt-soft text-cobalt'
                    : 'border-hairline bg-page text-ink-2 hover:text-ink'
                }`}
                title="Toggle transliteration"
              >
                ABC
              </button>

              <button
                type="button"
                onClick={() =>
                  setArabicFontSize((s) => (s === 'normal' ? 'large' : s === 'large' ? 'huge' : 'normal'))
                }
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-hairline bg-page text-ink-2 hover:text-ink text-xs font-medium cursor-pointer"
                title={`Arabic size: ${arabicFontSize}`}
              >
                A±
              </button>

              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-hairline bg-page text-ink-2 hover:text-ink cursor-pointer sm:hidden"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 z-bar h-2">
            <span style={{ width: `${routinePct}%` }} />
          </div>
        </header>

        {/* Main Zellige Pattern Ground Reader */}
        <div className="flex-1 overflow-y-auto z-pattern-glaze px-4 sm:px-8 py-6 flex flex-col items-center justify-between gap-6">
          {isFinished ? (
            <div className="z-tile my-auto w-full max-w-md p-8 text-center">
              <div className="mx-auto mb-4 grid place-items-center">
                <KhatamStar state="qibla" size={56} />
              </div>
              <h3 className="font-display text-2xl font-bold text-ink">
                Set complete
              </h3>
              <p className="mt-2 text-sm text-ink-2 leading-relaxed">
                {totalCompletedInRoutine} of {duas.length} readings completed in this session.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsFinished(false);
                    setCurrentIndex(0);
                  }}
                  className="z-pill z-pill-ghost h-10 text-xs justify-center"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Read again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="z-pill z-pill-primary h-10 text-xs justify-center"
                >
                  <span>Back to Adhkār</span>
                </button>
              </div>
            </div>
          ) : currentDua ? (
            <>
              {/* Reading Tile (Arabic in Amiri + Meaning + Source) */}
              <div className="z-tile w-full max-w-2xl p-6 sm:p-8 text-center">
                <p className="font-display text-sm font-semibold text-cobalt mb-3">
                  {currentDua.title}
                </p>

                <p
                  className={`font-quran text-ink font-normal select-text ${arabicSizeClasses}`}
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {currentDua.ar}
                </p>

                {showTransliteration && currentDua.transliteration && (
                  <p className="mt-4 text-xs sm:text-sm italic text-ink-2 leading-relaxed">
                    {currentDua.transliteration}
                  </p>
                )}

                <p className="mt-3 text-sm text-ink leading-relaxed">
                  {currentDua.en}
                </p>

                <div className="mt-4 pt-3 border-t border-hairline flex flex-wrap items-center justify-center gap-3 text-xs text-ink-3">
                  <span>Recite {targetCount} {targetCount === 1 ? 'time' : 'times'}</span>
                  <button
                    type="button"
                    onClick={handleAudioToggle}
                    className="inline-flex items-center gap-1 font-medium text-cobalt hover:underline cursor-pointer"
                  >
                    {isAudioPlaying ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{isAudioPlaying ? 'Stop audio' : 'Listen'}</span>
                  </button>
                </div>
              </div>

              {/* Giant Cobalt Khātam Star Counter (matching 04-adhkar.png) */}
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleTap}
                  className="group transition-transform active:scale-95 cursor-pointer rounded-full focus-visible:outline-3 focus-visible:outline-saffron"
                  title="Tap star or press Space"
                  aria-label={`Count: ${tapCount} of ${targetCount}. Tap to count or press Spacebar`}
                >
                  <KhatamStar state="prayed" size={164}>
                    <div className="flex flex-col items-center justify-center text-white select-none">
                      <span className="font-display text-4xl font-bold tabular-nums leading-none">
                        {tapCount}
                      </span>
                      <span className="mt-1 text-xs font-medium text-white/80 tabular-nums">
                        of {targetCount}
                      </span>
                    </div>
                  </KhatamStar>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-ink-2">
                  <span>Tap the star or press Space</span>
                  {tapCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetCount}
                      className="text-cobalt font-medium hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  {isLargeCount && tapCount < targetCount && (
                    <button
                      type="button"
                      onClick={handleCompleteAll}
                      aria-label={`Complete All (${targetCount}×)`}
                      className="text-cobalt font-medium hover:underline cursor-pointer"
                    >
                      Complete all ({targetCount}×)
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Bottom Prev / Tap / Next Bar */}
        {!isFinished && currentDua && (
          <footer className="bg-tile border-t border-hairline px-5 py-3.5 shrink-0 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="z-pill z-pill-ghost h-10 px-4 text-xs disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleTap}
              className="z-pill z-pill-primary h-10 px-5 text-xs flex-1 sm:flex-initial justify-center"
            >
              {tapCount >= targetCount ? (
                <>
                  <span>{currentIndex < duas.length - 1 ? 'Next reading' : 'Finish'}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                <span>Tap the star</span>
              )}
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
