'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import OfflinePackPrompt from '@/components/OfflinePackPrompt';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import LauncherSheet from '@/components/LauncherSheet';
import { QuickAddDialog, OPEN_QUICK_ADD_EVENT } from '@/components/QuickAdd';
import { BrandLogo } from '@/components/BrandLogo';
import { OPEN_LAUNCHER_EVENT, TAB_ITEMS, isActiveItem, sectionLabel } from '@/lib/navigation';

export type AppSection =
  | 'today'
  | 'adhkar'
  | 'salah'
  | 'quran'
  | 'tasbeeh'
  | 'qibla'
  | 'ramadan'
  | 'masjids'
  | 'ambient'
  | 'insights'
  | 'settings'
  | 'download'
  | 'books'
  | (string & {});

interface AppShellProps {
  active: AppSection;
  dark: boolean;
  onToggleDark: () => void;
  children: React.ReactNode;
}

export type { NavGroup, NavItem } from '@/lib/navigation';
export { NAV_GROUPS, TAB_ITEMS, isActiveItem, sectionLabel } from '@/lib/navigation';

interface DockItem {
  href: string;
  label: string;
  section: string;
  glyph: SanctuaryGlyph;
  /** Only on wider screens; phones keep the dock to five buttons. */
  wide?: boolean;
}

/** The floating dock: the same places on every screen size, plus All and quick add. */
const DOCK_ITEMS: DockItem[] = [
  ...TAB_ITEMS.map((t) => ({ href: t.href, label: t.label, section: t.section, glyph: t.glyph, wide: t.section === 'quran' })),
  { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', glyph: 'tasbih', wide: true },
  { href: '/qibla', label: 'Qibla', section: 'qibla', glyph: 'qibla', wide: true },
];

/** True when a key press should not trigger a shortcut (typing in a field). */
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function Dock({
  active,
  launcherOpen,
  onAll,
  onAdd,
}: {
  active: string;
  launcherOpen: boolean;
  onAll: () => void;
  onAdd: () => void;
}) {
  const inDock = DOCK_ITEMS.some((d) => isActiveItem({ ...d, aliases: [] }, active));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 print:hidden"
    >
      <div className="flex items-center gap-1 rounded-[24px] bg-deep p-1.5 shadow-[0_16px_34px_rgba(7,59,58,0.38)] md:gap-1.5 md:p-[7px]">
        {DOCK_ITEMS.map((item) => {
          const current = isActiveItem({ ...item, aliases: item.section === 'adhkar' ? ['adhkaar'] : [] }, active);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              className={`${item.wide ? 'hidden md:flex' : 'flex'} h-[46px] items-center gap-2 rounded-[17px] text-sm no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                current ? 'bg-deep-raised px-3.5 font-bold text-deep-fg' : 'w-[46px] justify-center text-deep-muted hover:bg-deep-raised hover:text-deep-fg'
              }`}
            >
              <SanctuaryIcon glyph={item.glyph} size={21} className={current ? 'text-gold' : ''} />
              {current ? <span className="hidden sm:inline">{item.label}</span> : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onAll}
          aria-label="All pages"
          title="All pages"
          aria-expanded={launcherOpen}
          aria-controls="dhikrly-drawer"
          className={`flex h-[46px] w-[46px] items-center justify-center rounded-[17px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
            !inDock || launcherOpen ? 'bg-deep-raised text-gold' : 'text-deep-muted hover:bg-deep-raised hover:text-deep-fg'
          }`}
        >
          <SanctuaryIcon glyph="menu" size={21} />
        </button>
        <span className="mx-1 h-7 w-px bg-deep-line" aria-hidden="true" />
        <button
          type="button"
          onClick={onAdd}
          aria-label="Quick add (Q)"
          title="Quick add (Q)"
          className="grid h-[46px] w-[46px] place-items-center rounded-[17px] bg-gold text-deep transition-[filter] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-fg"
        >
          <SanctuaryIcon glyph="plus" size={24} />
        </button>
      </div>
    </nav>
  );
}

export default function AppShell({ active, dark, onToggleDark, children }: AppShellProps) {
  useServiceWorker();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const closeLauncher = useCallback(() => setLauncherOpen(false), []);
  const closeQuickAdd = useCallback(() => setQuickAddOpen(false), []);

  useEffect(() => {
    scheduleNotifications();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') scheduleNotifications();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#041D1C' : '#F8FAF6');
  }, [dark]);

  // ⌘K / Ctrl+K search, Q for quick add; other parts of the app can open the launcher or quick add.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setQuickAddOpen(false);
      } else if ((e.key === 'q' || e.key === 'Q') && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    };
    const openLauncher = () => setLauncherOpen(true);
    const openQuickAdd = () => setQuickAddOpen(true);
    window.addEventListener('keydown', handleKey);
    window.addEventListener(OPEN_LAUNCHER_EVENT, openLauncher);
    window.addEventListener(OPEN_QUICK_ADD_EVENT, openQuickAdd);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener(OPEN_LAUNCHER_EVENT, openLauncher);
      window.removeEventListener(OPEN_QUICK_ADD_EVENT, openQuickAdd);
    };
  }, []);

  const iconButton =
    'grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-icon transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <UpdateBanner dark={dark} />
      <CommandPaletteModal
        dark={dark}
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />

      {/* ── Top bar: brand, page name on phones, search, settings, theme ── */}
      <header className="desktop-drag-header sticky top-0 z-30 border-b border-border bg-canvas/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl [.desktop-app_&]:pl-20">
        <div className="mx-auto flex h-14 w-[min(100%-2rem,68rem)] items-center justify-between gap-3 md:h-16">
          <Link href="/today" className="flex shrink-0 items-center gap-3 no-underline" aria-label="Dhikrly, Today">
            <BrandLogo size="sm" />
          </Link>
          <p className="min-w-0 truncate text-[15px] font-bold text-ink md:hidden">{sectionLabel(active)}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              aria-label="Search Dhikrly"
              className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-2.5 text-sm text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:w-56 md:px-3"
            >
              <SanctuaryIcon glyph="search" size={18} />
              <span className="hidden flex-1 text-left md:inline">Search</span>
              <kbd className="hidden rounded-md border border-border px-1.5 text-[11px] md:inline">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? 'Use light appearance' : 'Use dark appearance'}
              title={dark ? 'Light appearance' : 'Dark appearance'}
              className={`${iconButton} hidden sm:grid`}
            >
              <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={19} />
            </button>
            <Link
              href="/settings"
              aria-label="Settings & themes"
              title="Settings & themes"
              aria-current={active === 'settings' ? 'page' : undefined}
              className={`${iconButton} no-underline`}
            >
              <SanctuaryIcon glyph="settings" size={19} />
            </Link>
          </div>
        </div>
      </header>

      <main className="page-enter min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(7rem+env(safe-area-inset-bottom))]">
        {children}
      </main>

      <Dock
        active={active}
        launcherOpen={launcherOpen}
        onAll={() => setLauncherOpen(true)}
        onAdd={() => setQuickAddOpen(true)}
      />

      <LauncherSheet
        open={launcherOpen}
        active={active}
        dark={dark}
        onToggleDark={onToggleDark}
        onClose={closeLauncher}
      />
      <QuickAddDialog open={quickAddOpen} onClose={closeQuickAdd} />

      <OfflinePackPrompt />
    </div>
  );
}
