import type { CSSProperties } from 'react';

/**
 * Dhikrly's checkbox, drawn like the buttons: a tile with a solid block behind
 * it and a short horizon line inside. Checked, the tile lands on its block,
 * fills with tint, a half sun rises and a tick draws in.
 *
 * Visual only (aria-hidden). Put it inside the button or label that carries
 * the state (aria-pressed, aria-checked or a real input).
 */
export function Check({
  checked = false,
  next = false,
  missed = false,
  size = 22,
  className = '',
}: {
  checked?: boolean;
  /** Not done yet, but it is the one to do now. */
  next?: boolean;
  /** Missed: a red tile with a dash. */
  missed?: boolean;
  size?: number;
  className?: string;
}) {
  const style = { '--s': `${size}px` } as CSSProperties;
  return (
    <span
      aria-hidden="true"
      data-on={checked ? '' : undefined}
      data-next={!checked && next ? '' : undefined}
      data-missed={!checked && missed ? '' : undefined}
      className={`s-check ${className}`}
      style={style}
    >
      {checked && (
        <svg viewBox="0 0 16 16" width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} fill="none">
          <path className="mark-tick" d="M3.5 8.4l3 3 6-6.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** List bullet: the Horizon mark in miniature, a half sun on a line. */
export function Bullet({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className={`s-bullet shrink-0 ${className}`}
      fill="none"
    >
      <path d="M3.5 10.5a4.5 4.5 0 0 1 9 0Z" fill="var(--tint)" />
      <path d="M1.5 10.75h13" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** A tick with no box, for confirmations such as "Copied". */
export function Tick({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={size} height={size} className={`shrink-0 ${className}`} fill="none">
      <path className="mark-tick" d="M3 8.6l3.2 3.1L13 4.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
