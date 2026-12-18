import type { ReactNode } from 'react';
import { cx } from './cx';

/** Grey rounded surface. One level only: never put a Card inside a Card. */
export function Card({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' }) {
  return <Tag className={cx('mx-[var(--gutter)] rounded-[var(--radius-card)] bg-alt p-[18px] md:mx-8', className)}>{children}</Tag>;
}
