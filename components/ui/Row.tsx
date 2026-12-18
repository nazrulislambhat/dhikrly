import Link from 'next/link';
import type { ReactNode } from 'react';
import { cx } from './cx';

interface RowProps {
  title: ReactNode;
  detail?: ReactNode;
  sub?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Bold title and detail in tint: the row that matters now. */
  emphasis?: boolean;
  /** Struck through and faded: done. */
  done?: boolean;
  ariaLabel?: string;
}

const Chevron = () => (
  <svg data-chevron width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="ml-2.5 flex-none text-ink-3">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Full-width list row with a hairline under it. A chevron appears only when the row opens a page. */
export function Row({ title, detail, sub, leading, trailing, href, onClick, emphasis, done, ariaLabel }: RowProps) {
  const inner = (
    <>
      {leading && <span className="mr-3.5 flex-none">{leading}</span>}
      <span className="min-w-0 flex-1 text-left">
        <span
          className={cx(
            'block text-[16px]',
            emphasis ? 'font-semibold text-tint' : 'text-ink',
            done && 'text-ink-3 line-through',
          )}
        >
          {title}
        </span>
        {sub && <span className="mt-0.5 block text-[13.5px] text-ink-2">{sub}</span>}
      </span>
      {detail !== undefined && (
        <span className={cx('tabular ml-3 text-[15.5px]', emphasis ? 'font-semibold text-tint' : 'text-ink-2')}>{detail}</span>
      )}
      {trailing}
      {href && <Chevron />}
    </>
  );
  const base = cx('flex w-full items-center border-b border-line px-[var(--gutter)] md:px-8', sub ? 'py-2.5 min-h-[54px]' : 'min-h-[54px]');
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={cx(base, 'row-press hover:bg-alt')}>
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={ariaLabel} className={cx(base, 'row-press hover:bg-alt')}>
        {inner}
      </button>
    );
  }
  return <div className={base}>{inner}</div>;
}

export function SectionHead({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-[var(--gutter)] pt-5 pb-1.5 md:px-8">
      <h2 className="m-0 text-[13px] font-semibold text-ink-2">{children}</h2>
      {action && <span className="text-[13px] font-semibold text-tint">{action}</span>}
    </div>
  );
}
