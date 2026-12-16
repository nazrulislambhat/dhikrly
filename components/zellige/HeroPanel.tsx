'use client';

import type { ReactNode } from 'react';

interface HeroPanelProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children?: ReactNode;
  className?: string;
  fullBleed?: boolean;
}

/**
 * Zellige HeroPanel: glaze tile set into a patterned zellige wall, framed by
 * cobalt-deep grout so copy never sits directly on the geometric pattern.
 */
export function HeroPanel({
  title,
  subtitle,
  eyebrow,
  children,
  className = '',
  fullBleed = false,
}: HeroPanelProps) {
  const card = (
    <div className="max-w-2xl rounded-[22px] bg-cobalt-deep p-[7px] sm:p-[10px]">
      <div className="rounded-[14px] bg-page px-6 py-6 sm:px-8 sm:py-7 text-ink">
        {eyebrow && (
          <p className="text-xs font-medium text-cobalt mb-1.5">{eyebrow}</p>
        )}
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm sm:text-base text-ink-2 leading-relaxed">
            {subtitle}
          </p>
        )}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );

  if (fullBleed) {
    return (
      <section className={`w-full z-pattern-cobalt py-7 sm:py-10 overflow-hidden ${className}`}>
        <div className="mx-auto w-[min(calc(100%-24px),1120px)]">{card}</div>
      </section>
    );
  }

  return (
    <section
      className={`rounded-[22px] z-pattern-cobalt p-4 sm:p-8 lg:p-10 overflow-hidden ${className}`}
    >
      {card}
    </section>
  );
}
