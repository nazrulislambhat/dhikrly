'use client';

interface InlayFlowerProps {
  tone?: 'lapis' | 'carnelian';
  size?: number;
  className?: string;
  stroke?: string;
  center?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}

const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

export function InlayFlower({
  tone = 'lapis',
  size = 18,
  className,
  stroke,
  center,
  'aria-hidden': ariaHidden = true,
}: InlayFlowerProps) {
  const petalFill =
    stroke ?? (tone === 'carnelian' ? 'var(--carnelian)' : 'var(--lapis)');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      aria-hidden={ariaHidden}
      className={className ? `shrink-0 ${className}` : 'shrink-0'}
    >
      {PETAL_ANGLES.map((angle) => (
        <ellipse
          key={angle}
          cx="9"
          cy="5"
          rx="2.3"
          ry="4.7"
          style={{ fill: petalFill }}
          transform={`rotate(${angle} 9 9)`}
        />
      ))}
      <circle cx="9" cy="9" r="2" style={{ fill: center ?? 'var(--jasper)' }} />
    </svg>
  );
}
