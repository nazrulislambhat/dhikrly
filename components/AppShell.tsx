'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { useAuth } from '@/hooks/useAuth';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import AuthModal from '@/components/AuthModal';
import { Toggle, cx } from '@/components/ui';
import { NAV_GROUPS, BOTTOM_TABS, bottomTabFor, type BottomTab } from '@/lib/navigation';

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
  onToggleDark: () => void;
  children: React.ReactNode;
}

function normalize(active: AppSection): string {
  if (active === 'home') return 'today';
  if (active === 'adhkaar') return 'adhkar';
  if (active === 'ramadhan') return 'ramadan';
  return active;
}

/** Navigation icons. These are the only icons in the app. */
function TabIcon({ id, active }: { id: BottomTab; active: boolean }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: active ? 2.1 : 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (id) {
    case 'today':
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="4" />
          <path d="M12 4v2M5 13H3M21 13h-2M6.3 7.3l1.4 1.4M17.7 7.3l-1.4 1.4M3 19h18" />
        </svg>
      );
    case 'prayer':
      return (
        <svg {...common}>
          <path d="M6 21V9a6 6 0 0 1 12 0v12zM6 21h12M9.5 21v-7a2.5 2.5 0 0 1 5 0v7" />
        </svg>
      );
    case 'quran':
      return (
        <svg {...common}>
          <path d="M3 6c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0-3-1.5-6-1.5-9 0zM12 6v13" />
        </svg>
      );
    case 'dhikr':
      return (
        <svg {...common}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <circle key={a} cx={(12 + 7.5 * Math.sin((a * Math.PI) / 180)).toFixed(2)} cy={(12 - 7.5 * Math.cos((a * Math.PI) / 180)).toFixed(2)} r="1.6" />
          ))}
        </svg>
      );
    default:
      return (
        <svg {...common} fill={active ? 'currentColor' : 'none'}>
          <circle cx="6" cy="12" r="1.4" />
          <circle cx="12" cy="12" r="1.4" />
          <circle cx="18" cy="12" r="1.4" />
        </svg>
      );
  }
}

export default function AppShell({ active, dark, onToggleDark, children }: AppShellProps) {
  useServiceWorker();
  const { user } = useAuth();
  const [showSearch, setShowSearch] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const section = normalize(active);
  const tab = bottomTabFor(section);
  const displayName: string = user?.user_metadata?.full_name || user?.email || '';
  const initial = (displayName[0] || 'U').toUpperCase();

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

      <div className="flex min-w-0">
        {/* Desktop: plain text sidebar with every tool. */}
        <aside
          aria-label="Sidebar"
          className="sticky top-0 hidden h-dvh w-[var(--sidebar-width)] flex-none flex-col border-r border-line bg-bg md:flex [.desktop-app_&]:pt-8"
        >
          <div className="px-6 pt-7 pb-4">
            <Link href="/today" className="text-[22px] font-extrabold tracking-[-0.03em] text-ink">
              Dhikrly
            </Link>
          </div>
          <div className="px-4 pb-2">
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="flex h-10 w-full items-center justify-between rounded-[12px] bg-alt px-3.5 text-[14px] text-ink-2 hover:bg-fill"
            >
              <span>Search</span>
              <kbd className="font-sans text-[12px] text-ink-2">Ctrl K</kbd>
            </button>
          </div>
          <nav aria-label="All tools" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="mt-4">
                <div className="px-2.5 pb-1 text-[12.5px] font-semibold text-ink-2">{group.title}</div>
                {group.items.map((item) => {
                  const on = item.section === section;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={on ? 'page' : undefined}
                      className={cx(
                        'block rounded-[10px] px-2.5 py-[7px] text-[14.5px]',
                        on ? 'bg-tint-soft font-semibold text-tint' : 'text-ink hover:bg-alt',
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="border-t border-line px-4 py-3">
            <div className="flex items-center justify-between px-2.5 py-1.5 text-[14.5px] text-ink">
              <span>Dark mode</span>
              <Toggle checked={dark} onChange={onToggleDark} label="Dark mode" />
            </div>
            <Link
              href="/settings"
              aria-current={section === 'settings' ? 'page' : undefined}
              className={cx('block rounded-[10px] px-2.5 py-[7px] text-[14.5px]', section === 'settings' ? 'bg-tint-soft font-semibold text-tint' : 'text-ink hover:bg-alt')}
            >
              Settings
            </Link>
            {user ? (
              <Link href="/settings" className="mt-1 flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 hover:bg-alt">
                <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-tint text-[13px] font-semibold text-on-tint">{initial}</span>
                <span className="min-w-0 truncate text-[14px] text-ink">{displayName}</span>
              </Link>
            ) : (
              <button type="button" onClick={() => setShowAuth(true)} className="mt-1 block w-full rounded-[10px] px-2.5 py-[7px] text-left text-[14.5px] font-semibold text-tint hover:bg-tint-soft">
                Sign in to sync
              </button>
            )}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="desktop-drag-header hidden h-8 [.desktop-app_&]:block" aria-hidden="true" />
          <main className="mx-auto w-full max-w-[1100px] pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+24px)] md:pb-16">{children}</main>
        </div>
      </div>

      {/* Phone: five-item bottom navigation. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-line bg-bg pt-2 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
      >
        {BOTTOM_TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Link
              key={t.id}
              href={t.href}
              aria-current={on ? 'page' : undefined}
              className={cx('flex min-w-[64px] flex-col items-center gap-1 text-[11.5px]', on ? 'font-semibold text-tint' : 'font-medium text-ink-2')}
            >
              <TabIcon id={t.id} active={on} />
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
