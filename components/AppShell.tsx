'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import {
  CalendarCheck,
  ChevronDown,
  Coffee,
  Headphones,
  HeartHandshake,
  LineChart,
  Moon,
  MoreHorizontal,
  Scale,
  Search,
  ShieldCheck,
  BookmarkCheck,
  Sun,
  UserRound,
  X,
  Command,
  Smartphone,
  Download,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import {
  CompassBrandIcon,
  CrescentBrandIcon,
  LampBrandIcon,
  MihrabBrandIcon,
  OpenBookBrandIcon,
  PrayerBeadsBrandIcon,
} from '@/components/BrandIcon';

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
const mainNavItems = [
  { href: '/salah', label: 'Ṣalāh', section: 'salah', Icon: MihrabBrandIcon },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar', Icon: LampBrandIcon },
  { href: '/quran', label: 'Qur’an', section: 'quran', Icon: OpenBookBrandIcon },
  { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', Icon: PrayerBeadsBrandIcon },
];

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
      {
        href: '/adhkar',
        label: 'Daily Adhkār & Du‘ā',
        desc: 'Daily checklist, streak heatmap & habits',
        section: 'adhkar',
        Icon: LampBrandIcon,
      },
      {
        href: '/names',
        label: '99 Names of Allāh',
        desc: 'Asmā’ al-Ḥusnā, audio & memorization',
        section: 'names',
        Icon: CrescentBrandIcon,
      },
      {
        href: '/tadabbur',
        label: 'Situational Du‘ā',
        desc: 'Du‘ās for anxiety, grief & life situations',
        section: 'tadabbur',
        Icon: OpenBookBrandIcon,
      },
      {
        href: '/sunnah',
        label: 'Daily Sunnah Player',
        desc: 'Revive prophetic daily habits & audio',
        section: 'sunnah',
        Icon: HeartHandshake,
      },
      {
        href: '/adhkar/library',
        label: 'Ḥiṣn al-Muslim Library',
        desc: 'Categorized Adhkār collection & counters',
        section: 'adhkar-library',
        Icon: BookmarkCheck,
      },
      {
        href: '/books',
        label: 'Sunni Fiqh Library',
        desc: 'Recommended books across 4 Madhhabs & where to buy',
        section: 'books',
        Icon: OpenBookBrandIcon,
        badge: 'New',
      },
    ],
  },
  {
    title: 'Tools',
    items: [
      { href: '/qibla', label: 'Qibla', section: 'qibla', glyph: 'qibla' },
      { href: '/halal', label: 'Halal scanner', section: 'halal', glyph: 'halal' },
      { href: '/masjids', label: 'Local masjids', section: 'masjids', glyph: 'masjid' },
      { href: '/qada', label: 'Qaḍāʾ tracker', section: 'qada', glyph: 'qada' },
      {
        href: '/qibla',
        label: 'Qibla Compass',
        desc: 'Accurate Ka’bah direction anywhere',
        section: 'qibla',
        Icon: CompassBrandIcon,
      },
      {
        href: '/masjids',
        label: 'Masjid Finder',
        desc: 'Nearby verified mosques & prayer times',
        section: 'masjids',
        Icon: MihrabBrandIcon,
      },
      {
        href: '/halal',
        label: 'Halal Food Scanner',
        desc: 'Barcode lookup & E-number additives',
        section: 'halal',
        Icon: ShieldCheck,
      },
      {
        href: '/qada',
        label: 'Qadā Tracker',
        desc: 'Track & repay missed prayers systematically',
        section: 'qada',
        Icon: CalendarCheck,
      },
    ],
  },
  {
    title: 'Seasons & pillars',
    items: [
      { href: '/ramadan', label: 'Ramaḍān', section: 'ramadan', glyph: 'ramadan', aliases: ['ramadhan'] },
      { href: '/zakat', label: 'Zakāt', section: 'zakat', glyph: 'zakat' },
      { href: '/umrah', label: 'Ḥajj & ʿUmrah', section: 'umrah', glyph: 'umrah' },
      {
        href: '/ramadan',
        label: 'Ramaḍān Hub',
        desc: 'Suhoor/Iftar countdowns & Khatmah',
        section: 'ramadan',
        Icon: CrescentBrandIcon,
      },
      {
        href: '/zakat',
        label: 'Zakāt & Nisāb',
        desc: 'Live gold/silver rates & wealth calculator',
        section: 'zakat',
        Icon: Scale,
      },
      {
        href: '/umrah',
        label: 'Ḥajj & ‘Umrah',
        desc: 'Live Ṭawāf & Sa‘ī round counters & Talbiyah',
        section: 'umrah',
        Icon: CompassBrandIcon,
      },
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
      {/* ── Responsive Header (Visible on Tablets & Desktops: md:flex) ── */}
      <header
        className={`desktop-drag-header hidden md:sticky md:top-0 md:z-40 md:flex md:h-14 md:items-center md:border-b md:backdrop-blur-md ${surface} transition-colors`}
      >
        <div className="mx-auto flex h-full w-[min(calc(100%-2rem),72rem)] items-center gap-3 px-2 sm:px-4 lg:px-4 [.desktop-app_&]:pl-20">
          {/* Logo Mark */}
          <Link
            href="/"
            className="mr-auto inline-flex items-center no-underline shrink-0 group transition-transform hover:scale-[1.02]"
            aria-label="Dhikrly home"
          >
            <BrandLogo size="sm" />
          </Link>

          {/* Main 4 Navigation Tabs */}
          <nav
            className="flex items-center gap-1.5 py-1 shrink-0"
            aria-label="Main navigation"
          >
            {mainNavItems.map((item) => {
              const isCurrent =
                active === item.section ||
                (item.section === 'adhkar' && active === 'adhkaar');

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`group flex min-h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3 text-xs font-medium no-underline chip-interactive ${
                    isCurrent
                      ? 'bg-primary text-white shadow-xs font-semibold'
                      : 'text-muted hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  <item.Icon className="h-3.5 w-3.5 group-hover:scale-110 transition-transform duration-200" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Explore Dhikrly Hubs Dropdown */}
            <div className="relative shrink-0" ref={desktopDropdownRef}>
              <button
                type="button"
                onClick={() => setDesktopDropdownOpen((v) => !v)}
                aria-expanded={desktopDropdownOpen}
                className={`flex min-h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3 text-xs font-medium cursor-pointer chip-interactive ${
                  isDropdownActive
                    ? 'bg-primary text-white shadow-xs font-semibold'
                    : 'text-muted hover:bg-surface-hover hover:text-ink'
                }`}
              >
                <span>
                  {activeDropdownItem ? activeDropdownItem.label : 'Explore'}
                </span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-200 ${desktopDropdownOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {desktopDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-[34rem] rounded-2xl border border-border bg-surface/98 text-ink p-4 shadow-xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2 pb-3 mb-2 border-b border-[var(--app-line)] flex items-center justify-between">
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-dhikr-700 dark:text-dhikr-400">
                        Explore Dhikrly
                      </span>
                      <p className="text-[11px] text-sakinah-400">
                        All spiritual tools for your daily deen
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopDropdownOpen(false);
                        setShowCommandPalette(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted hover:text-ink hover:border-primary/40 transition-colors cursor-pointer"
                    >
                      <Search className="h-3 w-3" />
                      <span>Search All</span>
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-border/80 px-1.5 py-0.2 text-[9px] font-mono text-muted">
                        <Command className="h-2 w-2" />K
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 max-h-[25rem] overflow-y-auto pr-1">
                    {HUB_CATEGORIES.map((cat) => (
                      <div key={cat.title} className="space-y-1">
                        <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                          {cat.title}
                        </span>
                        {cat.items.map((item) => {
                          const isCurrent =
                            active === item.section ||
                            (item.section === 'ramadan' &&
                              active === 'ramadhan');
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setDesktopDropdownOpen(false)}
                              className={`flex items-start gap-2.5 rounded-xl p-2.5 text-xs no-underline transition-colors ${
                                isCurrent
                                  ? 'bg-primary/10 text-primary font-medium border border-primary/20'
                                  : 'hover:bg-surface-hover text-ink'
                              }`}
                            >
                              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-surface-hover text-muted mt-0.5 border border-border/60">
                                <item.Icon className="h-3.5 w-3.5" />
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium leading-tight truncate">
                                  {item.label}
                                </p>
                                <p className="text-[10px] text-muted leading-tight truncate mt-0.5">
                                  {item.desc}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 pt-3 border-t border-border flex items-center justify-between px-2">
                    <a
                      href="https://buymeacoffee.com/nazrulislambhat"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full py-1.5 px-3 text-xs font-medium text-ink border border-border hover:bg-surface-hover transition-colors no-underline"
                    >
                      <Coffee className="h-3 w-3 text-muted" />
                      <span>Support Dhikrly</span>
                    </a>

                    <Link
                      href="/settings"
                      onClick={() => setDesktopDropdownOpen(false)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Settings & Profile →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/download"
              aria-label="Download Apps & PWA"
              title="Get Dhikrly on iOS, Android, macOS or PWA"
              className={`flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3 text-xs font-medium cursor-pointer btn-interactive group ${
                active === 'download'
                  ? 'bg-surface text-ink border-border shadow-2xs font-semibold'
                  : muted
              }`}
            >
              <Smartphone
                className="h-3.5 w-3.5 text-primary group-hover:scale-110 transition-transform duration-200"
                aria-hidden="true"
              />
              <span className="hidden xl:inline">Get App</span>
            </Link>

            <Link
              href="/settings"
              aria-label="Settings and Profile"
              title="Settings & Profile"
              className={`flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-2.5 text-xs font-medium cursor-pointer btn-interactive group ${
                active === 'settings'
                  ? 'bg-surface text-ink border-border shadow-2xs font-semibold'
                  : muted
              }`}
            >
              <UserRound className="h-3.5 w-3.5 group-hover:scale-110 transition-transform duration-200" aria-hidden="true" />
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
              <kbd className="rounded-md border border-border px-1.5 font-mono text-[11px]">⌘K</kbd>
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
        </div>
      </header>

      {/* ── Main Content Area ── */}
      <main className="min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10">
        {/* Mobile Top Header (Visible on screens < 768px: md:hidden) */}
        <div className="sticky top-0 z-30 flex min-h-14 items-center border-b border-border bg-canvas/90 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-xl md:hidden">
          <div className="mx-auto flex h-full w-[min(calc(100%-2rem),72rem)] items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center no-underline group transition-transform hover:scale-[1.02]"
              aria-label="Dhikrly home"
            >
              <BrandLogo size="sm" />
            </Link>

            <div className="flex items-center gap-1.5">
              {/* Download Link in Mobile Header */}
              <Link
                href="/download"
                className="grid h-8 w-8 place-items-center rounded-full border border-border bg-surface text-muted hover:text-ink shadow-2xs cursor-pointer"
                aria-label="Download app & install PWA"
                title="Get App"
              >
                <Smartphone className="h-3.5 w-3.5 text-primary" />
              </Link>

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
