'use client';

import React, { useEffect, useRef } from 'react';
import { HardDrive, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 bg-deep/60 backdrop-blur-sm "
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-quran-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCloseRef.current();
        }
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-border bg-surface text-ink shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4 bg-canvas/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="offline-quran-modal-title"
                className="text-base sm:text-lg font-bold font-display text-ink truncate"
              >
                Offline Qur’an &amp; Audio Packages
              </h2>
              <p className="text-xs text-ink/70 truncate">
                Download Surahs, Juz, or the full Qur’an with resumable storage management.
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-ink/75 hover:text-ink hover:bg-canvas transition cursor-pointer"
            aria-label="Close offline manager"
          >
            <X className="h-5 w-5" aria-hidden="true" />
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
        <div className="border-t border-border px-4 py-3 sm:px-5 bg-canvas/40 flex items-center justify-between gap-3 text-xs text-ink/70 shrink-0">
          <span>Stored locally in IndexedDB &amp; CacheStorage for offline travel.</span>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            className="min-h-11 px-5 font-semibold rounded-xl bg-surface border border-border text-ink hover:bg-canvas transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
