import type { ReactNode } from 'react';
import { cx } from './cx';

/** Heavy tabular numeral for the one figure that matters on a screen. */
export function BigNumber({
  children,
  size = 60,
  tint,
  className,
  rollKey,
}: {
  children: ReactNode;
  size?: number;
  tint?: boolean;
  className?: string;
  /** Changing this rolls the figure in again. Defaults to the text itself. */
  rollKey?: string | number;
}) {
  return (
    <span className={cx('s-number block overflow-hidden', tint ? 'text-tint' : 'text-ink', className)} style={{ fontSize: size }}>
      {/* Keyed by the value so a new figure rolls into place. */}
      <span
        key={rollKey ?? (typeof children === 'string' || typeof children === 'number' ? String(children) : undefined)}
        className="num-roll"
      >
        {children}
      </span>
    </span>
  );
}
