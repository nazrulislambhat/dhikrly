'use client';

import { useState, useEffect } from 'react';
import { Check, CheckCheck, Copy, Maximize2, Trash2, Type, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { Dua } from '@/types';
import { speakArabicText, stopDuaAudio } from '@/lib/duaAudio';
import { playCheck, playComplete } from '@/lib/sounds';

interface DuaCardProps {
  dua: Dua;
  checked: boolean;
  onToggle: (id: string, soundEnabled?: boolean) => void;
  onDelete?: (id: string) => void;
  onOpenFocus?: (dua: Dua) => void;
  /** Kept for callers; the card follows the theme. */
  dark?: boolean;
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
  const [tapCount, setTapCount] = useState<number>(checked ? targetCount : 0);

  // Sync tapCount if parent checked state changes
  useEffect(() => {
    if (checked) {
      setTapCount(targetCount);
    } else {
      setTapCount(0);
    }
  }, [checked, targetCount]);

  const handleAudio = () => {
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

  const handleCopy = async () => {
    try {
      const textToCopy = `${dua.title}\n\n${dua.ar}\n\n${dua.transliteration}\n\n"${dua.en}"\n\n— via Dhikrly`;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard fail
    }
  };

  const cycleFontSize = () => {
    setArabicFontSize((prev) => (prev === 'normal' ? 'large' : prev === 'large' ? 'huge' : 'normal'));
  };

  // Repetition Tap Bead Handler
  const handleBeadTap = () => {
    if (checked) {
      // If already checked, unchecking
      onToggle(dua.id, soundEnabled);
      setTapCount(0);
      return;
    }

    const nextCount = tapCount + 1;
    if (nextCount >= targetCount) {
      setTapCount(targetCount);
      if (soundEnabled) playComplete();
      onToggle(dua.id, false); // already played complete sound
      if ('vibrate' in navigator) {
        try { navigator.vibrate([30, 50, 30]); } catch {}
      }
    } else {
      setTapCount(nextCount);
      if (soundEnabled) playCheck();
      if ('vibrate' in navigator) {
        try { navigator.vibrate(15); } catch {}
      }
    }
  };

  const arabicSizeClasses =
    arabicFontSize === 'huge'
      ? 'text-3xl leading-[2.4]'
      : arabicFontSize === 'large'
        ? 'text-2xl leading-[2.3]'
        : 'text-xl leading-[2.2]';

  const categoryLabel = dua.category === 'quran' ? 'Qurʾān' : dua.category === 'athkar' ? 'Athkār' : 'Duʿāʾ';
  const meta = [
    categoryLabel,
    ...dua.session,
    targetCount > 1 ? `${targetCount} times` : null,
    dua.priority ? 'Priority' : null,
    dua.custom ? 'Yours' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Card
      variant={checked ? 'muted' : undefined}
      className={checked ? 'ring-1 ring-[var(--color-accent)]' : undefined}
    >
      <VStack gap={4} as="article" aria-label={dua.title}>
        <HStack gap={2} hAlign="between" vAlign="start">
          <VStack gap={0.5} className="min-w-0">
            <Heading level={3} className="text-base">
              {dua.title}
            </Heading>
            <Text type="supporting" color="secondary">
              {meta}
            </Text>
          </VStack>
          <HStack gap={0.5} className="shrink-0">
            <IconButton
              label={isPlaying ? 'Stop recitation' : 'Listen'}
              variant="ghost"
              size="sm"
              icon={<Icon icon={isPlaying ? VolumeX : Volume2} size="sm" />}
              onClick={handleAudio}
            />
            <IconButton
              label={copied ? 'Copied' : 'Copy'}
              variant="ghost"
              size="sm"
              icon={<Icon icon={copied ? CheckCheck : Copy} size="sm" />}
              onClick={handleCopy}
            />
            <IconButton
              label={`Arabic text size, ${arabicFontSize}`}
              variant="ghost"
              size="sm"
              icon={<Icon icon={Type} size="sm" />}
              onClick={cycleFontSize}
            />
            {onOpenFocus && (
              <IconButton
                label="Recite in focus mode"
                variant="ghost"
                size="sm"
                icon={<Icon icon={Maximize2} size="sm" />}
                onClick={() => onOpenFocus(dua)}
              />
            )}
            {dua.custom && onDelete && (
              <IconButton
                label="Delete this duʿāʾ"
                variant="ghost"
                size="sm"
                icon={<Icon icon={Trash2} size="sm" />}
                onClick={() => onDelete(dua.id)}
              />
            )}
          </HStack>
        </HStack>

        <p
          className={`text-right font-[family-name:var(--dhikrly-font-arabic)] text-[var(--color-text-primary)] ${arabicSizeClasses}`}
          dir="rtl"
          lang="ar"
          translate="no"
        >
          {dua.ar}
        </p>

        {expanded && (
          <VStack gap={2}>
            {dua.transliteration && <Text color="secondary">{dua.transliteration}</Text>}
            {dua.en && <Text as="p">{dua.en}</Text>}
            {(dua.source || dua.narrator) && (
              <Text type="supporting" color="secondary">
                {[dua.source, dua.narrator].filter(Boolean).join(', ')}
              </Text>
            )}
          </VStack>
        )}

        <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
          <Button
            label={expanded ? 'Hide meaning' : 'Show meaning'}
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
          />
          <HStack gap={2}>
            {targetCount > 1 && !checked && (
              <Button
                label={`Count, ${tapCount} of ${targetCount}`}
                variant="secondary"
                size="sm"
                onClick={handleBeadTap}
              >
                <span className="tabular-nums">
                  Count {tapCount} of {targetCount}
                </span>
              </Button>
            )}
            <Button
              label={checked ? 'Done, tap to undo' : 'Mark done'}
              variant={checked ? 'secondary' : 'primary'}
              size="sm"
              icon={checked ? <Icon icon={Check} size="sm" /> : undefined}
              onClick={() => onToggle(dua.id, soundEnabled)}
            >
              {checked ? 'Done' : 'Mark done'}
            </Button>
          </HStack>
        </HStack>
      </VStack>
    </Card>
  );
}
