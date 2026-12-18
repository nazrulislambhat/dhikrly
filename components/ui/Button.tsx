import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'soft' | 'quiet' | 'danger';
type Size = 'md' | 'lg';

const styles: Record<Variant, string> = {
  primary: 'bg-tint text-on-tint hover:opacity-90',
  soft: 'bg-tint-soft text-tint hover:bg-fill',
  quiet: 'bg-transparent text-tint hover:bg-tint-soft',
  danger: 'bg-danger-soft text-danger hover:opacity-90',
};

function classes(variant: Variant, size: Size, block?: boolean, extra?: string) {
  return cx(
    'inline-flex items-center justify-center rounded-[var(--radius-button)] font-semibold transition-opacity disabled:opacity-40',
    size === 'lg' ? 'h-[52px] px-6 text-[16px]' : 'h-11 px-[18px] text-[15px]',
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
