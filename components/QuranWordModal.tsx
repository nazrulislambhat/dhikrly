'use client';

import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { playWordAudio, type QuranWord } from '@/lib/quranWbw';

interface QuranWordModalProps {
  /** Kept for callers; the dialog follows the theme. */
  dark?: boolean;
  word: QuranWord | null;
  surahNumber: number;
  ayahNumber: number;
  onClose: () => void;
}

export default function QuranWordModal({ word, surahNumber, ayahNumber, onClose }: QuranWordModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlay = () => {
    if (!word) return;
    setIsPlaying(true);
    playWordAudio(word.audioUrl, word.text);
    setTimeout(() => setIsPlaying(false), 1200);
  };

  return (
    <Dialog isOpen={word !== null} onOpenChange={(open) => !open && onClose()} width={400}>
      {word && (
        <Layout
          header={
            <DialogHeader
              title={`Word ${word.position}`}
              subtitle={`Surah ${surahNumber}, āyah ${ayahNumber}`}
              onOpenChange={() => onClose()}
            />
          }
          content={
            <LayoutContent>
              <VStack gap={4} hAlign="center" className="pb-2 text-center">
                <Text className="font-[family-name:var(--dhikrly-font-arabic)] text-5xl leading-relaxed">
                  <span lang="ar" dir="rtl">
                    {word.text}
                  </span>
                </Text>
                <VStack gap={1} hAlign="center">
                  {word.transliteration && <Text color="secondary">{word.transliteration}</Text>}
                  <Text type="large" weight="semibold">
                    {word.translation || 'No meaning recorded for this word'}
                  </Text>
                </VStack>
                <Button
                  label="Hear it"
                  variant="secondary"
                  isLoading={isPlaying}
                  icon={<Icon icon={Volume2} size="sm" />}
                  onClick={handlePlay}
                />
              </VStack>
            </LayoutContent>
          }
        />
      )}
    </Dialog>
  );
}
