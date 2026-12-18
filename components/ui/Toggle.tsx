'use client';

import { cx } from './cx';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** On/off switch in the tint colour. */
export function Toggle({ checked, onChange, label, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative ml-3 h-7 w-[46px] flex-none rounded-full transition-colors disabled:opacity-40', checked ? 'bg-tint' : 'bg-fill')}
    >
      <span
        className={cx(
          'absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-[left] motion-reduce:transition-none',
          checked ? 'left-[21px]' : 'left-[3px]',
        )}
      />
    </button>
  );
}
