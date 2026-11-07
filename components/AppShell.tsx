'use client';

import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import {
  BookOpen,
  CalendarCheck,
  ChevronDown,
  CircleDot,
  Clock3,
  Coffee,
  Compass,
  Headphones,
  HeartHandshake,
  Landmark,
  LineChart,
  Moon,
  MoonStar,
  MoreHorizontal,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  X,
  Command,
  Smartphone,
  Download,
} from 'lucide-react';

import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import MacAppBanner from '@/components/MacAppBanner';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import { usePro } from '@/hooks/usePro';

export type AppSection =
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

const mainNavItems = [
  { href: '/salah', label: 'Ṣalāh', section: 'salah', Icon: Clock3 },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar', Icon: Sparkles },
  { href: '/quran', label: 'Qur’an', section: 'quran', Icon: BookOpen },
  { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', Icon: CircleDot },
];

export interface HubCategory {
  title: string;
  items: {
    href: string;
    label: string;
    desc: string;
    section: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

const HUB_CATEGORIES: HubCategory[] = [
  {
    title: 'Daily Worship & Tadabbur',
    items: [
      {
        href: '/adhkar',
        label: 'Daily Adhkār & Du‘ā',
        desc: 'Daily checklist, streak heatmap & habits',
        section: 'adhkar',
        Icon: CalendarCheck,
      },
      {
        href: '/names',
        label: '99 Names of Allāh',
        desc: 'Asmā’ al-Ḥusnā, audio & memorization',
        section: 'names',
        Icon: Sparkles,
      },
      {
        href: '/tadabbur',
        label: 'Situational Du‘ā',
        desc: 'Du‘ās for anxiety, grief & life situations',
        section: 'tadabbur',
        Icon: BookOpen,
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
        Icon: Sparkles,
      },
      {
        href: '/books',
        label: 'Sunni Fiqh Library',
        desc: 'Recommended books across 4 Madhhabs & where to buy',
        section: 'books',
        Icon: BookOpen,
        badge: 'New',
      },
    ],
  },
  {
    title: 'Deen Companions',
    items: [
      {
        href: '/qibla',
        label: 'Qibla Compass',
        desc: 'Accurate Ka’bah direction anywhere',
        section: 'qibla',
        Icon: Compass,
      },
      {
        href: '/masjids',
        label: 'Masjid Finder',
        desc: 'Nearby verified mosques & prayer times',
        section: 'masjids',
        Icon: Landmark,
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
      {
        href: '/ramadan',
        label: 'Ramaḍān Hub',
        desc: 'Suhoor/Iftar countdowns & Khatmah',
        section: 'ramadan',
        Icon: MoonStar,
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
        Icon: Compass,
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

const allMoreItems = HUB_CATEGORIES.flatMap((c) => c.items);

export default function AppShell({
  active,
  dark,
  onToggleDark,
  children,
}: AppShellProps) {
  useServiceWorker();
  const { isPro } = usePro();
  const [showProModal, setShowProModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const desktopDropdownRef = useRef<HTMLDivElement>(null);

  const muted = 'text-muted';
  const surface = 'border-border bg-surface/90 backdrop-blur-xl';

  useEffect(() => {
    scheduleNotifications();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        scheduleNotifications();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#041D1C' : '#F8FAF6');
  }, [dark]);

  // Global Cmd+K / Ctrl+K keyboard shortcut for Command Palette
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setDesktopDropdownOpen(false);
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Close desktop dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        desktopDropdownRef.current &&
        !desktopDropdownRef.current.contains(event.target as Node)
      ) {
        setDesktopDropdownOpen(false);
      }
    };
    if (desktopDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [desktopDropdownOpen]);

  const activeDropdownItem = allMoreItems.find(
    (item) =>
      item.section === active ||
      (item.section === 'ramadan' && active === 'ramadhan'),
  );
  const isDropdownActive = Boolean(activeDropdownItem);

  return (
    <div className="min-h-dvh flex flex-col">
      <UpdateBanner dark={dark} />
      <MacAppBanner />

      {/* Global Quick Search Command Palette */}
      <CommandPaletteModal
        dark={dark}
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />

      {/* ── Responsive Header (Visible on Tablets & Desktops: md:flex) ── */}
      <header
        className={`desktop-drag-header hidden md:sticky md:top-0 md:z-40 md:flex md:h-14 md:items-center md:border-b md:backdrop-blur-md ${surface} transition-colors`}
      >
        <div className="mx-auto flex h-full w-[min(calc(100%-2rem),72rem)] items-center gap-3 px-2 sm:px-4 lg:px-4 [.desktop-app_&]:pl-20">
          {/* Logo Mark */}
          <Link
            href="/"
            className="mr-auto inline-flex items-center gap-2.5 no-underline shrink-0 group"
            aria-label="Dhikrly home"
          >
            <span
              className="grid h-7 w-7 place-items-center rounded-[4px] border border-border bg-surface text-xs font-bold text-ink shadow-2xs transition-transform group-hover:scale-105"
              aria-hidden="true"
            >
              ذ
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-[var(--app-ink)] font-display lowercase">
                dhikrly
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
          </Link>

          {/* Quick Search Trigger (Cmd+K) */}
          <button
            type="button"
            onClick={() => setShowCommandPalette(true)}
            className="hidden lg:flex items-center gap-2 rounded-[4px] border border-border bg-surface text-muted hover:text-ink px-2.5 py-1 text-xs font-medium transition-all hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0 btn-interactive"
            title="Search tools, prayers and duas (Cmd+K)"
          >
            <Search className="h-3 w-3 text-muted" />
            <span>Search</span>
            <span className="inline-flex items-center gap-0.5 rounded-[2px] border border-border/80 px-1 py-0.2 text-[9px] font-mono text-muted">
              <Command className="h-2 w-2" />K
            </span>
          </button>

          {/* Main 4 Navigation Tabs */}
          <nav
            className="flex items-center gap-1 py-1 shrink-0"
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
                  className={`group flex min-h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[4px] px-2.5 text-xs font-medium no-underline chip-interactive ${
                    isCurrent
                      ? 'bg-surface text-ink border border-border shadow-2xs dark:bg-white/[0.08]'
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
                className={`flex min-h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[4px] px-2.5 text-xs font-medium cursor-pointer chip-interactive ${
                  isDropdownActive
                    ? 'bg-surface text-ink border border-border shadow-2xs dark:bg-white/[0.08]'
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
                <div className="absolute right-0 top-full mt-2 w-[34rem] rounded-[6px] border border-border bg-surface/98 text-ink p-4 shadow-xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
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
                      className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 text-[11px] font-medium text-muted hover:text-ink"
                    >
                      <Search className="h-3 w-3" />
                      <span>Search All</span>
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
                              className={`flex items-start gap-2.5 rounded-[4px] p-2 text-xs no-underline transition-colors ${
                                isCurrent
                                  ? 'bg-primary/10 text-primary font-medium border border-primary/20'
                                  : 'hover:bg-surface-hover text-ink'
                              }`}
                            >
                              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[2px] bg-surface-hover text-muted mt-0.5 border border-border/60">
                                <item.Icon className="h-3 w-3" />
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
                      className="inline-flex items-center gap-1.5 rounded-[4px] py-1 px-2.5 text-xs font-medium text-ink border border-border hover:bg-surface-hover transition-colors no-underline"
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
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/download"
              aria-label="Download Apps & PWA"
              title="Get Dhikrly on iOS, Android, macOS or PWA"
              className={`flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-border px-2.5 text-xs font-medium cursor-pointer btn-interactive group ${
                active === 'download'
                  ? 'bg-surface text-ink border-border shadow-2xs'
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
              className={`flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-border px-2 text-xs font-medium cursor-pointer btn-interactive group ${
                active === 'settings'
                  ? 'bg-surface text-ink border-border shadow-2xs'
                  : muted
              }`}
            >
              <UserRound className="h-3.5 w-3.5 group-hover:scale-110 transition-transform duration-200" aria-hidden="true" />
            </Link>

            <button
              type="button"
              className={`flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-border px-2 text-xs font-medium cursor-pointer btn-interactive group ${muted}`}
              onClick={onToggleDark}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? (
                <Sun className="h-3.5 w-3.5 group-hover:rotate-45 transition-transform duration-300" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 group-hover:-rotate-12 transition-transform duration-300" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content Area ── */}
      <main className="min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10">
        {/* Mobile Top Header (Visible on screens < 768px: md:hidden) */}
        <div className="sticky top-0 z-30 flex min-h-14 items-center border-b border-border bg-canvas/90 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-xl md:hidden">
          <div className="mx-auto flex h-full w-[min(calc(100%-2rem),72rem)] items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2 no-underline"
              aria-label="Dhikrly home"
            >
              <span
                className="grid h-7 w-7 place-items-center rounded-[4px] border border-border bg-surface text-xs font-bold text-ink shadow-2xs"
                aria-hidden="true"
              >
                ذ
              </span>
              <span className="text-sm font-extrabold tracking-tight text-[var(--app-ink)] font-display lowercase">
                dhikrly
              </span>
            </Link>

            <div className="flex items-center gap-1.5">
              {/* Download Link in Mobile Header */}
              <Link
                href="/download"
                className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface text-muted hover:text-ink shadow-2xs cursor-pointer"
                aria-label="Download app & install PWA"
                title="Get App"
              >
                <Smartphone className="h-3.5 w-3.5 text-primary" />
              </Link>

              {/* Quick Search in Mobile Header */}
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface text-muted hover:text-ink shadow-2xs"
                aria-label="Open search command palette"
                title="Search"
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                className="grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface text-ink shadow-2xs"
                onClick={onToggleDark}
                aria-label={
                  dark ? 'Use light appearance' : 'Use dark appearance'
                }
                title={dark ? 'Use light appearance' : 'Use dark appearance'}
              >
                {dark ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {children}
      </main>

      {/* ── Mobile Floating Bottom Dock (Screens < 768px: md:hidden) ── */}
      <nav
        className={`fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md grid grid-cols-5 gap-1 rounded-[8px] border border-border bg-surface/95 p-1 shadow-lg backdrop-blur-xl md:hidden ${surface}`}
        aria-label="Main mobile navigation"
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
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[4px] text-[10px] font-medium no-underline transition-all ${
                isCurrent
                  ? 'bg-surface text-ink border border-border shadow-2xs dark:bg-white/[0.08]'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <item.Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* More Button */}
        <button
          type="button"
          onClick={() => setShowMoreMenu(true)}
          className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[4px] text-[10px] font-medium transition-all cursor-pointer ${
            isDropdownActive
              ? 'bg-surface text-ink border border-border shadow-2xs dark:bg-white/[0.08]'
              : 'text-muted hover:text-ink'
          }`}
          aria-expanded={showMoreMenu}
          aria-label="More Dhikrly pages"
        >
          <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* ── Mobile Bottom Sheet Drawer ── */}
      {showMoreMenu && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs md:hidden">
          <div
            className="fixed inset-0"
            onClick={() => setShowMoreMenu(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[85dvh] overflow-y-auto rounded-t-[8px] border-t border-border bg-surface p-5 shadow-2xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--app-ink)] font-display">
                  Explore Dhikrly
                </h3>
                <p className="text-xs text-[var(--app-muted)]">
                  All daily tools for your deen
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                className="grid h-7 w-7 place-items-center rounded-[4px] border border-border text-muted hover:text-ink"
                aria-label="Close menu"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {HUB_CATEGORIES.map((cat) => (
                <div key={cat.title}>
                  <h4 className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    {cat.title}
                  </h4>
                  <div className="grid gap-1.5">
                    {cat.items.map((item) => {
                      const isCurrent =
                        active === item.section ||
                        (item.section === 'ramadan' && active === 'ramadhan') ||
                        (item.section === 'adhkar' && active === 'adhkaar');

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setShowMoreMenu(false)}
                          className={`flex items-center gap-3 rounded-[4px] border p-2.5 no-underline transition-all ${
                            isCurrent
                              ? 'border-primary/40 bg-primary/10 text-primary font-medium'
                              : 'border-border bg-surface hover:bg-surface-hover text-ink'
                          }`}
                        >
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[2px] bg-surface-hover text-muted border border-border/60">
                            <item.Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-ink">
                              {item.label}
                            </span>
                            <span className="block text-[10px] text-muted truncate">
                              {item.desc}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-3 border-t border-border">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-[4px] py-2.5 px-4 text-xs font-medium text-ink border border-border hover:bg-surface-hover transition-colors no-underline"
              >
                <Coffee className="h-4 w-4 text-muted" />
                <span>Support Dhikrly</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {showProModal && (
        <DhikrlyProModal dark={dark} onClose={() => setShowProModal(false)} />
      )}
    </div>
  );
}
