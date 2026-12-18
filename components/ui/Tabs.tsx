'use client';

import Link from 'next/link';
import { cx } from './cx';

interface TabItem<T extends string> {
  value: T;
  label: string;
  href?: string;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange?: (value: T) => void;
  label: string;
}

/** Underline tabs. Pass href to make them links, onChange to make them buttons. */
export function Tabs<T extends string>({ items, value, onChange, label }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-6 overflow-x-auto border-b border-line px-[var(--gutter)] md:px-8 [scrollbar-width:none]">
      {items.map((item) => {
        const active = item.value === value;
        const className = cx(
          'whitespace-nowrap py-2.5 text-[14.5px] -mb-px border-b-[2.5px] transition-colors',
          active ? 'border-tint font-semibold text-ink' : 'border-transparent font-medium text-ink-2 hover:text-ink',
        );
        return item.href ? (
          <Link key={item.value} href={item.href} role="tab" aria-selected={active} className={className}>
            {item.label}
          </Link>
        ) : (
          <button key={item.value} type="button" role="tab" aria-selected={active} className={className} onClick={() => onChange?.(item.value)}>
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
