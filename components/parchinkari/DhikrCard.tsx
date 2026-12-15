'use client';

import { VineDivider } from '@/components/parchinkari/VineDivider';

interface DhikrCardProps {
  arabic: string;
  meaning: string;
  transliteration?: string;
  countCurrent?: number;
  countTarget?: number;
  arabicSize?: 'normal' | 'large' | 'huge';
  onTapCount?: () => void;
  onBack?: () => void;
  onNext?: () => void;
  backLabel?: string;
  nextLabel?: string;
  disableBack?: boolean;
  className?: string;
}

export function DhikrCard({
  arabic,
  meaning,
  transliteration,
  countCurrent,
  countTarget,
  arabicSize = 'large',
  onTapCount,
  onBack,
  onNext,
  backLabel = 'Back',
  nextLabel = 'Read, next',
  disableBack = false,
  className,
}: DhikrCardProps) {
  const showCount = typeof countTarget === 'number' && countTarget > 1;
  const arabicSizeClass =
    arabicSize === 'huge'
      ? '!text-[38px] sm:!text-[42px]'
      : arabicSize === 'normal'
        ? '!text-[28px] sm:!text-[30px]'
        : '';

  return (
    <div className={className ? `w-full ${className}` : 'w-full'}>
      <div
        className={`pk-frame pk-frame--raised pk-dhikr mx-auto max-w-[44rem] px-[var(--space-6)] py-[var(--space-6)] md:px-[var(--space-10)] md:py-[var(--space-8)] ${
          onTapCount ? 'cursor-pointer select-none' : ''
        }`}
        onClick={onTapCount}
        title={onTapCount ? 'Tap to count' : undefined}
      >
        <div className="flex justify-center">
          <VineDivider variant="card" />
        </div>

        <p
          className={`pk-dhikr__ar text-ink ${arabicSizeClass}`}
          dir="rtl"
          lang="ar"
          translate="no"
        >
          {arabic}
        </p>

        {transliteration && (
          <p className="mt-[var(--space-3)] text-[14px] text-ink-subtle leading-[1.5]">
            {transliteration}
          </p>
        )}

        <p className="pk-dhikr__en text-ink-muted m-0">
          {meaning}
        </p>

        {showCount && typeof countCurrent === 'number' && (
          <p className="pk-stat text-[30px] leading-[1.1] font-semibold text-lapis mt-0 mb-[var(--space-6)]">
            {countCurrent} of {countTarget}
          </p>
        )}

        <div className="flex justify-center">
          <VineDivider variant="card" />
        </div>
      </div>

      {(onBack || onNext) && (
        <div className="mt-[var(--space-6)] mx-auto max-w-[44rem] flex items-center justify-center gap-[var(--space-3)]">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              disabled={disableBack}
              className="pk-btn pk-btn--outline flex-1 sm:flex-none"
            >
              {backLabel}
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="pk-btn pk-btn--primary flex-1 sm:flex-none"
            >
              {nextLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
