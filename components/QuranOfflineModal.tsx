'use client';

import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { isOfflineQuranEnabled, type QuranEdition } from '@/lib/quran';
import OfflineQuranManager from '@/components/offline/OfflineQuranManager';

interface QuranOfflineModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSurahNumber?: number;
  currentReciterId?: string;
  currentTranslationId?: string;
  reciters?: QuranEdition[];
  onSurahSelect?: (surahNumber: number) => void;
  onDataChanged?: () => void;
}

export default function QuranOfflineModal({
  isOpen,
  onClose,
  currentSurahNumber = 1,
  currentReciterId = 'ar.alafasy',
  currentTranslationId = 'en.sahih',
  reciters,
  onSurahSelect,
  onDataChanged,
}: QuranOfflineModalProps) {
  if (!isOfflineQuranEnabled()) return null;

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={768} maxHeight="92dvh">
      <Layout
        header={
          <DialogHeader
            title="Offline downloads"
            subtitle="Save surahs, ajzāʾ or the whole Qurʾān with recitation, to read and listen without a connection"
            onOpenChange={() => onClose()}
          />
        }
        content={
          <LayoutContent>
            <OfflineQuranManager
              mode="modal"
              currentSurahNumber={currentSurahNumber}
              currentReciterId={currentReciterId}
              currentTranslationId={currentTranslationId}
              reciters={reciters}
              onSurahSelect={(num) => {
                onSurahSelect?.(num);
                onClose();
              }}
              onDataChanged={onDataChanged}
            />
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} hAlign="between" vAlign="center">
              <Text type="supporting" color="secondary">
                Downloads stay on this device
              </Text>
              <Button label="Done" variant="secondary" onClick={onClose} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
