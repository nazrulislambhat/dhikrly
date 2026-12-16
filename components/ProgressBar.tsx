'use client';

interface ProgressBarProps {
  pct: number;
  dark: boolean;
}

export default function ProgressBar({ pct }: ProgressBarProps) {
  const clampedPct = Math.min(100, Math.max(0, pct));
  return (
    <div
      className="z-bar"
      role="progressbar"
      aria-valuenow={clampedPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span
        suppressHydrationWarning
        style={{
          width: `${clampedPct}%`,
          background: clampedPct <= 50 && clampedPct > 0 ? 'var(--saffron)' : undefined,
        }}
      />
    </div>
  );
}
