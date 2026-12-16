'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CalendarCheck2,
  Clock,
  Coffee,
  Compass,
  Layers,
  LayoutGrid,
  Library,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Search,
  Settings,
  Smartphone,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { useAuth } from '@/hooks/useAuth';
import { useDayPeriod } from '@/hooks/useDayPeriod';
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
  | (string & {});

interface AppShellProps {
  active: AppSection;
  dark: boolean;
  onToggleDark: () => void;
  children: React.ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = 'dhikrly_sidebar_collapsed_v1';

interface SidebarToolItem {
  href: string;
  label: string;
  desc: string;
  section: string;
  iconName:
    | 'today'
    | 'salah'
    | 'adhkar'
    | 'quran'
    | 'tasbeeh'
    | 'qibla'
    | 'qada'
    | 'library';
}

const PINNED_TOOLS: SidebarToolItem[] = [
  {
    href: '/today',
    label: 'Today',
    desc: 'Daily schedule and prayer overview',
    section: 'today',
    iconName: 'today',
  },
  {
    href: '/salah',
    label: 'Ṣalāh times',
    desc: 'Daily prayer times and masjid schedule',
    section: 'salah',
    iconName: 'salah',
  },
  {
    href: '/adhkar',
    label: 'Adhkār',
    desc: 'Morning, evening, and daily remembrances',
    section: 'adhkar',
    iconName: 'adhkar',
  },
  {
    href: '/quran',
    label: 'Qur’an',
    desc: 'Read, listen, and download offline sūrahs',
    section: 'quran',
    iconName: 'quran',
  },
  {
    href: '/tasbeeh',
    label: 'Tasbīḥ',
    desc: 'Interactive counter and after-prayer sets',
    section: 'tasbeeh',
    iconName: 'tasbeeh',
  },
  {
    href: '/qibla',
    label: 'Qibla',
    desc: 'Compass bearing toward the Kaʿbah',
    section: 'qibla',
    iconName: 'qibla',
  },
  {
    href: '/qada',
    label: 'Qaḍāʾ',
    desc: 'Keep count of missed prayers and make them up',
    section: 'qada',
    iconName: 'qada',
  },
  {
    href: '/adhkar/library',
    label: 'Duʿāʾ library',
    desc: 'Categorized Ḥiṣn al-Muslim supplications',
    section: 'adhkar-library',
    iconName: 'library',
  },
];

const ALL_19_TOOL_GROUPS: {
  title: string;
  items: { href: string; label: string; desc: string; section: string }[];
}[] = [
  {
    title: 'Pray',
    items: [
      { href: '/today', label: 'Today', desc: 'Daily schedule and prayer overview', section: 'today' },
      { href: '/salah', label: 'Ṣalāh times', desc: 'Prayer schedule and jamāʿah', section: 'salah' },
      { href: '/qada', label: 'Qaḍāʾ', desc: 'Make-up prayer counter', section: 'qada' },
      { href: '/qibla', label: 'Qibla', desc: 'Compass bearing toward Makkah', section: 'qibla' },
      { href: '/masjids', label: 'Masjids', desc: 'Nearby mosques and timings', section: 'masjids' },
      { href: '/sunnah', label: 'Sunnah fasts', desc: 'Prophetic habits and fasts', section: 'sunnah' },
    ],
  },
  {
    title: 'Remember',
    items: [
      { href: '/adhkar', label: 'Adhkār', desc: 'Morning and evening checklist', section: 'adhkar' },
      { href: '/adhkar/library', label: 'Duʿāʾ library', desc: 'Categorized Ḥiṣn al-Muslim', section: 'adhkar-library' },
      { href: '/tasbeeh', label: 'Tasbīḥ', desc: 'Beads and sequence counter', section: 'tasbeeh' },
      { href: '/names', label: '99 Names', desc: 'Asmāʾ al-Ḥusnā study and audio', section: 'names' },
    ],
  },
  {
    title: 'Read',
    items: [
      { href: '/quran', label: 'Qur’an', desc: 'Uthmani reader and offline audio', section: 'quran' },
      { href: '/tadabbur', label: 'Tadabbur', desc: 'Situational duʿāʾ and reflections', section: 'tadabbur' },
      { href: '/books', label: 'Books', desc: 'Classical manuals across madhhabs', section: 'books' },
    ],
  },
  {
    title: 'Seasons',
    items: [
      { href: '/ramadan', label: 'Ramaḍān', desc: 'Suḥūr, Ifṭār, and khatmah plan', section: 'ramadan' },
      { href: '/umrah', label: 'Ḥajj and ʿUmrah', desc: 'Ṭawāf, Saʿī, and Talbiyah', section: 'umrah' },
      { href: '/zakat', label: 'Zakāt', desc: 'Gold, silver, and savings estimates', section: 'zakat' },
    ],
  },
  {
    title: 'Everyday',
    items: [
      { href: '/halal', label: 'Halal scanner', desc: 'Barcode lookup and E-numbers', section: 'halal' },
      { href: '/insights', label: 'Insights', desc: 'Monthly consistency records', section: 'insights' },
      { href: '/ambient', label: 'Ambient', desc: 'Soundscapes and focus breathing', section: 'ambient' },
    ],
  },
];

const PINNED_SECTION_SET = new Set(PINNED_TOOLS.map((i) => i.section));

const phoneTabItems = [
  { href: '/today', label: 'Today', section: 'today' },
  { href: '/salah', label: 'Ṣalāh', section: 'salah' },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar' },
  { href: '/quran', label: 'Qur’an', section: 'quran' },
];
const phonePrimarySections = new Set(phoneTabItems.map((i) => i.section));

function isSectionMatch(active: AppSection, section: string): boolean {
  if (section === 'today' || section === 'home') {
    return active === 'home' || active === 'today';
  }
  if (section === 'adhkar') return active === 'adhkar' || active === 'adhkaar';
  if (section === 'ramadan') return active === 'ramadan' || active === 'ramadhan';
  return active === section;
}

function renderPinnedIcon(iconName: SidebarToolItem['iconName']) {
  const cls = 'h-[18px] w-[18px] shrink-0';
  switch (iconName) {
    case 'today':
      return <Sunrise className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'salah':
      return <Clock className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'adhkar':
      return <ScrollText className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'quran':
      return <BookOpen className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'tasbeeh':
      return <Layers className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'qibla':
      return <Compass className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'qada':
      return <CalendarCheck2 className={cls} strokeWidth={1.8} aria-hidden="true" />;
    case 'library':
      return <Library className={cls} strokeWidth={1.8} aria-hidden="true" />;
    default:
      return <BookMarked className={cls} strokeWidth={1.8} aria-hidden="true" />;
  }
}

export default function AppShell({
  active,
  dark,
  onToggleDark,
  children,
}: AppShellProps) {
  useServiceWorker();
  const { user } = useAuth();
  const dayPeriod = useDayPeriod();
  const userInitial = (
    user?.user_metadata?.full_name?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showMoreDrawer, setShowMoreDrawer] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const normalizedActive =
    active === 'today' || active === 'home'
      ? 'today'
      : active === 'adhkaar'
        ? 'adhkar'
        : active === 'ramadhan'
          ? 'ramadan'
          : active;

  const isInAllOnlyTool =
    !PINNED_SECTION_SET.has(normalizedActive) &&
    normalizedActive !== 'settings' &&
    normalizedActive !== 'download';

  const [toolsView, setToolsView] = useState<'pinned' | 'all'>(() =>
    isInAllOnlyTool ? 'all' : 'pinned',
  );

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

  const isPhoneMoreActive = !phonePrimarySections.has(normalizedActive);
  const periodDataAttr = dayPeriod.period;
  const periodOffAttr = dayPeriod.sidebarFollowsTime ? undefined : 'off';
  const isTodayScreen = normalizedActive === 'today';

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
        {/* ── Desktop Period Sidebar (240px expanded / 76px collapsed) ── */}
        <aside
          aria-label="Primary sidebar navigation"
          data-period={periodDataAttr}
          data-period-sidebar={periodOffAttr}
          className={`period-sidebar hidden md:flex flex-col shrink-0 h-dvh sticky top-0 z-40 border-r border-black/10 dark:border-white/10 transition-[width,background-color,color] duration-[600ms] ease-out motion-reduce:transition-none [.desktop-app_&]:pt-8 ${
            collapsed ? 'w-[76px]' : 'w-[240px]'
          }`}
        >
          {collapsed ? (
            /* ── Collapsed 76px Period Rail (Picture 04) ── */
            <>
              <div className="pt-4 pb-3 px-2 flex flex-col items-center gap-1.5">
                <Link
                  href="/today"
                  aria-label="Dhikrly Today"
                  className="flex flex-col items-center gap-1.5 no-underline"
                >
                  <KhatamStar size={32} fill="var(--period-star)" />
                  <span
                    className="font-display text-[13px] font-bold leading-tight text-center"
                    style={{ color: 'var(--period-text)' }}
                  >
                    {dayPeriod.heading}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label="Expand sidebar"
                  title="Expand sidebar"
                  className="mt-0.5 grid h-7 w-7 place-items-center rounded-[8px] border-0 bg-transparent cursor-pointer opacity-80 hover:opacity-100"
                  style={{ color: 'var(--period-muted)' }}
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="Pinned tools"
                className="flex-1 overflow-y-auto px-2 py-2 flex flex-col items-center gap-1"
              >
                {PINNED_TOOLS.map((item) => {
                  const isCurrent = isSectionMatch(active, item.section);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-label={item.label}
                      aria-current={isCurrent ? 'page' : undefined}
                      title={item.label}
                      className={`grid h-10 w-10 place-items-center rounded-[12px] no-underline transition-opacity ${
                        isCurrent ? 'font-semibold opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        color: isCurrent ? 'var(--period-text)' : 'var(--period-muted)',
                        boxShadow: isCurrent ? 'inset 0 0 0 1.5px var(--period-star)' : undefined,
                      }}
                    >
                      {renderPinnedIcon(item.iconName)}
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setCollapsed(false);
                    try {
                      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, '0');
                    } catch {
                      // ignore
                    }
                    setToolsView('all');
                  }}
                  aria-label="All 19 tools"
                  title="All 19 tools"
                  className="mt-1 grid h-10 w-10 place-items-center rounded-[12px] border-0 bg-transparent cursor-pointer opacity-85 hover:opacity-100"
                  style={{ color: 'var(--period-text)' }}
                >
                  <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                </button>
              </nav>

              <div className="pt-2 flex flex-col items-center gap-2">
                <Link
                  href="/settings"
                  aria-label="Settings"
                  aria-current={active === 'settings' ? 'page' : undefined}
                  title="Settings"
                  className="grid h-10 w-10 place-items-center rounded-[12px] no-underline opacity-85 hover:opacity-100"
                  style={{
                    color: active === 'settings' ? 'var(--period-text)' : 'var(--period-muted)',
                    boxShadow: active === 'settings' ? 'inset 0 0 0 1.5px var(--period-star)' : undefined,
                  }}
                >
                  <Settings className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                </Link>

                <Link
                  href="/salah"
                  data-next-period={dayPeriod.nextPeriod}
                  aria-label={`${dayPeriod.bandText}, opens Ṣalāh times`}
                  className="period-band w-full py-2.5 px-1 flex flex-col items-center justify-center text-center leading-tight no-underline hover:brightness-95"
                >
                  <span className="text-[11px] font-bold truncate max-w-full">
                    {dayPeriod.nextLabel}
                  </span>
                  <span suppressHydrationWarning className="mt-0.5 text-[11px] font-semibold tabular-nums">
                    {dayPeriod.nextTimeFormatted}
                  </span>
                </Link>
              </div>
            </>
          ) : (
            /* ── Expanded 240px Period Sidebar (Pictures 01, 02, 03) ── */
            <>
              <div className="px-6 pt-6 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/today"
                    className="font-display text-[20px] font-bold leading-none no-underline"
                    style={{ color: 'var(--period-text)' }}
                  >
                    Dhikrly
                  </Link>
                  <button
                    type="button"
                    onClick={toggleCollapsed}
                    aria-label="Collapse sidebar"
                    title="Collapse sidebar"
                    className="grid h-7 w-7 place-items-center rounded-[8px] border-0 bg-transparent cursor-pointer opacity-75 hover:opacity-100"
                    style={{ color: 'var(--period-muted)' }}
                  >
                    <PanelLeftClose className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>

                <div
                  className={`mt-5 font-display font-bold leading-none tracking-tight ${
                    toolsView === 'all' ? 'text-[30px]' : 'text-[44px]'
                  }`}
                  style={{ color: 'var(--period-text)' }}
                >
                  {dayPeriod.heading}
                </div>

                <p
                  suppressHydrationWarning
                  className="mt-2 text-[14px] leading-snug m-0"
                  style={{ color: 'var(--period-muted)' }}
                >
                  {dayPeriod.untilText}
                </p>
              </div>

              <nav
                aria-label="Main navigation"
                className="flex-1 overflow-y-auto px-6 py-2"
              >
                {toolsView === 'pinned' ? (
                  <div className="space-y-1.5">
                    {PINNED_TOOLS.map((item) => {
                      const isCurrent = isSectionMatch(active, item.section);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`relative flex items-center pl-[18px] py-[5px] text-[15px] leading-snug no-underline transition-opacity ${
                            isCurrent ? 'font-semibold' : 'font-normal hover:opacity-100 opacity-95'
                          }`}
                          style={{
                            color: isCurrent ? 'var(--period-text)' : 'var(--period-muted)',
                          }}
                        >
                          {isCurrent && (
                            <span className="absolute left-0 flex items-center">
                              <KhatamStar size={9} fill="var(--period-star)" />
                            </span>
                          )}
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setToolsView('all')}
                      className="mt-2.5 flex items-center pl-[18px] py-[5px] text-[15px] font-semibold bg-transparent border-0 cursor-pointer text-left hover:opacity-85"
                      style={{ color: 'var(--period-text)' }}
                    >
                      All 19 tools
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pb-3">
                    {ALL_19_TOOL_GROUPS.map((group) => (
                      <div key={group.title} className="space-y-0.5">
                        <div
                          className="pl-[18px] text-[11px] font-medium opacity-80 pb-0.5"
                          style={{ color: 'var(--period-muted)' }}
                        >
                          {group.title}
                        </div>
                        {group.items.map((item) => {
                          const isCurrent = isSectionMatch(active, item.section);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              aria-current={isCurrent ? 'page' : undefined}
                              className={`relative flex items-center pl-[18px] py-[3px] text-[14px] leading-snug no-underline transition-opacity ${
                                isCurrent ? 'font-semibold' : 'font-normal hover:opacity-100 opacity-95'
                              }`}
                              style={{
                                color: isCurrent ? 'var(--period-text)' : 'var(--period-muted)',
                              }}
                            >
                              {isCurrent && (
                                <span className="absolute left-0 flex items-center">
                                  <KhatamStar size={9} fill="var(--period-star)" />
                                </span>
                              )}
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => setToolsView('pinned')}
                      className="pt-1 flex items-center pl-[18px] py-[5px] text-[14px] font-semibold bg-transparent border-0 cursor-pointer text-left hover:opacity-85"
                      style={{ color: 'var(--period-text)' }}
                    >
                      Show my 8 only
                    </button>
                  </div>
                )}
              </nav>

              <div className="pt-2">
                <div className="px-6 pb-3.5">
                  <Link
                    href="/settings"
                    aria-current={active === 'settings' ? 'page' : undefined}
                    className={`relative flex items-center pl-[18px] py-[4px] text-[14px] no-underline transition-opacity ${
                      active === 'settings' ? 'font-semibold' : 'font-normal hover:opacity-100'
                    }`}
                    style={{
                      color: active === 'settings' ? 'var(--period-text)' : 'var(--period-muted)',
                    }}
                  >
                    {active === 'settings' && (
                      <span className="absolute left-0 flex items-center">
                        <KhatamStar size={9} fill="var(--period-star)" />
                      </span>
                    )}
                    <span>Settings</span>
                  </Link>
                </div>

                {/* Full-width Next Period Band (button link to Ṣalāh times) */}
                <Link
                  href="/salah"
                  data-next-period={dayPeriod.nextPeriod}
                  aria-label={`${dayPeriod.bandText}, opens Ṣalāh times`}
                  className="period-band w-full h-[46px] px-6 flex items-center gap-2.5 text-[14px] font-semibold no-underline hover:brightness-95"
                >
                  <KhatamStar size={14} fill="var(--next-star)" />
                  <span suppressHydrationWarning className="truncate">
                    {dayPeriod.bandText}
                  </span>
                </Link>
              </div>
            </>
          )}
        </aside>

        {/* ── Main Content Column ── */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Desktop Top Utility Bar */}
          <header className="desktop-drag-header hidden md:block w-full">
            <div className="z-content-wrap flex items-center justify-end gap-2.5 pt-[var(--space-4)] pb-1">
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                className="flex h-9 min-w-[200px] items-center justify-between gap-3 rounded-[12px] border border-line bg-bg-tile px-3.5 text-[13px] text-ink-subtle hover:border-line-strong cursor-pointer"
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
                className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line bg-bg-tile px-3 text-[12px] font-medium text-ink hover:border-cobalt cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-cobalt shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Add</span>
              </button>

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
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-cobalt/35 bg-cobalt-soft px-3.5 text-[12px] font-semibold text-cobalt hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer"
                >
                  <span>Sign in to sync</span>
                </button>
              )}
            </div>
          </header>

          {/* Phone Period Top Header (< 768px) */}
          <div
            data-period={periodDataAttr}
            data-period-sidebar={periodOffAttr}
            className={`period-sidebar sticky top-0 z-30 pt-[env(safe-area-inset-top)] md:hidden ${
              isTodayScreen ? 'border-b-0' : 'border-b border-black/10 dark:border-white/10'
            }`}
          >
            <div className="z-content-wrap flex min-h-[56px] items-center justify-between">
              <Link
                href="/today"
                className="inline-flex items-center gap-2 font-display text-[20px] font-bold no-underline"
                style={{ color: 'var(--period-text)' }}
                aria-label="Dhikrly Today"
              >
                <KhatamStar size={20} fill="var(--period-star)" />
                <span>Dhikrly</span>
              </Link>

              <div className="flex items-center gap-1">
                {!user && (
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(true)}
                    className="inline-flex h-8 items-center rounded-pill px-2.5 text-[11px] font-semibold cursor-pointer mr-0.5 border border-current/25 bg-transparent"
                    style={{ color: 'var(--period-text)' }}
                  >
                    Sign in
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowQuickAdd(true)}
                  aria-label="Quick add reminder"
                  title="Quick add"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[12px] border-0 bg-transparent cursor-pointer opacity-85 hover:opacity-100"
                  style={{ color: 'var(--period-text)' }}
                >
                  <Plus className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  aria-label="Open search command palette"
                  title="Search"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[12px] border-0 bg-transparent cursor-pointer opacity-85 hover:opacity-100"
                  style={{ color: 'var(--period-text)' }}
                >
                  <Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                  title={dark ? 'Glaze theme' : 'Night theme'}
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[12px] border-0 bg-transparent cursor-pointer opacity-85 hover:opacity-100"
                  style={{ color: 'var(--period-text)' }}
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
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[12px] no-underline opacity-85 hover:opacity-100"
                  style={{
                    color: active === 'settings' ? 'var(--period-star)' : 'var(--period-text)',
                  }}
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

      {/* ── Phone Bottom TabBar (Unchanged Zellige cobalt-deep) ── */}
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

      {/* ── Tool Drawer (Phone More Bottom Sheet / Mobile All 19 Tools) ── */}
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
              collapsed ? 'md:ml-[76px]' : 'md:ml-[240px]'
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
                    All 19 tools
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
              {ALL_19_TOOL_GROUPS.map((cat) => (
                <section
                  key={cat.title}
                  className="z-tile !p-4"
                  aria-label={cat.title}
                >
                  <h3 className="text-[12px] font-semibold text-ink-subtle pb-2 mb-1 border-b border-line">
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
                Settings
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
