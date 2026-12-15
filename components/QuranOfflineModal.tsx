'use client';

import React, { useEffect, useRef } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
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
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || !isOfflineQuranEnabled()) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  if (!isOpen || !isOfflineQuranEnabled()) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-quran-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCloseRef.current();
        }
      }}
    >
      <div className="pk-frame pk-frame--raised relative flex max-h-[88svh] w-full max-w-3xl flex-col overflow-hidden bg-bg-raised text-ink shadow-overlay sm:max-h-[90vh]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-bg px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <InlayFlower
              size={24}
              stroke="var(--lapis)"
              center="var(--jasper)"
              className="shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="offline-quran-modal-title"
                className="truncate font-display text-lg font-medium text-ink sm:text-xl"
              >
                Offline Qur’an &amp; Audio Packages
              </h2>
              <p className="truncate text-xs text-ink-3">
                Download Surahs, Juz, or the full Qur’an with resumable storage management.
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center border border-line bg-bg-raised text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
            aria-label="Close offline manager"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-5">
          <OfflineQuranManager
            mode="modal"
            currentSurahNumber={currentSurahNumber}
            currentReciterId={currentReciterId}
            currentTranslationId={currentTranslationId}
            reciters={reciters}
            onSurahSelect={(num) => {
              onSurahSelect?.(num);
              onCloseRef.current();
            }}
            onDataChanged={onDataChanged}
          />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-bg px-4 py-3 text-xs text-ink-3 sm:px-5">
          <span>Stored locally in IndexedDB &amp; CacheStorage for offline travel.</span>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            className="pk-btn min-h-[44px] px-5 text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
