import type { ReactNode } from 'react';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';

interface PageHeaderProps {
  glyph: SanctuaryGlyph;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  /** Extra line under the title, e.g. Hijri date or location. */
  meta?: ReactNode;
  /** Page actions, shown to the right on desktop and below on phones. */
  children?: ReactNode;
  className?: string;
}

/**
 * The one page header every Sanctuary screen uses: a small glyph eyebrow,
 * the page title, one line of context and the page's own actions.
 */
export default function PageHeader({
  glyph,
  eyebrow,
  title,
  description,
  meta,
  children,
  className = '',
}: PageHeaderProps) {
  return (
    <header
      className={`mb-6 flex min-w-0 flex-col gap-4 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="min-w-0">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-icon">
          <SanctuaryIcon glyph={glyph} size={16} />
          <span>{eyebrow}</span>
        </p>
        <h1 className="mt-1.5 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
        {meta ? <div className="mt-2 min-w-0">{meta}</div> : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      ) : null}
    </header>
  );
}
