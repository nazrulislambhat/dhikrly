'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Underline tabs. Pass href to make them links, onChange to make them buttons.
 * The underline glides from the old tab to the new one.
 */
export function Tabs<T extends string>({ items, value, onChange, label }: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  const [bar, setBar] = useState<{ x: number; w: number; animate: boolean } | null>(null);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(value)}"]`);
    if (!el) return;
    setBar({ x: el.offsetLeft, w: el.offsetWidth, animate: seen.current });
    seen.current = true;
  }, [value, items.length]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className="relative flex gap-6 overflow-x-auto border-b border-line px-[var(--gutter)] md:px-8 [scrollbar-width:none]"
    >
      {items.map((item) => {
        const active = item.value === value;
        const className = cx(
          'whitespace-nowrap py-2.5 text-[14.5px] transition-colors',
          active ? 'font-semibold text-ink' : 'font-medium text-ink-2 hover:text-ink',
          !bar && active && '-mb-px border-b-[2.5px] border-tint',
        );
        return item.href ? (
          <Link key={item.value} href={item.href} data-tab={item.value} role="tab" aria-selected={active} className={className}>
            {item.label}
          </Link>
        ) : (
          <button
            key={item.value}
            type="button"
            data-tab={item.value}
            role="tab"
            aria-selected={active}
            className={className}
            onClick={() => onChange?.(item.value)}
          >
            {item.label}
          </button>
        );
      })}
      {bar && (
        <span
          aria-hidden="true"
          className={cx('absolute bottom-0 left-0 h-[2.5px] rounded-full bg-tint', bar.animate && 'tab-indicator')}
          style={{ width: bar.w, transform: `translateX(${bar.x}px)` }}
        />
      )}
    </div>
  );
}
