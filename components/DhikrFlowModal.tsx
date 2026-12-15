'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';
import { DhikrCard } from '@/components/parchinkari/DhikrCard';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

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

export default function DhikrFlowModal({
  isOpen,
  onClose,
  duas,
  initialIndex = 0,
  checked,
  onToggle,
  dark,
  soundEnabled = true,
}: DhikrFlowModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [arabicFontSize, setArabicFontSize] = useState<'normal' | 'large' | 'huge'>('large');
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const validIndex = Math.max(0, Math.min(initialIndex, (duas.length || 1) - 1));
      queueMicrotask(() => {
        setCurrentIndex(validIndex);
        setIsFinished(false);
      });
    }
  }, [isOpen, initialIndex, duas.length]);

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
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const isCurrentChecked = currentDua ? !!checked[currentDua.id] : false;
  const [tapCount, setTapCount] = useState<number>(isCurrentChecked ? targetCount : 0);

  useEffect(() => {
    if (currentDua) {
      queueMicrotask(() => {
        setTapCount(checked[currentDua.id] ? targetCount : 0);
      });
    }
  }, [currentDua, checked, targetCount]);

  useEffect(() => {
    stopDuaAudio();
    queueMicrotask(() => setIsAudioPlaying(false));
  }, [currentIndex, isOpen]);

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
    if (currentIndex < duas.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsFinished(true);
    }
  }, [currentIndex, duas.length]);

  const handlePrev = useCallback(() => {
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
    setTapCount(next);

    if (next >= targetCount) {
      if (soundEnabled) playComplete();
      if (!isCurrentChecked) {
        onToggle(currentDua.id, false);
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([30, 40, 50]);
        } catch {}
      }
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        handleNext();
      }, 550);
    } else {
      if (soundEnabled) playCheck();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch {}
      }
    }
  }, [currentDua, tapCount, targetCount, soundEnabled, isCurrentChecked, onToggle, handleNext]);

  const handleCompleteAll = useCallback(() => {
    if (!currentDua) return;

    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
    }

    setTapCount(targetCount);

    if (soundEnabled) playComplete();
    if (!isCurrentChecked) {
      onToggle(currentDua.id, false);
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([30, 40, 50]);
      } catch {}
    }

    advanceTimerRef.current = setTimeout(() => {
      handleNext();
    }, 600);
  }, [currentDua, targetCount, soundEnabled, isCurrentChecked, onToggle, handleNext]);

  const handleResetCount = useCallback(() => {
    if (!currentDua) return;
    setTapCount(0);
    if (isCurrentChecked) {
      onToggle(currentDua.id, soundEnabled);
    }
  }, [currentDua, isCurrentChecked, onToggle, soundEnabled]);

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, handleTap, handleNext, handlePrev, onClose, isLargeCount, tapCount, targetCount, handleCompleteAll]);

  if (!isOpen) return null;

  const totalCompletedInRoutine = duas.filter((d) => !!checked[d.id]).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adhkār recitation reader"
      className="fixed inset-0 z-50 flex flex-col bg-bg-page text-ink overflow-y-auto"
      data-theme={dark ? 'onyx' : 'marble'}
    >
      {/* Top Bar */}
      <header className="border-b border-vein bg-bg-page px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-4)] shrink-0">
        <div className="mx-auto max-w-[var(--content-max)] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="pk-display text-[24px] font-bold text-ink m-0 truncate">
              {currentDua ? currentDua.title : 'Daily adhkār'}
            </h2>
            <p className="text-[13px] text-ink-subtle m-0">
              {duas.length > 0
                ? `${currentIndex + 1} of ${duas.length} readings · ${totalCompletedInRoutine} completed`
                : 'Daily adhkār'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTransliteration((s) => !s)}
              className={`min-h-[var(--tap-min)] border-[1.5px] px-3 py-1.5 text-[13px] font-medium cursor-pointer ${
                showTransliteration
                  ? 'border-lapis bg-lapis-tint text-lapis'
                  : 'border-vein bg-bg-raised text-ink-muted'
              }`}
              title="Toggle transliteration"
            >
              Transliteration
            </button>

            <button
              type="button"
              onClick={() =>
                setArabicFontSize((s) => (s === 'normal' ? 'large' : s === 'large' ? 'huge' : 'normal'))
              }
              className="min-h-[var(--tap-min)] min-w-[var(--tap-min)] border-[1.5px] border-vein bg-bg-raised px-3 text-[13px] font-medium text-ink cursor-pointer hover:border-frame"
              title={`Font size (${arabicFontSize})`}
            >
              A±
            </button>

            <button
              type="button"
              onClick={onClose}
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer"
              title="Close (Esc)"
              aria-label="Close"
            >
              <CloseOutlineIcon />
            </button>
          </div>
        </div>

        {/* Hairline Step Progress */}
        <div className="mx-auto max-w-[var(--content-max)] mt-3 flex items-center gap-1.5 overflow-x-auto">
          {duas.map((d, idx) => {
            const isDone = !!checked[d.id];
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setIsFinished(false);
                  setCurrentIndex(idx);
                }}
                aria-label={`${idx + 1}. ${d.title}`}
                className={`h-1.5 flex-1 min-w-3 cursor-pointer border-0 p-0 ${
                  isCurrent
                    ? 'bg-lapis'
                    : isDone
                      ? 'bg-carnelian'
                      : 'bg-vein hover:bg-rule'
                }`}
                title={`${idx + 1}. ${d.title}`}
              />
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col justify-center px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-8)]">
        {isFinished ? (
          <div className="pk-frame pk-frame--raised mx-auto max-w-xl text-center">
            <div className="mx-auto mb-4 flex justify-center">
              <InlayFlower tone="carnelian" size={28} />
            </div>

            <h3 className="pk-display text-[30px] font-bold text-ink m-0">
              All readings finished
            </h3>

            <p className="mt-3 text-[15px] text-ink-muted leading-relaxed">
              {totalCompletedInRoutine} of {duas.length} adhkār completed in this set.
            </p>

            <div className="mt-[var(--space-6)] flex flex-wrap items-center justify-center gap-[var(--space-3)]">
              <button
                type="button"
                onClick={() => {
                  setIsFinished(false);
                  setCurrentIndex(0);
                }}
                className="pk-btn pk-btn--outline"
              >
                Read again
              </button>

              <button
                type="button"
                onClick={onClose}
                className="pk-btn pk-btn--primary"
              >
                Return to Adhkār
              </button>
            </div>
          </div>
        ) : currentDua ? (
          <div className="mx-auto w-full max-w-[46rem] space-y-[var(--space-5)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-subtle">
              <span>
                {currentDua.category === 'quran' ? 'Qur’an' : 'Adhkār'} · {currentDua.session.join(', ')}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAudioToggle}
                  className="pk-btn pk-btn--outline !py-2 !px-4 text-[13px]"
                >
                  {isAudioPlaying ? 'Stop audio' : 'Listen'}
                </button>

                {isLargeCount && tapCount < targetCount && (
                  <button
                    type="button"
                    onClick={handleCompleteAll}
                    className="pk-btn pk-btn--outline !py-2 !px-4 text-[13px] border-lapis text-lapis"
                    title={`Complete all ${targetCount} recitations at once`}
                  >
                    Complete All ({targetCount}×)
                  </button>
                )}

                {tapCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetCount}
                    className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] text-[13px]"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <DhikrCard
              arabic={currentDua.ar}
              meaning={currentDua.en}
              transliteration={showTransliteration ? currentDua.transliteration : undefined}
              countCurrent={tapCount}
              countTarget={targetCount}
              arabicSize={arabicFontSize}
              onTapCount={handleTap}
              onBack={handlePrev}
              disableBack={currentIndex === 0}
              backLabel="Back"
              onNext={targetCount > 1 && tapCount < targetCount ? handleTap : handleNext}
              nextLabel={
                targetCount > 1 && tapCount < targetCount
                  ? 'Count, next'
                  : currentIndex < duas.length - 1
                    ? 'Read, next'
                    : 'Read'
              }
            />

            {isLargeCount && tapCount < targetCount && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCompleteAll}
                  className="pk-btn pk-btn--quiet text-[14px]"
                >
                  Complete all ({targetCount}×)
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
