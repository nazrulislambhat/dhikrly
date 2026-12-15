'use client';

import { useState } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';

interface QuranLoopModalProps {
  dark: boolean;
  isOpen: boolean;
  onClose: () => void;
  surahNumber: number;
  surahName: string;
  totalVerses: number;
  activeAyah: number | null;
  repeatCountTarget: number;
  onSetRepeatCountTarget: (count: number) => void;
  rangeLoopActive: boolean;
  rangeStartAyah: number;
  rangeEndAyah: number;
  rangeLoopTarget: number;
  onStartRangeLoop: (start: number, end: number, loopTarget: number) => void;
  onStopRangeLoop: () => void;
}

const REPEAT_OPTIONS = [
  { label: 'Off (1×)', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '10×', value: 10 },
  { label: '∞ Loop', value: -1 },
];

export default function QuranLoopModal({
  isOpen,
  onClose,
  surahNumber,
  surahName,
  totalVerses,
  activeAyah,
  repeatCountTarget,
  onSetRepeatCountTarget,
  rangeLoopActive,
  rangeStartAyah,
  rangeEndAyah,
  rangeLoopTarget,
  onStartRangeLoop,
  onStopRangeLoop,
}: QuranLoopModalProps) {
  const [activeTab, setActiveTab] = useState<'single' | 'range'>(rangeLoopActive ? 'range' : 'single');
  const [startInput, setStartInput] = useState<number>(rangeStartAyah || activeAyah || 1);
  const [endInput, setEndInput] = useState<number>(rangeEndAyah || Math.min(totalVerses, (activeAyah || 1) + 4));
  const [selectedRangeTarget, setSelectedRangeTarget] = useState<number>(rangeLoopTarget || 3);

  if (!isOpen) return null;

  const handleStartRange = () => {
    const s = Math.max(1, Math.min(startInput, totalVerses));
    const e = Math.max(s, Math.min(endInput, totalVerses));
    onStartRangeLoop(s, e, selectedRangeTarget);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Audio Looping & Repeat"
        className="pk-frame pk-frame--raised relative w-full max-w-md bg-bg-raised p-6 text-ink shadow-overlay"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <InlayFlower size={22} stroke="var(--lapis)" center="var(--jasper)" />
            <div>
              <h2 className="font-display text-lg font-medium text-ink">
                Audio Looping &amp; Repeat
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                {surahName} (Surah {surahNumber} · {totalVerses} Ayahs)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
            aria-label="Close"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="mt-4 grid grid-cols-2 border border-line bg-bg">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`min-h-[44px] border-r border-line text-xs font-medium transition-colors ${
              activeTab === 'single'
                ? 'bg-carnelian-wash text-carnelian'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            Single Ayah Repeat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('range')}
            className={`min-h-[44px] text-xs font-medium transition-colors ${
              activeTab === 'range'
                ? 'bg-carnelian-wash text-carnelian'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            Verse Range Loop
          </button>
        </div>

        {/* Tab 1: Single Ayah Repeat */}
        {activeTab === 'single' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-ink-3">
              Repeats each verse a set number of times for deep listening and memorization.
            </p>

            <div className="grid grid-cols-5 gap-1.5">
              {REPEAT_OPTIONS.map((opt) => {
                const isSelected = repeatCountTarget === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onSetRepeatCountTarget(opt.value);
                      if (rangeLoopActive) onStopRangeLoop();
                    }}
                    className={`min-h-[44px] border px-1 text-center font-mono text-xs transition-colors ${
                      isSelected
                        ? 'border-lapis bg-lapis text-on-accent'
                        : 'border-line bg-bg text-ink hover:border-line-strong'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="border border-line bg-bg p-3.5 text-xs text-ink-3">
              Tip: Set to <strong className="font-medium text-ink">3×</strong> or{' '}
              <strong className="font-medium text-ink">5×</strong> while following the Arabic script to memorize new passages.
            </div>
          </div>
        )}

        {/* Tab 2: Verse Range Loop */}
        {activeTab === 'range' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-ink-3">
              Specify a verse interval (e.g. Ayah 1 to 5) and loop it continuously until memorized.
            </p>

            {/* Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  From Ayah
                </label>
                <input
                  type="number"
                  min={1}
                  max={totalVerses}
                  value={startInput}
                  onChange={(e) => setStartInput(Math.max(1, Math.min(totalVerses, Number(e.target.value))))}
                  className="pk-field__input w-full text-center font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  To Ayah
                </label>
                <input
                  type="number"
                  min={1}
                  max={totalVerses}
                  value={endInput}
                  onChange={(e) => setEndInput(Math.max(1, Math.min(totalVerses, Number(e.target.value))))}
                  className="pk-field__input w-full text-center font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Range repetition times */}
            <div>
              <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Loop Repetitions
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {REPEAT_OPTIONS.map((opt) => {
                  const isSelected = selectedRangeTarget === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedRangeTarget(opt.value)}
                      className={`min-h-[44px] border px-1 text-center font-mono text-xs transition-colors ${
                        isSelected
                          ? 'border-lapis bg-lapis text-on-accent'
                          : 'border-line bg-bg text-ink hover:border-line-strong'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStartInput(1);
                  setEndInput(Math.min(5, totalVerses));
                }}
                className="min-h-[36px] border border-line bg-bg px-3 text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
              >
                Ayahs 1–{Math.min(5, totalVerses)}
              </button>
              {totalVerses >= 10 && (
                <button
                  type="button"
                  onClick={() => {
                    setStartInput(1);
                    setEndInput(10);
                  }}
                  className="min-h-[36px] border border-line bg-bg px-3 text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
                >
                  Ayahs 1–10
                </button>
              )}
              {activeAyah && (
                <button
                  type="button"
                  onClick={() => {
                    setStartInput(activeAyah);
                    setEndInput(Math.min(totalVerses, activeAyah + 4));
                  }}
                  className="min-h-[36px] border border-line bg-bg px-3 text-[11px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
                >
                  Current + 4 Ayahs
                </button>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleStartRange}
                className="pk-btn pk-btn--primary min-h-[44px] flex-1 text-xs"
              >
                <span>Start Range Loop ({startInput} to {endInput})</span>
              </button>

              {rangeLoopActive && (
                <button
                  type="button"
                  onClick={() => {
                    onStopRangeLoop();
                    onClose();
                  }}
                  className="min-h-[44px] border border-carnelian bg-carnelian-wash px-4 text-xs font-medium text-carnelian"
                >
                  Stop Loop
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
