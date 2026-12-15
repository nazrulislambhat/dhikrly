'use client';

import { useState, useEffect } from 'react';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CheckOutlineIcon } from '@/components/parchinkari/Icons';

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
  dark,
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
  const [tapCount, setTapCount] = useState<number>(checked ? targetCount : 0);

  useEffect(() => {
    queueMicrotask(() => {
      setTapCount(checked ? targetCount : 0);
    });
  }, [checked, targetCount]);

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
    } catch {
      // Ignore clipboard failure
    }
  };

  const cycleFontSize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setArabicFontSize((prev) =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'huge' : 'normal',
    );
  };

  const handleBeadTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (checked) {
      onToggle(dua.id, soundEnabled);
      setTapCount(0);
      return;
    }

    const nextCount = tapCount + 1;
    if (nextCount >= targetCount) {
      setTapCount(targetCount);
      if (soundEnabled) playComplete();
      onToggle(dua.id, false);
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate([30, 50, 30]);
        } catch {}
      }
    } else {
      setTapCount(nextCount);
      if (soundEnabled) playCheck();
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch {}
      }
    }
  };

  const arabicSizeClass =
    arabicFontSize === 'huge'
      ? 'text-[34px] sm:text-[38px] leading-[1.95]'
      : arabicFontSize === 'large'
        ? 'text-[30px] sm:text-[34px] leading-[1.95]'
        : 'text-[26px] sm:text-[30px] leading-[1.95]';

  return (
    <article
      data-theme={dark ? 'onyx' : 'marble'}
      className={`border-[1.5px] bg-bg-raised text-ink transition-colors ${
        checked
          ? 'border-carnelian'
          : dua.priority
            ? 'border-frame'
            : 'border-vein hover:border-frame'
      }`}
    >
      {/* Top Meta & Tool Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vein px-[var(--space-5)] py-[var(--space-3)]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <InlayFlower tone={checked ? 'carnelian' : 'lapis'} size={16} />
          <span className="pk-badge pk-badge--later">
            {dua.category === 'quran'
              ? 'Qur’an'
              : dua.category === 'athkar'
                ? 'Adhkār'
                : 'Duʿā'}
          </span>
          {dua.session.map((s) => (
            <span key={s} className="text-[13px] text-ink-subtle">
              {s}
            </span>
          ))}
          {targetCount > 1 && (
            <span
              className={`pk-badge ${
                checked ? 'pk-badge--prayed' : 'pk-badge--next'
              }`}
            >
              {checked ? `${targetCount}× read` : `${tapCount} of ${targetCount}`}
            </span>
          )}
          {dua.custom && <span className="pk-badge pk-badge--later">Custom</span>}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={cycleFontSize}
            title={`Adjust Arabic size (${arabicFontSize})`}
            aria-label={`Adjust Arabic size (${arabicFontSize})`}
            className="min-h-[var(--tap-min)] min-w-[var(--tap-min)] px-2 bg-transparent border border-transparent text-[13px] font-medium text-ink-muted hover:border-vein hover:text-ink cursor-pointer"
          >
            A±
          </button>

          <button
            type="button"
            onClick={handleAudio}
            title={isPlaying ? 'Stop recitation' : 'Listen'}
            aria-label={isPlaying ? 'Stop recitation' : 'Listen'}
            className={`min-h-[var(--tap-min)] px-2.5 bg-transparent border text-[13px] font-medium cursor-pointer ${
              isPlaying
                ? 'border-lapis text-lapis font-semibold'
                : 'border-transparent text-ink-muted hover:border-vein hover:text-ink'
            }`}
          >
            {isPlaying ? 'Stop' : 'Listen'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Copied' : 'Copy'}
            aria-label={copied ? 'Copied' : 'Copy remembrance'}
            className={`min-h-[var(--tap-min)] px-2.5 bg-transparent border text-[13px] font-medium cursor-pointer ${
              copied
                ? 'border-malachite text-malachite font-semibold'
                : 'border-transparent text-ink-muted hover:border-vein hover:text-ink'
            }`}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>

          {onOpenFocus && (
            <button
              type="button"
              onClick={() => onOpenFocus(dua)}
              title="Open in DhikrCard reader"
              aria-label="Open in full card reader"
              className="min-h-[var(--tap-min)] px-2.5 bg-transparent border border-transparent text-[13px] font-medium text-lapis hover:border-vein cursor-pointer"
            >
              Read card
            </button>
          )}

          {dua.custom && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(dua.id)}
              aria-label="Delete custom remembrance"
              className="min-h-[var(--tap-min)] min-w-[var(--tap-min)] px-2 bg-transparent border-0 text-[14px] text-carnelian cursor-pointer"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Title Row */}
      <div className="px-[var(--space-5)] pt-[var(--space-4)] flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
        <h3
          className={`pk-display text-[22px] sm:text-[24px] font-bold leading-snug m-0 ${
            checked ? 'text-carnelian' : 'text-ink'
          }`}
        >
          {dua.title}
        </h3>
        {dua.titleAr && (
          <span className="pk-ar text-[18px] text-ink-subtle" dir="rtl" lang="ar">
            {dua.titleAr}
          </span>
        )}
      </div>

      {/* Arabic & Meaning Body */}
      <div className="px-[var(--space-5)] py-[var(--space-4)] space-y-4">
        <div className="border-y border-vein bg-bg-panel px-[var(--space-4)] py-[var(--space-5)]">
          <p
            className={`pk-ar text-right select-text m-0 ${arabicSizeClass} text-ink`}
            dir="rtl"
            lang="ar"
            translate="no"
          >
            {dua.ar}
          </p>
        </div>

        {expanded && (
          <div className="space-y-2">
            {dua.transliteration && (
              <p className="text-[14px] leading-relaxed text-ink-muted m-0">
                {dua.transliteration}
              </p>
            )}
            {dua.en && (
              <p className="font-display italic text-[20px] leading-[1.4] text-ink m-0">
                {dua.en}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-vein px-[var(--space-5)] py-[var(--space-3)]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] !py-0 text-[13px]"
        >
          {expanded ? 'Hide translation details' : 'Show translation details'}
        </button>

        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          {targetCount > 1 && !checked && (
            <button
              type="button"
              onClick={handleBeadTap}
              title={`Count (${tapCount}/${targetCount})`}
              aria-label={`Count (${tapCount} of ${targetCount})`}
              className="pk-btn pk-btn--outline !py-2 !px-4 text-[14px] border-lapis text-lapis"
            >
              Count {tapCount} of {targetCount}
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggle(dua.id, soundEnabled)}
            aria-label={checked ? 'Read. Click to undo.' : 'Mark read'}
            className={`pk-btn !py-2 !px-4 text-[14px] ${
              checked
                ? 'bg-carnelian text-white border-carnelian'
                : 'pk-btn--outline'
            }`}
          >
            {checked ? (
              <>
                <CheckOutlineIcon className="h-4 w-4" />
                <span>Read</span>
              </>
            ) : (
              <span>{targetCount > 1 ? 'Complete' : 'Done'}</span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
