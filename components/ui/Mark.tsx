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
 * A small rounded-square marker, the same shape as the StateIcon tiles.
 * With children it holds a number (sūrah, step, count). Without, it shows
 * state: a tick when done, a ring when next, a dash when missed, and a plain
 * tile for "not yet". The decorative states (qibla, brand) render as a small
 * tint square, used as a list bullet.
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

  if (state === 'qibla' || state === 'brand' || state === 'nav-outlined') {
    const s = Math.max(6, Math.round(size * 0.36));
    return (
      <span
        aria-hidden="true"
        className={`mark inline-block shrink-0 bg-tint ${className}`}
        style={{ width: s, height: s, borderRadius: Math.round(s * 0.3) }}
      />
    );
  }

  const tone =
    state === 'prayed'
      ? 'bg-tint text-on-tint'
      : state === 'next'
        ? 'bg-tint-soft text-tint shadow-[inset_0_0_0_1.5px_var(--tint)]'
        : state === 'missed'
          ? 'bg-danger-soft text-danger'
          : 'bg-fill text-ink-3';

  return (
    <span
      aria-hidden={hidden}
      className={`mark inline-grid shrink-0 place-items-center ${tone} ${className}`}
      style={{ width: size, height: size, borderRadius: radius }}
    >
      {state === 'prayed' && (
        <svg viewBox="0 0 16 16" width={size * 0.6} height={size * 0.6} fill="none" aria-hidden="true">
          <path className="mark-tick" d="M3.5 8.4l3 3 6-6.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {state === 'missed' && (
        <svg viewBox="0 0 16 16" width={size * 0.55} height={size * 0.55} fill="none" aria-hidden="true">
          <path d="M4 8h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
