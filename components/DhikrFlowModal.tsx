'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';
import { Button } from '@/components/ui';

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
      aria-label={currentDua ? `Reading: ${currentDua.title}` : 'Adhkār reading'}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
    >
      <div className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-bg sm:h-[92vh] sm:max-h-[860px] sm:rounded-[var(--radius-card)] sm:shadow-[var(--shadow-dialog)]">
        <header className="shrink-0 px-[var(--gutter)] pt-[max(14px,env(safe-area-inset-top))] pb-3">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-[16px] font-semibold text-tint cursor-pointer"
            >
              Close
            </button>
            <span className="text-[15px] font-medium text-ink-2 tabular-nums">
              {duas.length > 0 ? `${currentIndex + 1} of ${duas.length}` : 'Adhkār'}
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-pressed={showTransliteration}
                onClick={() => setShowTransliteration((v) => !v)}
                className={`text-[15px] font-semibold cursor-pointer ${showTransliteration ? 'text-tint' : 'text-ink-2'}`}
              >
                Latin
              </button>
              <button
                type="button"
                onClick={() =>
                  setArabicFontSize((v) => (v === 'normal' ? 'large' : v === 'large' ? 'huge' : 'normal'))
                }
                aria-label={`Arabic text size: ${arabicFontSize}. Change size`}
                className="text-[15px] font-semibold text-ink-2 cursor-pointer"
              >
                Size
              </button>
            </div>
          </div>
          <div className="mt-2 z-bar">
            <span style={{ width: `${routinePct}%` }} />
          </div>
        </header>

        <div className="flex flex-1 flex-col items-center justify-between gap-6 overflow-y-auto px-[var(--gutter)] py-6">
          {isFinished ? (
            <div className="my-auto w-full max-w-md text-center">
              <h3 className="text-[28px] font-bold tracking-tight text-ink">Set complete</h3>
              <p className="mt-2 text-[16px] text-ink-2 leading-relaxed">
                {totalCompletedInRoutine} of {duas.length} readings completed in this session.
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Button
                  variant="soft"
                  onClick={() => {
                    setIsFinished(false);
                    setCurrentIndex(0);
                  }}
                >
                  Read again
                </Button>
                <Button onClick={onClose}>Back to Adhkār</Button>
              </div>
            </div>
          ) : currentDua ? (
            <>
              <div key={currentIndex} className="w-full text-fade">
                <p className="text-[15px] font-semibold text-ink-2">{currentDua.title}</p>
                <p
                  className={`mt-4 text-right font-quran text-ink select-text ${arabicSizeClasses}`}
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {currentDua.ar}
                </p>
                {showTransliteration && currentDua.transliteration && (
                  <p className="mt-4 text-[15px] italic text-ink-2 leading-relaxed">
                    {currentDua.transliteration}
                  </p>
                )}
                <p className="mt-3 text-[17px] text-ink leading-relaxed">{currentDua.en}</p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-[15px]">
                  <span className="text-ink-2">
                    Recite {targetCount} {targetCount === 1 ? 'time' : 'times'}
                  </span>
                  <button
                    type="button"
                    onClick={handleAudioToggle}
                    className="font-semibold text-tint cursor-pointer"
                  >
                    {isAudioPlaying ? 'Stop audio' : 'Listen'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleTap}
                  className="relative grid h-[180px] w-[180px] place-items-center rounded-full bg-tint text-on-tint cursor-pointer"
                  aria-label={`Count: ${tapCount} of ${targetCount}. Tap to count or press Spacebar`}
                >
                  {tapCount > 0 && <span key={tapCount} aria-hidden="true" className="tap-pulse" />}
                  <span className="flex flex-col items-center select-none">
                    <span className="s-number text-[56px]">
                      <span key={tapCount} className={tapCount > 0 ? 'num-bump' : undefined}>
                        {tapCount}
                      </span>
                    </span>
                    <span className="mt-1 text-[14px] font-medium opacity-80 tabular-nums">
                      of {targetCount}
                    </span>
                  </span>
                </button>
                <div className="flex flex-wrap items-center justify-center gap-4 text-[14px] text-ink-2">
                  <span>Tap or press Space</span>
                  {tapCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetCount}
                      className="font-semibold text-tint cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  {isLargeCount && tapCount < targetCount && (
                    <button
                      type="button"
                      onClick={handleCompleteAll}
                      aria-label={`Complete All (${targetCount}×)`}
                      className="font-semibold text-tint cursor-pointer"
                    >
                      Complete all ({targetCount}×)
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {!isFinished && currentDua && (
          <footer className="flex shrink-0 items-center gap-3 border-t border-line px-[var(--gutter)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <Button variant="soft" onClick={handlePrev} disabled={currentIndex === 0}>
              Previous
            </Button>
            <Button className="flex-1" onClick={handleTap}>
              {tapCount >= targetCount
                ? currentIndex < duas.length - 1
                  ? 'Next reading'
                  : 'Finish'
                : 'Count'}
            </Button>
          </footer>
        )}
      </div>
    </div>
  );
}
