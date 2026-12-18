import { Bullet, Check } from './Check';
import type { ReactNode } from 'react';

export type MarkState =
  | 'prayed'
  | 'next'
  | 'later'
  | 'missed'
  | 'qibla'
  | 'brand'
  | 'nav-outlined';

interface MarkProps {
  state?: MarkState;
  size?: number;
  className?: string;
  children?: ReactNode;
  'aria-hidden'?: boolean | 'true' | 'false';
}

/**
 * With children it holds a number (sūrah, step, count). Without, it is
 * Dhikrly's checkbox (see Check): ticked when done, tint edge when next, red
 * when missed, empty for "not yet". The decorative states (qibla, brand)
 * render as the Horizon bullet.
 */
export function Mark({ state = 'later', size = 22, className = '', children, ...rest }: MarkProps) {
  const radius = Math.max(5, Math.round(size * 0.3));
  const hidden = rest['aria-hidden'] ?? (children ? undefined : true);

  if (children !== undefined && children !== null && children !== false) {
    const active = state === 'next' || state === 'qibla';
    const done = state === 'prayed';
    return (
      <span
        aria-hidden={hidden}
        className={`mark inline-grid shrink-0 place-items-center px-1 font-semibold tabular-nums ${
          active ? 'bg-tint text-on-tint' : done ? 'bg-tint-soft text-tint' : 'bg-fill text-ink-2'
        } ${className}`}
        style={{ minWidth: size, height: size, borderRadius: radius, fontSize: Math.max(10, Math.round(size * 0.46)) }}
      >
        {children}
      </span>
    );
  }

  // Decorative states are list bullets: the Horizon mark in miniature.
  if (state === 'qibla' || state === 'brand' || state === 'nav-outlined') {
    return <Bullet size={Math.max(12, Math.round(size * 0.9))} className={className} />;
  }

  // State without a number: Dhikrly's checkbox.
  return (
    <Check
      checked={state === 'prayed'}
      next={state === 'next'}
      missed={state === 'missed'}
      size={size}
      className={className}
    />
  );
}
