import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

/** Small round button for − and +. Always give it an aria-label. */
export function RoundButton({ className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { 'aria-label': string }) {
  return (
    <button
      type={type}
      className={cx('grid h-[34px] w-[34px] flex-none place-items-center rounded-full border-[1.5px] border-line text-[20px] font-medium text-ink hover:bg-alt disabled:opacity-40', className)}
      {...rest}
    />
  );
}
