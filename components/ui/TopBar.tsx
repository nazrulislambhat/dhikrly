import Link from 'next/link';
import type { ReactNode } from 'react';

interface TopBarProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** One action on the right: a link, a button or an avatar. */
  action?: ReactNode;
  /** Where the back control goes. Omit on top-level pages. */
  backHref?: string;
  /** Back as an in-page action instead of a link. */
  onBack?: () => void;
  backLabel?: string;
}

/** Page title bar. One title, an optional line under it, at most one action. */
export function TopBar({ title, subtitle, action, backHref, onBack, backLabel = 'Back' }: TopBarProps) {
  const backClass = '-ml-2 grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-fill';
  const backIcon = (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  return (
    <header className="flex items-center gap-3 px-[var(--gutter)] pt-5 pb-3 md:pt-8 md:px-8">
      {onBack && (
        <button type="button" onClick={onBack} aria-label={backLabel} className={backClass}>
          {backIcon}
        </button>
      )}
      {!onBack && backHref && (
        <Link
          href={backHref}
          aria-label={backLabel}
          className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-fill"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="m-0 text-[24px] md:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
          <span className="title-reveal">
            <span>{title}</span>
          </span>
        </h1>
        {subtitle && <p className="m-0 mt-0.5 text-[13.5px] text-ink-2">{subtitle}</p>}
      </div>
      {action && <div className="topbar-action flex-none text-[15px] font-semibold text-ink">{action}</div>}
    </header>
  );
}
