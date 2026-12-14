import React from 'react';

export type BrandIconName =
  | 'compass'
  | 'crescent'
  | 'lamp'
  | 'mihrab'
  | 'open-book'
  | 'prayer-beads';

interface BrandIconProps {
  name: BrandIconName;
  className?: string;
  'aria-hidden'?: boolean;
}

/**
 * Renders an official custom icon SVG from /public/icons/ while inheriting CSS `currentColor`
 * so icons adapt seamlessly across active buttons, dark mode, and custom theme accents.
 */
export function BrandIcon({
  name,
  className = 'h-4 w-4',
  'aria-hidden': ariaHidden = true,
}: BrandIconProps) {
  const src = `/icons/${name}.svg`;

  return (
    <span
      aria-hidden={ariaHidden}
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
      }}
    />
  );
}

export const CompassBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="compass" className={className} />
);
export const CrescentBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="crescent" className={className} />
);
export const LampBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="lamp" className={className} />
);
export const MihrabBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="mihrab" className={className} />
);
export const OpenBookBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="open-book" className={className} />
);
export const PrayerBeadsBrandIcon = ({ className }: { className?: string }) => (
  <BrandIcon name="prayer-beads" className={className} />
);
