'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import AuthModal from '@/components/AuthModal';
import { cx } from '@/components/ui';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import { BOTTOM_TABS, bottomTabFor, type BottomTab } from '@/lib/navigation';

const TAB_ICON: Record<BottomTab, DhikrlyIconName> = {
  today: 'today',
  prayer: 'mat',
  quran: 'book',
  dhikr: 'beads',
  more: 'more',
};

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

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <UpdateBanner dark={dark} />
      {showSearch && <CommandPaletteModal dark={dark} isOpen={showSearch} onClose={() => setShowSearch(false)} />}
      {showAuth && <AuthModal dark={dark} onClose={() => setShowAuth(false)} />}

      <header className="desktop-drag-header hidden h-8 [.desktop-app_&]:block" aria-hidden="true" />
      <main className="mx-auto w-full max-w-[1100px] pb-[calc(96px+env(safe-area-inset-bottom))]">{children}</main>

      {/* One floating pill for navigation on every screen size. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 pointer-events-none"
      >
        <div className="pointer-events-auto flex w-full max-w-[440px] items-stretch justify-between gap-1 rounded-full border border-line bg-bg p-1.5 shadow-[0_8px_30px_rgba(10,12,18,0.12)] md:w-auto md:max-w-none md:gap-1.5">
          {BOTTOM_TABS.map((t) => {
            const on = t.id === tab;
            return (
              <Link
                key={t.id}
                href={t.href}
                aria-current={on ? 'page' : undefined}
                className={cx(
                  'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] md:flex-none md:flex-row md:gap-2 md:px-4 md:py-2.5 md:text-[14px]',
                  on ? 'bg-tint-soft font-semibold text-tint' : 'font-medium text-ink-2 hover:bg-alt hover:text-ink',
                )}
              >
                <DhikrlyIcon name={TAB_ICON[t.id]} size={22} strokeWidth={on ? 2 : 1.75} />
                <span>{t.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setShowSearch(true)}
            aria-label="Search, Ctrl K"
            className="hidden items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium text-ink-2 hover:bg-alt hover:text-ink md:flex"
          >
            <DhikrlyIcon name="search" size={22} />
            <span>Search</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
