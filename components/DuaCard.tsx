'use client';

import { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Copy,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface DuaCardProps {
  dua: Dua;
  checked: boolean;
  onToggle: (id: string, soundEnabled?: boolean) => void;
  onDelete?: (id: string) => void;
  onOpenFocus?: (dua: Dua) => void;
  dark: boolean;
  soundEnabled?: boolean;
}

export default function DuaCard({
  dua,
  checked,
  onToggle,
  onDelete,
  onOpenFocus,
  soundEnabled = true,
}: DuaCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [arabicFontSize, setArabicFontSize] = useState<'normal' | 'large' | 'huge'>('normal');

  const targetCount: number =
    typeof dua.count === 'string'
      ? parseInt(dua.count, 10) || 1
      : typeof dua.count === 'number'
        ? dua.count
        : 1;
  const [localTapCount, setLocalTapCount] = useState<number>(checked ? targetCount : 0);
  const tapCount = checked ? targetCount : Math.min(localTapCount, targetCount - 1);

  const handleAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      stopDuaAudio();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      speakArabicText(dua.ar, {
        onEnd: () => setIsPlaying(false),
        onError: () => setIsPlaying(false),
      });
    }
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const textToCopy = `${dua.title}\n\n${dua.ar}\n\n${dua.transliteration}\n\n"${dua.en}"\n\n— via Dhikrly`;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const cycleFontSize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setArabicFontSize((prev) => (prev === 'normal' ? 'large' : prev === 'large' ? 'huge' : 'normal'));
  };

  const handleBeadTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (checked) {
      onToggle(dua.id, soundEnabled);
      setLocalTapCount(0);
      return;
    }

    const nextCount = tapCount + 1;
    if (nextCount >= targetCount) {
      setLocalTapCount(targetCount);
      if (soundEnabled) playComplete();
      onToggle(dua.id, false);
      if ('vibrate' in navigator) {
        try { navigator.vibrate([30, 50, 30]); } catch {}
      }
    } else {
      setLocalTapCount(nextCount);
      if (soundEnabled) playCheck();
      if ('vibrate' in navigator) {
        try { navigator.vibrate(15); } catch {}
      }
    }
  };

  const arabicSizeClasses =
    arabicFontSize === 'huge'
      ? 'text-2xl sm:text-3xl leading-[2.4] sm:leading-[2.6]'
      : arabicFontSize === 'large'
        ? 'text-xl sm:text-2xl leading-[2.2] sm:leading-[2.4]'
        : 'text-lg sm:text-xl leading-[2.1] sm:leading-[2.3]';

  return (
    <article
      className={`z-tile relative transition-colors ${
        checked ? 'border-cobalt/45 bg-cobalt-soft/45' : ''
      }`}
    >
      {/* Card Header: Star, Tags, Audio, Size, Copy, Actions */}
      <div className="flex items-start justify-between gap-3 p-4 sm:p-5 pb-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <KhatamStar
            state={checked ? 'prayed' : dua.priority ? 'next' : 'later'}
            size={20}
            className="shrink-0"
          />

          <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-medium text-cobalt">
            {dua.category === 'quran' ? "Qur'ān" : dua.category === 'athkar' ? 'Adhkār' : "Du'ā’"}
          </span>

          {dua.session.map((s) => (
            <span
              key={s}
              className="rounded-full border border-hairline bg-page px-2.5 py-0.5 text-[11px] text-ink-2"
            >
              {s}
            </span>
          ))}

          {targetCount > 1 && (
            <span className="rounded-full bg-saffron-soft px-2.5 py-0.5 text-[11px] font-medium text-ink tabular-nums">
              {checked ? `${targetCount}× done` : `${tapCount} of ${targetCount}`}
            </span>
          )}

          {dua.custom && (
            <span className="rounded-full border border-hairline bg-page px-2.5 py-0.5 text-[11px] text-ink-2">
              Custom
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleFontSize}
            title={`Adjust Arabic font size (${arabicFontSize})`}
            aria-label={`Adjust Arabic font size (${arabicFontSize})`}
            className="grid h-8 w-8 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-cobalt text-xs font-medium transition-colors cursor-pointer"
          >
            A±
          </button>

          <button
            type="button"
            onClick={handleAudio}
            title={isPlaying ? 'Stop recitation' : 'Listen to recitation'}
            aria-label={isPlaying ? 'Stop recitation' : 'Listen to recitation'}
            className={`flex h-8 items-center justify-center gap-1 rounded-full border px-2.5 transition-colors cursor-pointer ${
              isPlaying
                ? 'border-cobalt bg-cobalt text-white'
                : 'border-hairline bg-page text-ink-2 hover:text-cobalt'
            }`}
          >
            {isPlaying ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Copied' : 'Copy text'}
            aria-label={copied ? 'Copied' : 'Copy text'}
            className={`grid h-8 w-8 place-items-center rounded-full border transition-colors cursor-pointer ${
              copied
                ? 'border-mint bg-mint text-cobalt-deep'
                : 'border-hairline bg-page text-ink-2 hover:text-cobalt'
            }`}
          >
            {copied ? <KhatamStar state="qibla" size={14} /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          {onOpenFocus && (
            <button
              type="button"
              onClick={() => onOpenFocus(dua)}
              title="Open in full reader"
              aria-label="Open in full reader"
              className="grid h-8 w-8 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-cobalt transition-colors cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}

          {dua.custom && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(dua.id)}
              aria-label="Delete custom du'ā"
              className="grid h-8 w-8 place-items-center rounded-full border border-hairline bg-page text-ink-3 hover:text-garnet transition-colors cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Titles */}
      <div className="px-4 sm:px-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pb-3 border-b border-hairline">
          <h3 className="font-display text-base sm:text-lg font-semibold tracking-tight text-ink">
            {dua.title}
          </h3>
          {dua.titleAr && (
            <span className="arabic-ui text-sm text-ink-3" dir="rtl" lang="ar">
              {dua.titleAr}
            </span>
          )}
        </div>
      </div>

      {/* Sacred Scripture Body in Amiri */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="rounded-[18px] bg-page border border-hairline p-4 sm:p-5">
          <p
            className={`font-quran text-right font-normal select-text text-ink ${arabicSizeClasses}`}
            dir="rtl"
            lang="ar"
            translate="no"
          >
            {dua.ar}
          </p>
        </div>

        {expanded && (
          <div className="space-y-2 pt-1">
            {dua.transliteration && (
              <p className="text-xs sm:text-sm leading-relaxed italic text-cobalt">
                {dua.transliteration}
              </p>
            )}

            {dua.en && (
              <p className="text-xs sm:text-sm leading-relaxed text-ink-2">
                {dua.en}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 pb-4 pt-2 border-t border-hairline">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink cursor-pointer"
        >
          <span>{expanded ? 'Hide details' : 'Show details'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {targetCount > 1 && !checked && (
            <button
              type="button"
              onClick={handleBeadTap}
              title={`Tap to count (${tapCount}/${targetCount})`}
              aria-label={`Tap to count (${tapCount} of ${targetCount})`}
              className="z-pill bg-saffron text-on-saffron h-9 px-3.5 text-xs font-semibold tabular-nums"
            >
              Tap ({tapCount} / {targetCount})
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggle(dua.id, soundEnabled)}
            aria-label={checked ? 'Completed. Click to undo.' : 'Mark done'}
            className={`z-pill h-9 px-3.5 text-xs ${
              checked ? 'z-pill-ghost border-cobalt/40 text-cobalt' : 'z-pill-primary'
            }`}
          >
            <KhatamStar state={checked ? 'prayed' : 'brand'} size={14} />
            <span>{checked ? 'Done' : targetCount > 1 ? 'Mark done' : 'Done'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
