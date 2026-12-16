'use client';

import type { ReactNode } from 'react';

export type StarStateVariant =
  | 'prayed'
  | 'next'
  | 'later'
  | 'missed'
  | 'qibla'
  | 'brand'
  | 'nav-outlined';

interface KhatamStarProps {
  state?: StarStateVariant;
  size?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  children?: ReactNode;
  'aria-hidden'?: boolean | 'true' | 'false';
}

/**
 * Generates an eight-point star (khatam) SVG polygon string with 16 points
 * alternating between outer radius R and inner radius 0.7654 * R.
 */
export function khatamPolygonPoints(size: number, strokeWidth = 0): string {
  const half = size / 2;
  const inset = strokeWidth > 0 ? strokeWidth : 0;
  const outerR = Math.max(2, half - inset);
  const innerR = outerR * 0.7654;
  const points: string[] = [];

  for (let i = 0; i < 16; i += 1) {
    const angleDeg = -90 + i * 22.5;
    const rad = (angleDeg * Math.PI) / 180;
    const radius = i % 2 === 0 ? outerR : innerR;
    const x = half + radius * Math.cos(rad);
    const y = half + radius * Math.sin(rad);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return points.join(' ');
}

const VARIANT_STYLES: Record<
  StarStateVariant,
  { fill: string; stroke: string; strokeWidth: number }
> = {
  prayed: { fill: 'var(--cobalt)', stroke: 'none', strokeWidth: 0 },
  next: { fill: 'var(--saffron)', stroke: 'none', strokeWidth: 0 },
  later: { fill: 'var(--bg-tile)', stroke: 'var(--line-strong)', strokeWidth: 2 },
  missed: { fill: 'var(--bg-tile)', stroke: 'var(--garnet)', strokeWidth: 2 },
  qibla: { fill: 'var(--mint)', stroke: 'none', strokeWidth: 0 },
  brand: { fill: 'var(--saffron)', stroke: 'none', strokeWidth: 0 },
  'nav-outlined': {
    fill: 'none',
    stroke: 'rgba(255, 255, 255, 0.55)',
    strokeWidth: 1.5,
  },
};

export function KhatamStar({
  state = 'prayed',
  size = 24,
  fill,
  stroke,
  strokeWidth,
  className = '',
  children,
  'aria-hidden': ariaHidden = true,
}: KhatamStarProps) {
  const defaults = VARIANT_STYLES[state];
  const resolvedFill = fill ?? defaults.fill;
  const resolvedStroke = stroke ?? defaults.stroke;
  const resolvedWidth = strokeWidth ?? defaults.strokeWidth;
  const points = khatamPolygonPoints(size, resolvedWidth > 0 ? resolvedWidth * 0.75 : 0);

  return (
    <span
      className={`z-star shrink-0 ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden={children ? undefined : ariaHidden}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <polygon
          points={points}
          style={{ fill: resolvedFill, stroke: resolvedStroke }}
          strokeWidth={resolvedWidth}
          strokeLinejoin="round"
        />
      </svg>
      {children != null && <span>{children}</span>}
    </span>
  );
}

export function ZelligeDiamond({
  size = 10,
  tone = 'saffron',
  filled = true,
  className = '',
}: {
  size?: number;
  tone?: 'saffron' | 'cobalt' | 'mint' | 'garnet';
  filled?: boolean;
  className?: string;
}) {
  const colorVar =
    tone === 'saffron'
      ? 'var(--saffron)'
      : tone === 'mint'
        ? 'var(--mint)'
        : tone === 'garnet'
          ? 'var(--garnet)'
          : 'var(--cobalt)';

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rotate-45 ${className}`.trim()}
      style={{
        width: size,
        height: size,
        borderRadius: 2,
        backgroundColor: filled ? colorVar : 'var(--bg-sunken)',
        border: filled ? 'none' : `1.5px solid var(--line-strong)`,
      }}
    />
  );
}
