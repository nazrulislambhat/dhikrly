import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'soft' | 'quiet' | 'danger';
type Size = 'md' | 'lg';

// Styles live in app/swiss/components.css (block shadow with a horizon).
const styles: Record<Variant, string> = {
  primary: 's-btn s-btn--primary',
  soft: 's-btn s-btn--secondary',
  quiet: 's-quiet',
  danger: 's-btn s-btn--danger',
};

function classes(variant: Variant, size: Size, block?: boolean, extra?: string) {
  return cx(
    variant !== 'quiet' && (size === 'lg' ? 'min-h-[52px] px-6 text-[16px]' : 'min-h-11 text-[15px]'),
    block && 'w-full',
    styles[variant],
    extra,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

/** A button says what it does: “I’ve prayed Asr”, “Count”, “Save”. No arrows or icons. */
export function Button({ variant = 'primary', size = 'md', block, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={classes(variant, size, block, className)} {...rest} />;
}

export function ButtonLink({ href, children, variant = 'primary', size = 'md', block, className }: { href: string; children: ReactNode; variant?: Variant; size?: Size; block?: boolean; className?: string }) {
  return (
    <Link href={href} className={classes(variant, size, block, className)}>
      {children}
    </Link>
  );
}
