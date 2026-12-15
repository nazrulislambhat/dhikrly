'use client';

interface ProgressBarProps {
  pct: number;
  dark: boolean;
}

export default function ProgressBar({ pct, dark }: ProgressBarProps) {
  const clampedPct = Math.min(100, Math.max(0, pct));
  return (
    <div
      data-theme={dark ? 'onyx' : 'marble'}
      className="relative h-2 w-full bg-vein"
      role="progressbar"
      aria-valuenow={clampedPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        suppressHydrationWarning
        className={`h-full transition-all duration-500 ${
          clampedPct === 100
            ? 'bg-carnelian'
            : clampedPct > 50
              ? 'bg-malachite'
              : 'bg-lapis'
        }`}
        style={{ width: `${clampedPct}%` }}
      />
    </div>
  );
}
