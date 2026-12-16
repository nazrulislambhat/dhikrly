'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Coffee,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { useAuth } from '@/hooks/useAuth';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import QuickAddDialog from '@/components/QuickAddDialog';
import AuthModal from '@/components/AuthModal';
import { KhatamStar } from '@/components/zellige/KhatamStar';

export type AppSection =
  | 'home'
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

const SIDEBAR_COLLAPSED_KEY = 'dhikrly_sidebar_collapsed_v1';

const primaryNavItems = [
  { href: '/', label: 'Today', section: 'home' },
  { href: '/salah', label: 'Ṣalāh', section: 'salah' },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar' },
  { href: '/quran', label: 'Qur’an', section: 'quran' },
  { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh' },
  { href: '/qibla', label: 'Qibla', section: 'qibla' },
];

const phoneTabItems = [
  { href: '/', label: 'Today', section: 'home' },
  { href: '/salah', label: 'Ṣalāh', section: 'salah' },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar' },
  { href: '/quran', label: 'Qur’an', section: 'quran' },
];

export interface HubCategory {
  title: string;
  items: {
    href: string;
    label: string;
    desc: string;
    section: string;
  }[];
}

const HUB_CATEGORIES: HubCategory[] = [
  {
    title: 'Daily worship & tadabbur',
    items: [
      {
        href: '/adhkar',
        label: 'Daily Adhkār',
        desc: 'Checklist, remembrances, and quiet rhythm',
        section: 'adhkar',
      },
      {
        href: '/names',
        label: '99 Names of Allāh',
        desc: 'Asmāʾ al-Ḥusnā, audio, and study',
        section: 'names',
      },
      {
        href: '/tadabbur',
        label: 'Situational Duʿāʾ',
        desc: 'Supplications for relief, gratitude, and travel',
        section: 'tadabbur',
      },
      {
        href: '/sunnah',
        label: 'Daily Sunnah',
        desc: 'Prophetic daily habits and fasts',
        section: 'sunnah',
      },
      {
        href: '/adhkar/library',
        label: 'Ḥiṣn al-Muslim Library',
        desc: 'Categorized adhkār collection',
        section: 'adhkar-library',
      },
      {
        href: '/books',
        label: 'Sunni Fiqh Books',
        desc: 'Classical manuals across four madhhabs',
        section: 'books',
      },
    ],
  },
  {
    title: 'Tools & seasons',
    items: [
      {
        href: '/masjids',
        label: 'Masjids',
        desc: 'Nearby mosques and jamāʿah schedules',
        section: 'masjids',
      },
      {
        href: '/qada',
        label: 'Qaḍāʾ Tracker',
        desc: 'Keep count of missed prayers and repay them',
        section: 'qada',
      },
      {
        href: '/ramadan',
        label: 'Ramaḍān Hub',
        desc: 'Suḥūr and Ifṭār times with khatmah plan',
        section: 'ramadan',
      },
      {
        href: '/zakat',
        label: 'Zakāt Calculator',
        desc: 'Estimates from gold, silver, and savings',
        section: 'zakat',
      },
      {
        href: '/umrah',
        label: 'Ḥajj & ʿUmrah',
        desc: 'Ṭawāf circuits, Saʿī, and Talbiyah',
        section: 'umrah',
      },
      {
        href: '/halal',
        label: 'Halal Scanner',
        desc: 'Barcode lookup and E-number additives',
        section: 'halal',
      },
    ],
  },
  {
    title: 'Presence & preferences',
    items: [
      {
        href: '/ambient',
        label: 'Ambient Focus',
        desc: 'Quiet rain and remembrance breathing',
        section: 'ambient',
      },
      {
        href: '/insights',
        label: 'Insights',
        desc: 'Calm consistency and weekly records',
        section: 'insights',
      },
      {
        href: '/download',
        label: 'Apps & Offline PWA',
        desc: 'iOS, Android, macOS, and offline access',
        section: 'download',
      },
      {
        href: '/settings',
        label: 'Settings & Sync',
        desc: 'Calculation methods, theme, and backup',
        section: 'settings',
      },
    ],
  },
];

// Secondary links rendered inside the sidebar accordion (excludes items already in primaryNavItems or docked Settings footer)
const secondaryGroups = HUB_CATEGORIES.map((cat) => ({
  title: cat.title,
  items: cat.items.filter(
    (item) => item.section !== 'adhkar' && item.section !== 'settings',
  ),
})).filter((g) => g.items.length > 0);

const desktopPrimarySections = new Set(primaryNavItems.map((i) => i.section));
const phonePrimarySections = new Set(phoneTabItems.map((i) => i.section));

function isSectionMatch(active: AppSection, section: string): boolean {
  if (section === 'home') return active === 'home' || active === 'today';
  if (section === 'adhkar') return active === 'adhkar' || active === 'adhkaar';
  if (section === 'ramadan') return active === 'ramadan' || active === 'ramadhan';
  return active === section;
}

export default function AppShell({
  active,
  dark,
  onToggleDark,
  children,
}: AppShellProps) {
  useServiceWorker();
  const { user, loading: authLoading } = useAuth();
  const userInitial = (user?.user_metadata?.full_name?.[0] || user?.email?.[0] || 'U').toUpperCase();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showMoreDrawer, setShowMoreDrawer] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const normalizedActive =
    active === 'today'
      ? 'home'
      : active === 'adhkaar'
        ? 'adhkar'
        : active === 'ramadhan'
          ? 'ramadan'
          : active;

  const isSecondaryRoute =
    !desktopPrimarySections.has(normalizedActive) && normalizedActive !== 'settings';
  const [toolsExpanded, setToolsExpanded] = useState<boolean>(isSecondaryRoute);

  useEffect(() => {
    scheduleNotifications();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        scheduleNotifications();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Load persisted sidebar collapse preference safely after mount to avoid hydration mismatch
  useEffect(() => {
    queueMicrotask(() => {
      try {
        if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1') {
          setCollapsed(true);
        }
      } catch {
        // ignore storage errors
      }
    });
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Global Cmd+K / Ctrl+K shortcut & Escape close
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowMoreDrawer(false);
        setShowQuickAdd(false);
        setShowCommandPalette(false);
        setShowAuthModal(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const isDesktopMoreActive = isSecondaryRoute;
  const isPhoneMoreActive = !phonePrimarySections.has(normalizedActive);

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-ink">
      <UpdateBanner dark={dark} />

      {showCommandPalette && (
        <CommandPaletteModal
          dark={dark}
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      )}

      {showQuickAdd && (
        <QuickAddDialog
          isOpen={showQuickAdd}
          onClose={() => setShowQuickAdd(false)}
        />
      )}

      {showAuthModal && (
        <AuthModal dark={dark} onClose={() => setShowAuthModal(false)} />
      )}

      <div className="flex flex-1 min-w-0">
        {/* ── Desktop Zellige Sidebar (Expandable 252px ↔ Compact 92px Rail) ── */}
        <aside
          aria-label="Primary sidebar navigation"
          className={`hidden md:flex flex-col shrink-0 h-dvh sticky top-0 z-40 bg-cobalt-deep text-white border-r border-white/10 transition-[width] duration-200 [.desktop-app_&]:pt-8 ${
            collapsed ? 'w-[var(--rail-width)]' : 'w-[252px]'
          }`}
        >
          {/* Sidebar Brand Header with subtle Zellige deep pattern crest */}
          <div
            className={`z-pattern-deep border-b border-white/10 px-3.5 py-3.5 ${
              collapsed ? 'flex flex-col items-center gap-2.5' : 'flex items-center justify-between gap-2'
            }`}
          >
            <Link
              href="/"
              aria-label="Dhikrly home"
              className={`flex items-center gap-2.5 text-white no-underline min-w-0 ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <KhatamStar state="brand" size={collapsed ? 34 : 30} className="shrink-0" />
              {!collapsed && (
                <div className="min-w-0">
                  <span className="block font-display text-[19px] font-bold leading-none tracking-tight text-white">
                    Dhikrly
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-white/65 truncate">
                    Prayer &amp; remembrance
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="grid h-8 w-8 place-items-center rounded-[10px] border border-white/15 bg-white/8 text-white/80 hover:bg-white/16 hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Quick Search & Quick Add Strip (Expanded) */}
          {!collapsed && (
            <div className="px-3 pt-3 pb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                aria-label="Search Dhikrly"
                className="flex-1 min-w-0 h-9 flex items-center justify-between gap-2 rounded-[12px] border border-white/15 bg-white/8 px-3 text-[13px] text-white/80 hover:bg-white/14 hover:text-white cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="h-3.5 w-3.5 shrink-0 text-white/70" strokeWidth={2} aria-hidden="true" />
                  <span className="truncate">Search</span>
                </span>
                <kbd className="rounded-[5px] bg-white/12 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white/80 shrink-0">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setShowQuickAdd(true)}
                aria-label="Quick add reminder"
                title="Quick add reminder"
                className="h-9 px-3 inline-flex items-center justify-center gap-1 rounded-[12px] bg-saffron text-on-saffron text-[12px] font-bold hover:brightness-105 cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          )}

          {/* Scrollable Navigation Sections */}
          <nav
            aria-label="Main navigation"
            className={`flex-1 overflow-y-auto px-2.5 py-3 ${
              collapsed ? 'flex flex-col items-center gap-2' : 'space-y-4'
            }`}
          >
            {/* Primary Worship Section */}
            <div className={collapsed ? 'flex flex-col items-center gap-1.5 w-full' : 'space-y-1'}>
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white/50">
                  Daily worship
                </div>
              )}

              {primaryNavItems.map((item) => {
                const isCurrent = isSectionMatch(active, item.section);
                if (collapsed) {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isCurrent ? 'page' : undefined}
                      title={item.label}
                      className={`w-[74px] py-2 rounded-[14px] flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium no-underline transition-colors ${
                        isCurrent
                          ? 'bg-cobalt text-on-cobalt font-semibold'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <KhatamStar state={isCurrent ? 'qibla' : 'nav-outlined'} size={22} />
                      <span>{item.label}</span>
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`flex items-center justify-between gap-2.5 rounded-[12px] px-3 py-2 text-[14px] no-underline transition-colors ${
                      isCurrent
                        ? 'bg-cobalt text-on-cobalt font-semibold'
                        : 'text-white/80 font-medium hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <KhatamStar
                        state={isCurrent ? 'qibla' : 'nav-outlined'}
                        size={18}
                        className="shrink-0"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {isCurrent && (
                      <span className="h-1.5 w-1.5 rounded-full bg-saffron shrink-0" aria-hidden="true" />
                    )}
                  </Link>
                );
              })}

              {/* Compact Rail "More" button opening Left Slide-Over Drawer */}
              {collapsed && (
                <button
                  type="button"
                  onClick={() => setShowMoreDrawer(true)}
                  aria-expanded={showMoreDrawer}
                  aria-current={isDesktopMoreActive ? 'page' : undefined}
                  aria-label="More Dhikrly tools"
                  title="More tools"
                  className={`w-[74px] py-2 rounded-[14px] flex flex-col items-center justify-center gap-1.5 border-0 text-[11px] font-medium cursor-pointer transition-colors ${
                    isDesktopMoreActive
                      ? 'bg-cobalt text-on-cobalt font-semibold'
                      : 'bg-transparent text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <KhatamStar state={isDesktopMoreActive ? 'qibla' : 'nav-outlined'} size={22} />
                  <span>More</span>
                </button>
              )}
            </div>

            {/* Expanded Inline Secondary Tools Groups */}
            {!collapsed && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <button
                  type="button"
                  onClick={() => setToolsExpanded((v) => !v)}
                  aria-expanded={toolsExpanded}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[10px] text-[10px] font-bold uppercase tracking-[0.08em] text-white/60 hover:text-white hover:bg-white/8 border-0 bg-transparent cursor-pointer"
                >
                  <span>All tools &amp; seasons</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      toolsExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {toolsExpanded ? (
                  <div className="space-y-3">
                    {secondaryGroups.map((group) => (
                      <div key={group.title} className="space-y-0.5">
                        <div className="px-3 pt-1 pb-0.5 text-[10px] font-medium text-white/40">
                          {group.title}
                        </div>
                        {group.items.map((item) => {
                          const isCurrent = isSectionMatch(active, item.section);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              aria-current={isCurrent ? 'page' : undefined}
                              className={`flex items-center gap-2.5 rounded-[11px] px-3 py-1.5 text-[13px] no-underline transition-colors ${
                                isCurrent
                                  ? 'bg-cobalt text-on-cobalt font-semibold'
                                  : 'text-white/75 font-medium hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <KhatamStar
                                state={isCurrent ? 'qibla' : 'nav-outlined'}
                                size={14}
                                className="shrink-0"
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-1">
                    <button
                      type="button"
                      onClick={() => setShowMoreDrawer(true)}
                      className="w-full flex items-center justify-between gap-2 rounded-[12px] border border-white/12 bg-white/6 px-3 py-2 text-[12px] font-medium text-white/80 hover:bg-white/12 hover:text-white cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <KhatamStar state="later" size={14} className="shrink-0" />
                        <span>Browse all 16 tools</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Docked Sidebar Footer: Theme + Settings + Pro */}
          <div className="border-t border-white/10 p-2.5 space-y-1.5 bg-cobalt-deep">
            {collapsed ? (
              <>
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                  title={dark ? 'Glaze theme' : 'Night theme'}
                  className="mx-auto grid h-10 w-[74px] place-items-center rounded-[12px] border border-white/12 bg-white/6 text-white/80 hover:bg-white/14 hover:text-white cursor-pointer"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <Link
                  href="/settings"
                  aria-label="Settings & Sync"
                  title="Settings & Sync"
                  aria-current={active === 'settings' ? 'page' : undefined}
                  className={`mx-auto grid h-10 w-[74px] place-items-center rounded-[12px] no-underline transition-colors ${
                    active === 'settings'
                      ? 'bg-cobalt text-on-cobalt'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                  className="w-full flex items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-[13px] font-medium text-white/80 hover:bg-white/10 hover:text-white border-0 bg-transparent cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    {dark ? (
                      <Sun className="h-4 w-4 text-saffron shrink-0" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4 text-saffron shrink-0" aria-hidden="true" />
                    )}
                    <span>{dark ? 'Glaze theme' : 'Night theme'}</span>
                  </span>
                  <span className="rounded-pill bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-white/85">
                    {dark ? 'Dark' : 'Light'}
                  </span>
                </button>

                {!authLoading && !user && (
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(true)}
                    className="w-full rounded-[12px] border border-white/15 bg-white/8 px-3 py-2.5 text-left hover:bg-white/14 transition-colors cursor-pointer"
                  >
                    <span className="block text-[12px] font-bold text-saffron leading-snug">
                      Save your progress
                    </span>
                    <span className="mt-0.5 block text-[11px] text-white/75 leading-snug">
                      Sign in to sync across devices
                    </span>
                  </button>
                )}

                <Link
                  href="/settings"
                  aria-current={active === 'settings' ? 'page' : undefined}
                  className={`flex items-center justify-between gap-2.5 rounded-[12px] px-3 py-2 text-[13px] no-underline transition-colors ${
                    active === 'settings'
                      ? 'bg-cobalt text-on-cobalt font-semibold'
                      : 'text-white/85 font-medium hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {user ? (
                      <span className="grid h-6 w-6 place-items-center rounded-pill bg-saffron font-display text-[12px] font-bold text-on-saffron shrink-0">
                        {userInitial}
                      </span>
                    ) : (
                      <span className="grid h-6 w-6 place-items-center rounded-pill bg-white/12 text-white shrink-0">
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="truncate">{user ? 'Account & Settings' : 'Settings & Sync'}</span>
                  </span>
                  <Settings className="h-3.5 w-3.5 text-white/60 shrink-0" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </aside>

        {/* ── Main Content Column ── */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Desktop Top Utility Bar */}
          <header className="desktop-drag-header hidden md:block w-full">
            <div className="z-content-wrap flex items-center justify-end gap-2.5 pt-[var(--space-4)] pb-1">
              {collapsed && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowCommandPalette(true)}
                    className="flex h-10 min-w-[200px] items-center justify-between gap-3 rounded-[12px] border border-line bg-bg-tile px-3.5 text-[13px] text-ink-subtle hover:border-line-strong cursor-pointer"
                    aria-label="Search Dhikrly"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Search className="h-4 w-4 text-ink-subtle shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Search Dhikrly</span>
                    </span>
                    <kbd className="rounded-[6px] border border-line bg-bg-sunken px-1.5 py-0.5 font-sans text-[11px] text-ink-subtle">
                      ⌘K
                    </kbd>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(true)}
                    aria-label="Quick add reminder"
                    title="Quick add"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-line bg-bg-tile px-3.5 text-[13px] font-medium text-ink hover:border-cobalt cursor-pointer"
                  >
                    <Plus className="h-4 w-4 text-cobalt shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </>
              )}

              <Link
                href="/download"
                aria-label="Download Apps & PWA"
                title="Install Dhikrly PWA & Apps"
                className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line bg-bg-tile px-3 text-[12px] font-medium text-ink-muted hover:text-cobalt hover:border-cobalt no-underline"
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Apps</span>
              </Link>

              <Link
                href="/pro"
                className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line bg-bg-tile px-3 text-[12px] font-medium text-ink-muted hover:text-cobalt hover:border-cobalt no-underline"
              >
                <Coffee className="h-3.5 w-3.5 shrink-0 text-saffron" strokeWidth={2} aria-hidden="true" />
                <span>Support</span>
              </Link>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                title={dark ? 'Glaze theme' : 'Night theme'}
                className="grid h-9 w-9 place-items-center rounded-pill border border-line bg-bg-tile text-ink-muted hover:text-cobalt hover:border-cobalt cursor-pointer"
              >
                {dark ? (
                  <Sun className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                )}
              </button>

              {user ? (
                <Link
                  href="/settings"
                  aria-label="Account and Settings"
                  title={user.email ? `Synced as ${user.email}` : 'Account & Settings'}
                  className="grid h-9 w-9 place-items-center rounded-pill bg-saffron font-display text-[15px] font-bold text-on-saffron no-underline"
                >
                  {userInitial}
                </Link>
              ) : !authLoading ? (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-cobalt/35 bg-cobalt-soft px-3.5 text-[12px] font-semibold text-cobalt hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer"
                >
                  <span>Sign in to sync</span>
                </button>
              ) : null}
            </div>
          </header>

          {/* Phone Top Header (< 768px) */}
          <div className="sticky top-0 z-30 border-b border-line bg-bg-page pt-[env(safe-area-inset-top)] md:hidden">
            <div className="z-content-wrap flex min-h-[60px] items-center justify-between">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-display text-[22px] font-semibold text-ink no-underline"
                aria-label="Dhikrly home"
              >
                <KhatamStar state="brand" size={24} />
                <span>Dhikrly</span>
              </Link>

              <div className="flex items-center gap-1">
                {!authLoading && !user && (
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(true)}
                    className="inline-flex h-8 items-center rounded-pill border border-cobalt/35 bg-cobalt-soft px-2.5 text-[11px] font-semibold text-cobalt hover:bg-cobalt hover:text-on-cobalt cursor-pointer mr-0.5"
                  >
                    Sign in
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowQuickAdd(true)}
                  aria-label="Quick add reminder"
                  title="Quick add"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] text-ink-muted hover:text-ink border-0 bg-transparent cursor-pointer"
                >
                  <Plus className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  aria-label="Open search command palette"
                  title="Search"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] text-ink-muted hover:text-ink border-0 bg-transparent cursor-pointer"
                >
                  <Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                  title={dark ? 'Glaze theme' : 'Night theme'}
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] text-ink-muted hover:text-ink border-0 bg-transparent cursor-pointer"
                >
                  {dark ? (
                    <Sun className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Moon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>

                <Link
                  href="/settings"
                  aria-label="Settings and Profile"
                  title="Settings"
                  className={`grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] no-underline ${
                    active === 'settings' ? 'text-cobalt' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Settings className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <main className="flex-1 min-w-0 max-w-full overflow-x-clip pb-[calc(var(--tabbar-height)+var(--space-4)+env(safe-area-inset-bottom))] md:pb-12">
            {children}
          </main>
        </div>
      </div>

      {/* ── Phone Bottom TabBar (Zellige cobalt-deep) ── */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden">
        <nav
          className="z-tabbar pb-[env(safe-area-inset-bottom)] h-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))]"
          aria-label="Main mobile navigation"
        >
          {phoneTabItems.map((item) => {
            const isCurrent = isSectionMatch(active, item.section);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
              >
                <KhatamStar state={isCurrent ? 'next' : 'nav-outlined'} size={22} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setShowMoreDrawer(true)}
            aria-expanded={showMoreDrawer}
            aria-current={isPhoneMoreActive ? 'page' : undefined}
            aria-label="More Dhikrly pages"
            className={`flex flex-col items-center justify-center gap-[5px] min-w-[var(--tap-min)] min-h-[var(--tap-min)] border-0 bg-transparent text-[11px] font-medium cursor-pointer ${
              isPhoneMoreActive ? 'text-white' : 'text-white/65'
            }`}
          >
            <KhatamStar state={isPhoneMoreActive ? 'next' : 'nav-outlined'} size={22} />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* ── Tool Drawer (Desktop Left Slide-Out anchored beside rail / Phone Bottom Sheet) ── */}
      {showMoreDrawer && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end md:flex-row md:justify-start bg-[var(--cobalt-deep)]/45"
          onClick={() => setShowMoreDrawer(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="launcher-heading"
        >
          <div
            className={`relative z-10 w-full max-h-[85dvh] md:max-h-dvh md:h-dvh md:w-[440px] overflow-y-auto rounded-t-[28px] md:rounded-none md:rounded-r-[22px] border-t md:border-t-0 md:border-r border-line bg-bg-page p-5 sm:p-6 text-ink ${
              collapsed ? 'md:ml-[var(--rail-width)]' : 'md:ml-[252px]'
            }`}
            style={{ boxShadow: 'var(--shadow-dialog)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mb-4 h-1 w-10 rounded-pill bg-line-strong md:hidden"
              aria-hidden="true"
            />

            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <KhatamStar state="brand" size={26} className="shrink-0" />
                <div className="min-w-0">
                  <h2
                    id="launcher-heading"
                    className="font-display text-[20px] leading-[1.2] font-bold text-ink m-0 truncate"
                  >
                    All Dhikrly tools
                  </h2>
                  <p className="text-[12px] text-ink-subtle m-0">
                    Open any companion or add a reminder
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMoreDrawer(false)}
                aria-label="Close launcher"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-bg-tile text-ink-2 hover:text-ink cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMoreDrawer(false);
                  setShowQuickAdd(true);
                }}
                className="z-pill z-pill-outline flex-1 h-9 text-[12px] justify-center"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Quick add</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMoreDrawer(false);
                  setShowCommandPalette(true);
                }}
                className="z-pill z-pill-ghost flex-1 h-9 text-[12px] justify-center"
              >
                <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Search ⌘K</span>
              </button>
            </div>

            <div className="space-y-4">
              {HUB_CATEGORIES.map((cat) => (
                <section
                  key={cat.title}
                  className="z-tile !p-4"
                  aria-label={cat.title}
                >
                  <h3 className="z-label uppercase tracking-wider text-ink-subtle pb-2 mb-1 border-b border-line">
                    {cat.title}
                  </h3>
                  <div>
                    {cat.items.map((item) => {
                      const isCurrent = isSectionMatch(active, item.section);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setShowMoreDrawer(false)}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`z-row !px-2.5 no-underline rounded-[12px] transition-colors ${
                            isCurrent
                              ? 'bg-cobalt-soft text-cobalt'
                              : 'text-ink hover:bg-bg-sunken/70'
                          }`}
                        >
                          <KhatamStar
                            state={isCurrent ? 'prayed' : 'later'}
                            size={18}
                            className="shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block text-[14px] font-semibold text-ink truncate">
                              {item.label}
                            </span>
                            <span className="block text-[12px] text-ink-subtle truncate">
                              {item.desc}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2.5">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="z-pill z-pill-outline h-9 px-3.5 text-[12px]"
              >
                <Coffee className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Support Dhikrly</span>
              </a>

              <Link
                href="/settings"
                onClick={() => setShowMoreDrawer(false)}
                className="z-pill z-pill-primary h-9 px-4 text-[12px]"
              >
                Settings &amp; Profile
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
