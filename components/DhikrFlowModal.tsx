'use client';

import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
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

/** Arabic sizes in px, largest first. Fit picks the largest that keeps the reading on screen. */
const SIZES = [34, 31, 28, 25, 23, 21, 19];
const PREFS_KEY = 'dhikrly_reader_prefs_v1';
interface ReaderPrefs {
  meaning: boolean;
  latin: boolean;
  /** null = fit to the screen; otherwise an index into SIZES. */
  size: number | null;
}
function loadPrefs(): ReaderPrefs {
  const base: ReaderPrefs = { meaning: true, latin: false, size: null };
  if (typeof window === 'undefined') return base;
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<ReaderPrefs> | null;
    if (!raw) return base;
    return {
      meaning: raw.meaning !== false,
      latin: raw.latin === true,
      size: typeof raw.size === 'number' && raw.size >= 0 && raw.size < SIZES.length ? raw.size : null,
    };
  } catch {
    return base;
  }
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
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs);
  const [fitPx, setFitPx] = useState(SIZES[2]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const arabicRef = useRef<HTMLParagraphElement>(null);
  const updatePrefs = useCallback((patch: Partial<ReaderPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Private mode: keep it for this session only.
      }
      return next;
    });
  }, []);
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

  // Fit: try sizes from largest down until the whole reading fits its frame.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const arabic = arabicRef.current;
    if (!scroller || !arabic || prefs.size !== null) return;
    const fit = () => {
      let chosen = SIZES[SIZES.length - 1];
      for (const px of SIZES) {
        arabic.style.fontSize = `${px}px`;
        if (scroller.scrollHeight <= scroller.clientHeight + 1) {
          chosen = px;
          break;
        }
      }
      arabic.style.fontSize = `${chosen}px`;
      setFitPx(chosen);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [currentIndex, prefs.size, prefs.meaning, prefs.latin, isFinished]);

  const arabicPx = prefs.size === null ? fitPx : SIZES[prefs.size];
  const sizeIndex = prefs.size ?? Math.max(0, SIZES.indexOf(fitPx));
  const stepSize = (dir: 1 | -1) => {
    // SIZES runs largest first, so a larger size is a smaller index.
    const next = Math.min(SIZES.length - 1, Math.max(0, sizeIndex - dir));
    updatePrefs({ size: next });
  };

  const totalCompletedInRoutine = duas.filter((d) => !!checked[d.id]).length;
  const routinePct = Math.round(((currentIndex + 1) / (duas.length || 1)) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentDua ? `Reading: ${currentDua.title}` : 'Adhkār reading'}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
    >
      <div className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-bg sm:h-[92vh] sm:max-h-[860px] sm:rounded-[var(--radius-card)] sm:shadow-[var(--shadow-dialog)]">
        <header className="shrink-0 px-[var(--gutter)] pt-[max(14px,env(safe-area-inset-top))] pb-2">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <button type="button" onClick={onClose} className="s-quiet text-[16px]">
              Close
            </button>
            <span className="text-[15px] font-medium text-ink-2 tabular-nums">
              {duas.length > 0 ? `${currentIndex + 1} of ${duas.length}` : 'Adhkār'}
            </span>
            <span className="w-[52px]" aria-hidden="true" />
          </div>
          <div className="mt-2 z-bar">
            <span style={{ width: `${routinePct}%` }} />
          </div>
          {!isFinished && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                aria-pressed={prefs.meaning}
                onClick={() => updatePrefs({ meaning: !prefs.meaning })}
                className={`z-chip ${prefs.meaning ? 'is-on' : ''}`}
              >
                Meaning
              </button>
              <button
                type="button"
                aria-pressed={prefs.latin}
                onClick={() => updatePrefs({ latin: !prefs.latin })}
                className={`z-chip ${prefs.latin ? 'is-on' : ''}`}
              >
                Latin
              </button>
              {prefs.size !== null && (
                <button type="button" onClick={() => updatePrefs({ size: null })} className="z-chip">
                  Fit
                </button>
              )}
              <span className="flex-1" />
              <div className="inline-flex items-center rounded-full border border-line" role="group" aria-label="Arabic text size">
                <button
                  type="button"
                  onClick={() => stepSize(-1)}
                  disabled={sizeIndex >= SIZES.length - 1}
                  aria-label="Smaller Arabic text"
                  className="grid h-10 w-11 place-items-center text-[13px] font-semibold text-ink disabled:text-ink-3"
                >
                  A
                </button>
                <span className="h-5 w-px bg-line" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => stepSize(1)}
                  disabled={sizeIndex <= 0}
                  aria-label="Larger Arabic text"
                  className="grid h-10 w-11 place-items-center text-[19px] font-semibold text-ink disabled:text-ink-3"
                >
                  A
                </button>
              </div>
            </div>
          )}
        </header>

        {isFinished ? (
          <div className="flex flex-1 items-center justify-center px-[var(--gutter)] py-6">
            <div className="w-full max-w-md text-center">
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
          </div>
        ) : currentDua ? (
          <>
            <div className="relative min-h-0 flex-1">
              <div ref={scrollerRef} className="h-full overflow-y-auto px-[var(--gutter)] pt-2 pb-6">
                <div key={currentIndex} className="text-fade">
                  <p className="text-[15px] font-semibold text-ink-2">{currentDua.title}</p>
                  <p
                    ref={arabicRef}
                    className="mt-2 text-right font-quran leading-[1.95] text-ink select-text"
                    style={{ fontSize: arabicPx }}
                    dir="rtl"
                    lang="ar"
                    translate="no"
                  >
                    {currentDua.ar}
                  </p>
                  {prefs.latin && currentDua.transliteration && (
                    <p className="mt-3 text-[15px] italic text-ink-2 leading-relaxed">{currentDua.transliteration}</p>
                  )}
                  {prefs.meaning && <p className="mt-3 text-[16px] text-ink leading-relaxed">{currentDua.en}</p>}
                  <div className="mt-3 flex items-center justify-between gap-3 text-[14px]">
                    <span className="text-ink-2">{currentDua.count}</span>
                    <button type="button" onClick={handleAudioToggle} className="s-quiet text-[14px]">
                      {isAudioPlaying ? 'Stop' : 'Listen'}
                    </button>
                  </div>
                </div>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[var(--bg)]" aria-hidden="true" />
            </div>

            <footer className="shrink-0 border-t border-line px-[var(--gutter)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIndex === 0}
                  className="s-btn s-btn--secondary w-[104px] px-3 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleTap}
                  className="relative grid h-[92px] w-[92px] flex-none place-items-center rounded-full bg-tint text-on-tint cursor-pointer"
                  aria-label={`Count: ${tapCount} of ${targetCount}. Tap to count or press Space`}
                >
                  {tapCount > 0 && <span key={tapCount} aria-hidden="true" className="tap-pulse" />}
                  <span className="flex flex-col items-center leading-none select-none">
                    <span className="s-number text-[34px]">
                      <span key={tapCount} className={tapCount > 0 ? 'num-bump' : undefined}>
                        {tapCount}
                      </span>
                    </span>
                    <span className="mt-1 text-[12px] font-medium opacity-85 tabular-nums">of {targetCount}</span>
                  </span>
                </button>
                <button type="button" onClick={handleNext} className="s-btn s-btn--secondary w-[104px] px-3">
                  {currentIndex < duas.length - 1 ? 'Next' : 'Finish'}
                </button>
              </div>
              <div className="mt-2 flex min-h-6 flex-wrap items-center justify-center gap-x-4 text-[13px] text-ink-2">
                <span>{tapCount >= targetCount ? 'Done' : 'Tap to count'}</span>
                {tapCount > 0 && (
                  <button type="button" onClick={handleResetCount} className="s-quiet text-[13px]">
                    Reset
                  </button>
                )}
                {isLargeCount && tapCount < targetCount && (
                  <button
                    type="button"
                    onClick={handleCompleteAll}
                    aria-label={`Complete All (${targetCount}×)`}
                    className="s-quiet text-[13px]"
                  >
                    Complete all ({targetCount}×)
                  </button>
                )}
              </div>
            </footer>
          </>
        ) : null}
      </div>
    </div>
  );
}
