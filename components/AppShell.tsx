'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import SanctuaryIcon from '@/components/SanctuaryIcon';
import LauncherSheet from '@/components/LauncherSheet';
import { useStoredJSON } from '@/hooks/useStoredJSON';
import { minutesLabel, useMounted, useNow } from '@/hooks/useClock';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { getSalahSettings } from '@/lib/salahStorage';
import { formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { PRAYER_LABELS } from '@/lib/prayerDial';
import {
  NAV_GROUPS,
  OPEN_LAUNCHER_EVENT,
  TAB_ITEMS,
  groupOf,
  isActiveItem,
  sectionLabel,
  type NavItem,
} from '@/lib/navigation';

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
export type { NavGroup, NavItem } from '@/lib/navigation';
export { NAV_GROUPS, TAB_ITEMS, isActiveItem, sectionLabel } from '@/lib/navigation';
const mainNavItems = [
  { href: '/salah', label: 'Ṣalāh', section: 'salah', Icon: MihrabBrandIcon },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar', Icon: LampBrandIcon },
  { href: '/quran', label: 'Qur’an', section: 'quran', Icon: OpenBookBrandIcon },
  { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', Icon: PrayerBeadsBrandIcon },
];

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-deep font-arabic text-lg text-gold" aria-hidden="true">
        ذ
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-ink">Dhikrly</span>
    </span>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: string }) {
  const current = isActiveItem(item, active);
  return (
    <Link
      href={item.href}
      aria-current={current ? 'page' : undefined}
      className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        current
          ? 'bg-mint font-bold text-mint-ink shadow-[inset_3px_0_0_var(--app-primary)]'
          : 'font-medium text-ink hover:bg-surface-hover'
      }`}
    >
      <SanctuaryIcon glyph={item.glyph} size={20} className={current ? '' : 'text-icon'} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
const HUB_CATEGORIES: HubCategory[] = [
  {
    title: 'Daily Worship & Tadabbur',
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
    title: 'Deen Companions',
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
    title: 'Sacred Seasons & Pillars',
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
    title: 'Mind, Heart & Growth',
    items: [
      {
        href: '/ambient',
        label: 'Ambient Focus',
        desc: 'Islamic soundscapes & dhikr breathing',
        section: 'ambient',
        Icon: Headphones,
      },
      {
        href: '/insights',
        label: 'Spiritual Insights',
        desc: 'Daily trends, consistency & habit streaks',
        section: 'insights',
        Icon: LineChart,
      },
      {
        href: '/settings',
        label: 'Settings & Cloud Sync',
        desc: 'Calculation methods, sounds & backup',
        section: 'settings',
        Icon: UserRound,
      },
      {
        href: '/download',
        label: 'Download & Apps',
        desc: 'iOS, Android, macOS & Instant PWA',
        section: 'download',
        Icon: Smartphone,
        badge: 'PWA',
      },
    ],
  },
];

const SIDEBAR_GROUPS_KEY = 'dhikrly_sidebar_groups_v1';
const sanitizeOpen = (raw: unknown): Record<string, boolean> =>
  raw && typeof raw === 'object'
    ? Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, v]) => typeof v === 'boolean')) as Record<string, boolean>
    : {};

/** Groups fold to one line; Worship and the current page's group start open. */
function SidebarGroups({ active }: { active: string }) {
  const [stored, setStored] = useStoredJSON<Record<string, boolean>>(SIDEBAR_GROUPS_KEY, {}, sanitizeOpen);
  const currentGroup = groupOf(active);
  return (
    <>
      {NAV_GROUPS.map((group, index) => {
        const holdsCurrent = group.title === currentGroup;
        const open = holdsCurrent || (stored[group.title] ?? index === 0);
        const listId = `sidebar-group-${index}`;
        return (
          <div key={group.title} className="mt-3 first:mt-1">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              disabled={holdsCurrent}
              onClick={() => setStored({ ...stored, [group.title]: !open })}
              className="flex min-h-8 w-full items-center justify-between rounded-lg px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink disabled:cursor-default disabled:hover:text-muted"
            >
              <span>{group.title}</span>
              <span className="flex items-center gap-1 text-[12px] tracking-normal" aria-hidden="true">
                {open ? null : group.items.length}
                <SanctuaryIcon
                  glyph="chevron"
                  size={14}
                  className={`transition-transform ${open ? 'rotate-90' : ''} ${holdsCurrent ? 'opacity-0' : ''}`}
                />
              </span>
            </button>
            {open ? (
              <nav id={listId} aria-label={group.title} className="motion-unfold mt-0.5 flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <SidebarLink key={item.href} item={item} active={active} />
                ))}
              </nav>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

/** Live next prayer at the foot of the sidebar. */
function SidebarNextPrayer() {
  const mounted = useMounted();
  const now = useNow(30_000);
  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted]);
  const location = settings?.location ?? null;
  const { times } = usePrayerTimes(location, settings?.calcMethod ?? 'Karachi', settings?.asrMethod ?? 'Standard');
  const next = times ? getCurrentAndNextPrayer(times, now) : null;

  return (
    <Link
      href="/salah"
      className="block rounded-2xl bg-deep p-3.5 text-deep-fg no-underline transition-colors hover:bg-deep-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {next && location ? (
        <>
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-deep-muted">
            Next · {PRAYER_LABELS[next.next].en}
          </span>
          <span className="mt-0.5 flex items-baseline gap-2" suppressHydrationWarning>
            <span className="font-display text-lg font-bold">{formatTime(next.nextTime, location.timezone)}</span>
            <span className="text-[13px] font-semibold text-gold">in {minutesLabel(next.minutesUntilNext)}</span>
          </span>
        </>
      ) : (
        <>
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-deep-muted">Prayer times</span>
          <span className="mt-0.5 block text-sm font-semibold">{mounted && !location ? 'Set your location' : 'Loading…'}</span>
        </>
      )}
    </Link>
  );
}

function IconLink({ href, glyph, label, current }: { href: string; glyph: 'settings' | 'download'; label: string; current: boolean }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={current ? 'page' : undefined}
      className={`grid h-11 flex-1 place-items-center rounded-xl border no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        current ? 'border-primary bg-mint text-mint-ink' : 'border-border text-icon hover:bg-surface-hover'
      }`}
    >
      <SanctuaryIcon glyph={glyph} size={20} />
    </Link>
  );
}

export default function AppShell({ active, dark, onToggleDark, children }: AppShellProps) {
  useServiceWorker();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const closeLauncher = useCallback(() => setLauncherOpen(false), []);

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

  // Global ⌘K / Ctrl+K search; Today's "All tools" opens the launcher.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    const openLauncher = () => setLauncherOpen(true);
    window.addEventListener('keydown', handleKey);
    window.addEventListener(OPEN_LAUNCHER_EVENT, openLauncher);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener(OPEN_LAUNCHER_EVENT, openLauncher);
    };
  }, []);

  const moreActive = !TAB_ITEMS.some((item) => isActiveItem(item, active));
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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
          <header className="desktop-drag-header flex h-16 items-center px-5 [.desktop-app_&]:pl-20">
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
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 text-sm text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <SanctuaryIcon glyph="search" size={18} />
              <span className="flex-1 text-left">Search</span>
              <kbd className="rounded-md border border-border px-1.5 tabular-nums text-[11px]">⌘K</kbd>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-2">
            <SidebarGroups active={active} />
          </div>
          <div className="space-y-2 border-t border-border p-3">
            <SidebarNextPrayer />
            <div className="flex gap-2">
              <IconLink href="/settings" glyph="settings" label="Settings & themes" current={active === 'settings'} />
              <IconLink href="/download" glyph="download" label="Apps & offline" current={active === 'download'} />
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={dark ? 'Use light appearance' : 'Use dark appearance'}
                title={dark ? 'Light appearance' : 'Dark appearance'}
                className="grid h-11 flex-1 place-items-center rounded-xl border border-border text-icon transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
                <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={20} />
              </button>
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
          {/* ── Phone header: menu · section title · search ── */}
          <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl md:hidden">
            <div className="flex h-11 items-center justify-between gap-3">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setLauncherOpen(true)}
                aria-label="Open menu"
                aria-expanded={launcherOpen}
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

          <main className="page-enter min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10">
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
          onClick={() => setLauncherOpen(true)}
          aria-expanded={launcherOpen}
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

      <LauncherSheet
        open={launcherOpen}
        active={active}
        dark={dark}
        onToggleDark={onToggleDark}
        onClose={closeLauncher}
      />

      <OfflinePackPrompt />
    </div>
  );
}
