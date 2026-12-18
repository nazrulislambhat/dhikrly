import type { ReactNode } from 'react';
import { cx } from './cx';

/** Heavy tabular numeral for the one figure that matters on a screen. */
export function BigNumber({ children, size = 60, tint, className }: { children: ReactNode; size?: number; tint?: boolean; className?: string }) {
  return (
    <span className={cx('s-number block', tint ? 'text-tint' : 'text-ink', className)} style={{ fontSize: size }}>
      {children}
    </span>
  );
}
