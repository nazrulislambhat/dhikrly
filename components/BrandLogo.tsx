import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-7 w-auto',
  md: 'h-8 w-auto',
  lg: 'h-10 w-auto',
} as const;

/**
 * Renders the official Dhikrly horizontal logo from /public/logos/.
 * Uses transparent Pine Teal wordmark in light mode and Pine Teal pill with white wordmark in dark mode.
 */
export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const heightCls = SIZE_CLASSES[size];

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      {/* Light mode horizontal lockup */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/dhikrly-logo-horizontal-transparent.svg"
        alt="Dhikrly"
        width={801}
        height={280}
        className={`${heightCls} object-contain dark:hidden`}
      />
      {/* Dark mode horizontal lockup */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/dhikrly-logo-horizontal-on-pine.svg"
        alt="Dhikrly"
        width={801}
        height={280}
        className={`${heightCls} hidden dark:block object-contain rounded-lg border border-[#DDB771]/20`}
      />
    </span>
  );
}

interface BrandSymbolProps {
  variant?: 'tile' | 'adaptive' | 'gold' | 'pine';
  className?: string;
  alt?: string;
}

/**
 * Renders the official Dhikrly brand symbol from /public/symbol/.
 */
export function BrandSymbol({
  variant = 'tile',
  className = 'h-8 w-8',
  alt = '',
}: BrandSymbolProps) {
  if (variant === 'adaptive') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/symbol/dhikrly-symbol-pine.svg"
          alt={alt}
          width={512}
          height={512}
          className="h-full w-full object-contain dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/symbol/dhikrly-symbol-gold.svg"
          alt={alt}
          width={512}
          height={512}
          className="hidden h-full w-full object-contain dark:block"
        />
      </span>
    );
  }

  const src =
    variant === 'gold'
      ? '/symbol/dhikrly-symbol-gold.svg'
      : variant === 'pine'
        ? '/symbol/dhikrly-symbol-pine.svg'
        : '/symbol/dhikrly-symbol-gold-on-pine.svg';

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={512}
      height={512}
      className={`shrink-0 object-contain ${variant === 'tile' ? 'rounded-xl' : ''} ${className}`}
    />
  );
}
