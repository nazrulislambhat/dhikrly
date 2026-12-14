'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';

import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import OfflinePackPrompt from '@/components/OfflinePackPrompt';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';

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

export interface NavItem {
  href: string;
  label: string;
  section: string;
  glyph: SanctuaryGlyph;
  /** Other section ids that should highlight this item. */
  aliases?: string[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Bottom tab bar on phones (the fifth slot, "More", opens the drawer). */
export const TAB_ITEMS: NavItem[] = [
  { href: '/today', label: 'Today', section: 'today', glyph: 'today' },
  { href: '/salah', label: 'Ṣalāh', section: 'salah', glyph: 'salah' },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar', glyph: 'adhkar', aliases: ['adhkaar'] },
  { href: '/quran', label: 'Qur’an', section: 'quran', glyph: 'quran' },
];

/** Drawer (phone) and sidebar (tablet/desktop) navigation. */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Worship',
    items: [
      ...TAB_ITEMS,
      { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', glyph: 'tasbih' },
    ],
  },
  {
    title: 'Daily practice',
    items: [
      { href: '/sunnah', label: 'Daily Sunnah', section: 'sunnah', glyph: 'sunnah' },
      { href: '/tadabbur', label: 'Duʿā for life', section: 'tadabbur', glyph: 'dua' },
      { href: '/adhkar/library', label: 'Ḥiṣn al-Muslim', section: 'adhkar-library', glyph: 'library' },
      { href: '/names', label: '99 Names', section: 'names', glyph: 'names' },
      { href: '/books', label: 'Fiqh library', section: 'books', glyph: 'library' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { href: '/qibla', label: 'Qibla', section: 'qibla', glyph: 'qibla' },
      { href: '/halal', label: 'Halal scanner', section: 'halal', glyph: 'halal' },
      { href: '/masjids', label: 'Local masjids', section: 'masjids', glyph: 'masjid' },
      { href: '/qada', label: 'Qaḍāʾ tracker', section: 'qada', glyph: 'qada' },
    ],
  },
  {
    title: 'Seasons & pillars',
    items: [
      { href: '/ramadan', label: 'Ramaḍān', section: 'ramadan', glyph: 'ramadan', aliases: ['ramadhan'] },
      { href: '/zakat', label: 'Zakāt', section: 'zakat', glyph: 'zakat' },
      { href: '/umrah', label: 'Ḥajj & ʿUmrah', section: 'umrah', glyph: 'umrah' },
    ],
  },
  {
    title: 'Heart & growth',
    items: [
      { href: '/ambient', label: 'Ambient focus', section: 'ambient', glyph: 'lamp' },
      { href: '/insights', label: 'Insights', section: 'insights', glyph: 'insights' },
    ],
  },
];

const FOOTER_ITEMS: NavItem[] = [
  { href: '/download', label: 'Apps & offline', section: 'download', glyph: 'download' },
  { href: '/settings', label: 'Settings & themes', section: 'settings', glyph: 'settings' },
];

const ALL_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...FOOTER_ITEMS];

export function isActiveItem(item: NavItem, active: string): boolean {
  return item.section === active || Boolean(item.aliases?.includes(active));
}

export function sectionLabel(active: string): string {
  return ALL_ITEMS.find((item) => isActiveItem(item, active))?.label ?? 'Dhikrly';
}

function Brand() {
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-display text-xl font-bold tracking-tight text-ink">Dhikrly</span>
      <span lang="ar" dir="rtl" className="font-arabic text-lg text-primary">
        ذِكْر
      </span>
    </span>
  );
}

function NavLink({
  item,
  active,
  onNavigate,
  dense = false,
}: {
  item: NavItem;
  active: string;
  onNavigate?: () => void;
  dense?: boolean;
}) {
  const current = isActiveItem(item, active);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={current ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        dense ? 'min-h-11 text-sm' : 'min-h-12 text-[15px]'
      } ${
        current
          ? 'bg-primary font-semibold text-primary-fg'
          : 'font-medium text-ink hover:bg-surface-hover'
      }`}
    >
      <SanctuaryIcon
        glyph={item.glyph}
        size={dense ? 20 : 22}
        className={current ? 'text-primary-fg' : 'text-icon'}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function NavGroups({
  active,
  onNavigate,
  dense,
}: {
  active: string;
  onNavigate?: () => void;
  dense?: boolean;
}) {
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mx-3 mb-1 mt-4 text-[11px] font-bold uppercase leading-4 tracking-[0.08em] text-muted">
            {group.title}
          </p>
          <nav aria-label={group.title} className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={active}
                onNavigate={onNavigate}
                dense={dense}
              />
            ))}
          </nav>
        </div>
      ))}
    </>
  );
}

function ThemeToggle({ dark, onToggleDark }: { dark: boolean; onToggleDark: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggleDark}
      aria-label={dark ? 'Use light appearance' : 'Use dark appearance'}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={20} />
    </button>
  );
}

export default function AppShell({ active, dark, onToggleDark, children }: AppShellProps) {
  useServiceWorker();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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

  // Global ⌘K / Ctrl+K search, Esc closes overlays.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Drawer: lock page scroll, move focus in, return focus to the menu button on close.
  useEffect(() => {
    if (!drawerOpen) return;
    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      menuButton?.focus();
    };
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);
  const moreActive = !TAB_ITEMS.some((item) => isActiveItem(item, active));

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <UpdateBanner dark={dark} />
      <CommandPaletteModal
        dark={dark}
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />

      <div className="flex min-h-dvh flex-1">
        {/* ── Sidebar: tablets & desktops ── */}
        <aside
          aria-label="Dhikrly"
          className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface md:flex"
        >
          <header className="desktop-drag-header flex h-16 items-center justify-between gap-2 px-5 [.desktop-app_&]:pl-20">
            <Link href="/today" className="no-underline" aria-label="Dhikrly, Today">
              <Brand />
            </Link>
          </header>
          <div className="px-3">
            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 text-sm text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <SanctuaryIcon glyph="search" size={18} />
              <span className="flex-1 text-left">Search</span>
              <kbd className="rounded-md border border-border px-1.5 tabular-nums text-[11px]">⌘K</kbd>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <NavGroups active={active} dense />
          </div>
          <div className="flex items-center gap-2 border-t border-border p-3">
            <div className="flex flex-1 flex-col gap-0.5">
              {FOOTER_ITEMS.map((item) => (
                <NavLink key={item.href} item={item} active={active} dense />
              ))}
            </div>
            <div className="self-end">
              <ThemeToggle dark={dark} onToggleDark={onToggleDark} />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* ── Phone header: drawer · section title · search ── */}
          <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl md:hidden">
            <div className="flex h-11 items-center justify-between gap-3">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                aria-expanded={drawerOpen}
                aria-controls="dhikrly-drawer"
                className="grid h-11 w-11 place-items-center rounded-[14px] border border-border bg-surface text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <SanctuaryIcon glyph="menu" size={22} />
              </button>
              <p className="truncate text-[15px] font-bold text-ink">{sectionLabel(active)}</p>
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                aria-label="Search Dhikrly"
                className="grid h-11 w-11 place-items-center rounded-[14px] border border-border bg-surface text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <SanctuaryIcon glyph="search" size={22} />
              </button>
            </div>
          </header>

          <main className="min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10">
            {children}
          </main>
        </div>
      </div>

      {/* ── Phone tab bar ── */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
      >
        {TAB_ITEMS.map((item) => {
          const current = isActiveItem(item, active);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? 'page' : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                current ? 'font-bold text-ink' : 'font-semibold text-muted'
              }`}
            >
              <span
                className={`grid h-[30px] w-[52px] place-items-center rounded-full ${
                  current ? 'bg-mint text-mint-ink' : ''
                }`}
              >
                <SanctuaryIcon glyph={item.glyph} size={22} />
              </span>
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="dhikrly-drawer"
          className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            moreActive ? 'font-bold text-ink' : 'font-semibold text-muted'
          }`}
        >
          <span
            className={`grid h-[30px] w-[52px] place-items-center rounded-full ${
              moreActive ? 'bg-mint text-mint-ink' : ''
            }`}
          >
            <SanctuaryIcon glyph="menu" size={22} />
          </span>
          More
        </button>
      </nav>

      {/* ── Phone drawer ── */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={closeDrawer}
            className="absolute inset-0 bg-[rgba(4,29,28,0.6)]"
          />
          <aside
            id="dhikrly-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col rounded-r-[28px] bg-surface pt-[max(1.5rem,env(safe-area-inset-top))] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 pb-2">
              <Brand />
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close menu"
                className="grid h-11 w-11 place-items-center rounded-[14px] border border-border text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <SanctuaryIcon glyph="close" size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <NavGroups active={active} onNavigate={closeDrawer} />
            </div>
            <div className="flex flex-col gap-1 border-t border-border px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
              {FOOTER_ITEMS.map((item) => (
                <NavLink key={item.href} item={item} active={active} onNavigate={closeDrawer} />
              ))}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="https://buymeacoffee.com/nazrulislambhat"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 flex-1 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-ink no-underline hover:bg-surface-hover"
                >
                  <Coffee className="h-5 w-5 text-icon" aria-hidden="true" />
                  Support Dhikrly
                </a>
                <ThemeToggle dark={dark} onToggleDark={onToggleDark} />
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      <OfflinePackPrompt />
    </div>
  );
}
