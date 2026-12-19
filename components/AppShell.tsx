'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import AuthModal from '@/components/AuthModal';
import { cx } from '@/components/ui';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import { BOTTOM_TABS, bottomTabFor, type BottomTab } from '@/lib/navigation';

/** The platform does not change while the page is open, so there is nothing to subscribe to. */
const noSubscribe = () => () => {};

const TAB_ICON: Record<BottomTab, DhikrlyIconName> = {
  today: 'today',
  prayer: 'mat',
  quran: 'book',
  dhikr: 'beads',
  more: 'more',
};

/*
 * Every page renders its own AppShell, so the pill remembers the last tab at
 * module level. On arrival the highlight starts under the old tab and slides
 * to the new one.
 */
let lastPillTab: BottomTab | null = null;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export type AppSection =
  | 'home'
  | 'today'
  | 'adhkar'
  | 'adhkar-library'
  | 'salah'
  | 'quran'
  | 'tasbeeh'
  | 'qibla'
  | 'qada'
  | 'masjids'
  | 'sunnah'
  | 'names'
  | 'tadabbur'
  | 'books'
  | 'ramadan'
  | 'umrah'
  | 'zakat'
  | 'halal'
  | 'insights'
  | 'ambient'
  | 'settings'
  | 'download'
  | 'more'
  | (string & {});

interface AppShellProps {
  active: AppSection;
  dark: boolean;
  /** Kept for existing pages; the theme switch now lives on the More page. */
  onToggleDark: () => void;
  children: React.ReactNode;
}

function normalize(active: AppSection): string {
  if (active === 'home') return 'today';
  if (active === 'adhkaar') return 'adhkar';
  if (active === 'ramadhan') return 'ramadan';
  return active;
}

export default function AppShell({ active, dark, children }: AppShellProps) {
  useServiceWorker();
  const [showSearch, setShowSearch] = useState(false);
  const searchKeys = useSyncExternalStore(
    noSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘ K' : 'Ctrl K'),
    () => 'Ctrl K',
  );
  const [showAuth, setShowAuth] = useState(false);

  const section = normalize(active);
  const tab = bottomTabFor(section);

  useEffect(() => {
    scheduleNotifications();
    const onVisible = () => {
      if (document.visibilityState === 'visible') scheduleNotifications();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowSearch((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowSearch(false);
        setShowAuth(false);
      }
    };
    const onOpenSearch = () => setShowSearch(true);
    const onOpenAuth = () => setShowAuth(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('dhikrly:open-search', onOpenSearch);
    window.addEventListener('dhikrly:open-auth', onOpenAuth);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('dhikrly:open-search', onOpenSearch);
      window.removeEventListener('dhikrly:open-auth', onOpenAuth);
    };
  }, []);

  const pillRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number; animate: boolean } | null>(null);

  useIsoLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const measure = (id: BottomTab | null) => {
      const el = id ? pill.querySelector<HTMLElement>(`[data-tab="${id}"]`) : null;
      return el ? { x: el.offsetLeft, w: el.offsetWidth } : null;
    };
    const target = measure(tab);
    if (!target) {
      setIndicator(null);
      return;
    }
    const from = lastPillTab && lastPillTab !== tab ? measure(lastPillTab) : null;
    lastPillTab = tab;
    if (!from) {
      setIndicator({ ...target, animate: false });
    } else {
      setIndicator({ ...from, animate: false });
      requestAnimationFrame(() => requestAnimationFrame(() => setIndicator({ ...target, animate: true })));
    }
    const onResize = () => {
      const m = measure(tab);
      if (m) setIndicator({ ...m, animate: false });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [tab]);

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <UpdateBanner dark={dark} />
      {showSearch && <CommandPaletteModal dark={dark} isOpen={showSearch} onClose={() => setShowSearch(false)} />}
      {showAuth && <AuthModal dark={dark} onClose={() => setShowAuth(false)} />}

      <header className="desktop-drag-header hidden h-8 [.desktop-app_&]:block" aria-hidden="true" />
      <main id="app-main" className="mx-auto w-full max-w-[1100px] pb-[calc(96px+env(safe-area-inset-bottom))]">{children}</main>

      {/* One floating pill for navigation on every screen size. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex items-center justify-center px-3">
        <nav aria-label="Main" className="flex w-full justify-center md:w-auto">
          <div
            ref={pillRef}
            className="pointer-events-auto relative flex w-full max-w-[440px] items-stretch justify-between gap-1 rounded-full border border-line bg-bg p-1.5 shadow-[0_8px_30px_rgba(10,12,18,0.12)] md:w-auto md:max-w-none md:gap-1.5"
          >
            {indicator && (
              <span
                aria-hidden="true"
                className={cx('absolute left-0 top-1.5 bottom-1.5 rounded-full bg-tint-soft', indicator.animate && 'pill-indicator')}
                style={{ width: indicator.w, transform: `translateX(${indicator.x}px)` }}
              />
            )}
            {BOTTOM_TABS.map((t) => {
              const on = t.id === tab;
              return (
                <Link
                  key={t.id}
                  href={t.href}
                  data-tab={t.id}
                  aria-current={on ? 'page' : undefined}
                  className={cx(
                    'pill-item relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] md:flex-none md:flex-row md:gap-2 md:px-4 md:py-2.5 md:text-[14px]',
                    on ? 'font-semibold text-tint' : 'font-medium text-ink-2 hover:bg-alt hover:text-ink',
                    on && !indicator && 'bg-tint-soft',
                  )}
                >
                  <DhikrlyIcon name={TAB_ICON[t.id]} size={22} strokeWidth={on ? 2 : 1.75} />
                  <span>{t.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Search is a field of its own in the corner, not a stop on the pill. Phones open it from the More page. */}
      <button
        type="button"
        onClick={() => setShowSearch(true)}
        aria-label={`Search, ${searchKeys}`}
        aria-keyshortcuts="Control+K Meta+K"
        className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] right-6 z-40 hidden h-[54px] w-[200px] items-center gap-2.5 rounded-[var(--radius-card)] border border-line bg-bg pl-4 pr-2 text-left text-[14px] text-ink-3 shadow-[0_8px_30px_rgba(10,12,18,0.12)] hover:border-ink-3 hover:text-ink-2 lg:flex xl:w-[260px]"
      >
        <DhikrlyIcon name="search" size={18} />
        <span className="min-w-0 flex-1 truncate">
          Search<span className="hidden xl:inline"> Dhikrly</span>
        </span>
        <kbd className="shrink-0 rounded-[10px] border border-line bg-alt px-2 py-1 font-sans text-[12px] font-semibold text-ink-2">
          {searchKeys}
        </kbd>
      </button>
    </div>
  );
}
