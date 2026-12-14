'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import { FOOTER_ITEMS, NAV_GROUPS, isActiveItem } from '@/lib/navigation';

interface LauncherSheetProps {
  open: boolean;
  active: string;
  dark: boolean;
  onToggleDark: () => void;
  onClose: () => void;
}

/** Fold accents so "hisn" finds "Ḥiṣn" and "salah" finds "Ṣalāh". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯʻʼʾʿ’'ʿʾ]/g, '')
    .toLowerCase();
}

/**
 * The whole app as a sheet of tiles: slides up on phones, sits centred on
 * larger screens. Opened by "More", the header menu button, and Today's
 * "All tools".
 */
export default function LauncherSheet({ open, active, dark, onToggleDark, onClose }: LauncherSheetProps) {
  const [query, setQuery] = useState('');
  const [dragY, setDragY] = useState(0);
  const dragStart = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Lock the page behind, move focus in, give it back on close.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  const groups = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => fold(i.label).includes(q)) })).filter(
      (g) => g.items.length > 0,
    );
  }, [query]);

  if (!open) return null;

  const close = () => {
    setQuery('');
    setDragY(0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={close}
        className="motion-backdrop absolute inset-0 bg-deep/60 backdrop-blur-sm"
      />
      <div
        id="dhikrly-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        className="motion-sheet relative flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-[28px] bg-surface shadow-2xl transition-transform md:max-h-[80dvh] md:rounded-[28px]"
      >
        {/* Drag the handle down to close (phones). */}
        <div
          className="flex justify-center pb-1 pt-2.5 md:hidden"
          onTouchStart={(e) => {
            dragStart.current = e.touches[0].clientY;
          }}
          onTouchMove={(e) => {
            if (dragStart.current === null) return;
            setDragY(Math.max(0, e.touches[0].clientY - dragStart.current));
          }}
          onTouchEnd={() => {
            dragStart.current = null;
            if (dragY > 90) close();
            else setDragY(0);
          }}
          aria-hidden="true"
        >
          <span className="h-1.5 w-10 rounded-full bg-border" />
        </div>

        <div className="flex items-center gap-2 px-4 pb-3 pt-1 md:pt-4">
          <label className="flex min-h-11 flex-1 items-center gap-2.5 rounded-2xl border border-border bg-canvas px-3 text-sm text-muted focus-within:border-primary">
            <SanctuaryIcon glyph="search" size={18} />
            <span className="sr-only">Find a page</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a page"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
            />
          </label>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-border text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <SanctuaryIcon glyph="close" size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {groups.length === 0 ? (
            <p className="px-1 py-8 text-center text-sm text-muted">Nothing matches “{query}”.</p>
          ) : null}
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title} className="mt-2 first:mt-0">
              <h2 className="mx-1 mb-2 mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                {group.title}
              </h2>
              <nav aria-label={group.title} className="stagger grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-5">
                {group.items.map((item) => {
                  const current = isActiveItem(item, active);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={close}
                      aria-current={current ? 'page' : undefined}
                      className="group flex flex-col items-center gap-1.5 text-center text-[12px] font-semibold leading-tight text-ink no-underline focus-visible:outline-none"
                    >
                      <span
                        className={`grid h-14 w-full place-items-center rounded-[18px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-primary ${
                          current ? 'bg-primary text-primary-fg' : 'bg-mint text-mint-ink group-hover:brightness-95'
                        }`}
                      >
                        <SanctuaryIcon glyph={item.glyph} size={24} />
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </section>
          ))}
        </div>

        <div className="flex items-center gap-1 border-t border-border px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          {FOOTER_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              aria-current={isActiveItem(item, active) ? 'page' : undefined}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl px-2 text-[13px] font-semibold text-ink no-underline hover:bg-surface-hover"
            >
              <SanctuaryIcon glyph={item.glyph} size={18} className="text-icon" />
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
          <a
            href="https://buymeacoffee.com/nazrulislambhat"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Support Dhikrly"
            title="Support Dhikrly"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-icon hover:bg-surface-hover"
          >
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={dark ? 'Use light appearance' : 'Use dark appearance'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-icon hover:bg-surface-hover"
          >
            <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
