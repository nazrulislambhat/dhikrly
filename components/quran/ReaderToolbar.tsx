'use client';

interface ReaderToolbarProps {
  playing: boolean;
  /** What the toolbar is about: "Verse 5 of 7", "2:3, page 2", or where Play will start. */
  label: string;
  onPlayPause: () => void;
  onBack: () => void;
  onNext: () => void;
  canBack: boolean;
  canNext: boolean;
  rate: number;
  onRate: () => void;
  /** 0 to 1 through the verse being recited; null hides the line. */
  progress: number | null;
  onSeek?: (ratio: number) => void;
  /** Shown when you scrolled away from the verse being recited. */
  onFollow?: () => void;
  error?: string;
}

/**
 * The reader's controls, at the top under the Verses and Pages tabs (design C):
 * Play or Pause, where you are, Back, Next and the speed, with a thin line
 * for how far through the verse the recitation is. Buttons are words.
 */
export default function ReaderToolbar({
  playing,
  label,
  onPlayPause,
  onBack,
  onNext,
  canBack,
  canNext,
  rate,
  onRate,
  progress,
  onSeek,
  onFollow,
  error,
}: ReaderToolbarProps) {
  const quiet =
    'h-10 min-w-10 rounded-[10px] px-2 text-[14px] font-semibold text-ink hover:bg-fill disabled:cursor-not-allowed disabled:text-ink-3 disabled:hover:bg-transparent';
  return (
    <div className="sticky top-0 z-30 -mx-[var(--gutter)] bg-bg px-[var(--gutter)] pb-2 pt-2 md:mx-0 md:px-0">
      <div role="toolbar" aria-label="Recitation" className="flex items-center gap-1 rounded-[16px] bg-alt py-1.5 pl-1.5 pr-1.5">
        <button
          type="button"
          onClick={onPlayPause}
          className="h-10 shrink-0 rounded-[12px] bg-tint px-4 text-[14px] font-bold text-on-tint"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        {onFollow ? (
          <span className="min-w-0 flex-1">
            <button type="button" onClick={onFollow} className={`${quiet} text-tint`}>
              Go to verse
            </button>
          </span>
        ) : (
          <span className="min-w-0 flex-1 truncate px-2 text-[14px] font-semibold text-ink" aria-live="polite">
            {label}
          </span>
        )}
        <button type="button" onClick={onBack} disabled={!canBack} className={quiet}>
          Back
        </button>
        <button type="button" onClick={onNext} disabled={!canNext} className={quiet}>
          Next
        </button>
        <button type="button" onClick={onRate} aria-label={`Speed ${rate} times`} className={`${quiet} tabular-nums`}>
          {rate}×
        </button>
      </div>
      {progress !== null && (
        <div className="relative mx-3 mt-1.5 h-[2px] bg-line">
          <div className="h-[2px] bg-tint transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
          {onSeek && (
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              onChange={(e) => onSeek(Number(e.target.value) / 1000)}
              aria-label="Seek within the verse"
              className="absolute inset-x-0 -top-[7px] h-4 w-full cursor-pointer appearance-none bg-transparent opacity-0 [&::-webkit-slider-thumb]:appearance-none"
            />
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mx-3 mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
