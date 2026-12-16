'use client';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Renders the theme-aware Parchinkari 5-petal brand mark from `public/assets/symbol/`.
 */
export default function BrandMark({ size = 24, className = '' }: BrandMarkProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/symbol/dhikrly-parchinkari-mark-light.svg"
        alt=""
        width={size}
        height={size}
        className="h-full w-full block dark:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/symbol/dhikrly-parchinkari-mark-dark.svg"
        alt=""
        width={size}
        height={size}
        className="h-full w-full hidden dark:block"
      />
    </span>
  );
}
