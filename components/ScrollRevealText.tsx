'use client';

import React from 'react';

interface ScrollRevealTextProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  children: React.ReactNode;
  delay?: 1 | 2 | 3 | 4 | 5;
  variant?: 'fade' | 'mask';
  className?: string;
}

export default function ScrollRevealText({
  as: Component = 'div',
  children,
  delay,
  variant = 'fade',
  className = '',
  ...props
}: ScrollRevealTextProps) {
  const delayClass = delay ? `scroll-delay-${delay}` : '';
  const variantClass = variant === 'mask' ? 'scroll-reveal-mask' : 'scroll-reveal-text';

  return (
    <Component
      className={`${variantClass} ${delayClass} ${className}`.trim()}
      data-scroll-reveal
      {...props}
    >
      {variant === 'mask' ? <span>{children}</span> : children}
    </Component>
  );
}

