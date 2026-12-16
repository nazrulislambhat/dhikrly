'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Coffee,
  Moon,
  Plus,
  Search,
  Settings,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import QuickAddDialog from '@/components/QuickAddDialog';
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

const desktopRailItems = [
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
        label: 'Daily Adhkār & Duʿāʾ',
        desc: 'Daily checklist, remembrances, and quiet rhythm',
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
        desc: 'Prophetic daily habits and reminders',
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
        label: 'Sunni Fiqh Library',
        desc: 'Recommended books across four madhhabs',
        section: 'books',
      },
    ],
  },
  {
    title: 'Worship tools',
    items: [
      {
        href: '/qibla',
        label: 'Qibla Compass',
        desc: 'Accurate Kaʿbah bearing anywhere',
        section: 'qibla',
      },
      {
        href: '/tasbeeh',
        label: 'Tasbīḥ Counter',
        desc: 'Count dhikr on the star with tactile beats',
        section: 'tasbeeh',
      },
      {
        href: '/masjids',
        label: 'Masjids',
        desc: 'Nearby mosques and jamāʿah schedules',
        section: 'masjids',
      },
      {
        href: '/halal',
        label: 'Halal Scanner',
        desc: 'Barcode lookup and E-number additives',
        section: 'halal',
      },
      {
        href: '/qada',
        label: 'Qaḍāʾ Tracker',
        desc: 'Keep count of missed prayers and repay them',
        section: 'qada',
      },
    ],
  },
  {
    title: 'Seasons & pillars',
    items: [
      {
        href: '/ramadan',
        label: 'Ramaḍān Hub',
        desc: 'Suḥūr and Ifṭār times with khatmah plan',
        section: 'ramadan',
      },
      {
        href: '/zakat',
        label: 'Zakāt & Niṣāb',
        desc: 'Estimates from gold, silver, and savings',
        section: 'zakat',
      },
      {
        href: '/umrah',
        label: 'Ḥajj & ʿUmrah',
        desc: 'Ṭawāf circuits, Saʿī, and Talbiyah',
        section: 'umrah',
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
        href: '/settings',
        label: 'Settings & Cloud Sync',
        desc: 'Calculation methods, theme, and backup',
        section: 'settings',
      },
      {
        href: '/download',
        label: 'Download & Apps',
        desc: 'iOS, Android, macOS, and offline PWA',
        section: 'download',
      },
    ],
  },
];

const desktopPrimarySections = new Set(desktopRailItems.map((i) => i.section));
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
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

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

  // Global Cmd+K / Ctrl+K shortcut & Escape close
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setShowQuickAdd(false);
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const normalizedActive =
    active === 'today'
      ? 'home'
      : active === 'adhkaar'
        ? 'adhkar'
        : active === 'ramadhan'
          ? 'ramadan'
          : active;

  const isDesktopMoreActive = !desktopPrimarySections.has(normalizedActive);
  const isPhoneMoreActive = !phonePrimarySections.has(normalizedActive);

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-ink">
      <UpdateBanner dark={dark} />

      {/* Search Command Palette */}
      {showCommandPalette && (
        <CommandPaletteModal
          dark={dark}
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      )}

      {/* Zellige Quick-Add Dialog */}
      {showQuickAdd && (
        <QuickAddDialog
          isOpen={showQuickAdd}
          onClose={() => setShowQuickAdd(false)}
        />
      )}

      <div className="flex flex-1 min-w-0">
        {/* ── Desktop Zellige Left Navigation Rail (92px, cobalt-deep) ── */}
        <aside
          className="hidden md:flex flex-col shrink-0 w-[var(--rail-width)] h-dvh sticky top-0 bg-cobalt-deep z-40 [.desktop-app_&]:pt-10 overflow-y-auto"
          aria-label="Primary sidebar navigation"
        >
          <nav
            className="z-rail w-full flex-1 pb-[var(--space-6)]"
            aria-label="Main navigation"
          >
            <Link
              href="/"
              aria-label="Dhikrly home"
              className="!text-white mb-1 inline-flex items-center justify-center rounded-[14px] p-1"
            >
              <KhatamStar state="brand" size={40} />
            </Link>

            {desktopRailItems.map((item) => {
              const isCurrent = isSectionMatch(active, item.section);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  <KhatamStar
                    state={isCurrent ? 'qibla' : 'nav-outlined'}
                    size={26}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setShowMoreMenu(true)}
              aria-expanded={showMoreMenu}
              aria-current={isDesktopMoreActive ? 'page' : undefined}
              className={`mt-auto flex flex-col items-center gap-[6px] min-h-[var(--tap-min)] min-w-[var(--tap-min)] border-0 bg-transparent text-[11px] font-medium cursor-pointer ${
                isDesktopMoreActive ? 'text-white' : 'text-white/65 hover:text-white'
              }`}
              aria-label="More Dhikrly tools"
            >
              <KhatamStar
                state={isDesktopMoreActive ? 'qibla' : 'nav-outlined'}
                size={26}
              />
              <span>More</span>
            </button>
          </nav>
        </aside>

        {/* ── Main Content Column ── */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Desktop Top Utility Bar */}
          <header className="desktop-drag-header hidden md:block w-full">
            <div className="mx-auto flex w-full max-w-[var(--content-max)] items-center justify-end gap-3 px-[var(--space-10)] pt-[var(--space-5)] pb-1">
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                className="flex h-10 min-w-[220px] items-center justify-between gap-3 rounded-[10px] border border-line bg-bg-tile px-3.5 text-[14px] text-ink-subtle hover:border-line-strong cursor-pointer"
                aria-label="Search Dhikrly"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="h-4 w-4 text-ink-subtle" strokeWidth={2} aria-hidden="true" />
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
                className="inline-flex min-h-[var(--tap-min)] items-center gap-1.5 rounded-[14px] border border-line bg-bg-tile px-3.5 text-[14px] font-medium text-ink hover:border-cobalt cursor-pointer"
              >
                <Plus className="h-4 w-4 text-cobalt" strokeWidth={2} aria-hidden="true" />
                <span>Add</span>
              </button>

              <Link
                href="/download"
                aria-label="Download Apps & PWA"
                title="Install Dhikrly PWA & Apps"
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] border border-line bg-bg-tile text-ink-muted hover:text-cobalt hover:border-cobalt no-underline"
              >
                <Smartphone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={dark ? 'Switch to Glaze theme' : 'Switch to Night theme'}
                title={dark ? 'Glaze theme' : 'Night theme'}
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] border border-line bg-bg-tile text-ink-muted hover:text-cobalt hover:border-cobalt cursor-pointer"
              >
                {dark ? (
                  <Sun className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                )}
              </button>

              <Link
                href="/settings"
                aria-label="Settings and Profile"
                title="Settings & Sync"
                className="grid h-10 w-10 place-items-center rounded-pill bg-saffron font-display text-[17px] font-semibold text-on-saffron no-underline"
              >
                N
              </Link>
            </div>
          </header>

          {/* Phone Top Header (< 768px) */}
          <div className="sticky top-0 z-30 border-b border-line bg-bg-page pt-[env(safe-area-inset-top)] md:hidden">
            <div className="flex min-h-[60px] items-center justify-between px-[var(--space-5)]">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-display text-[22px] font-semibold text-ink no-underline"
                aria-label="Dhikrly home"
              >
                <KhatamStar state="brand" size={24} />
                <span>Dhikrly</span>
              </Link>

              <div className="flex items-center gap-1">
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

      {/* ── Phone Bottom TabBar (Zellige cobalt-deep, replaces floating capsule dock) ── */}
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
                <KhatamStar
                  state={isCurrent ? 'next' : 'nav-outlined'}
                  size={22}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setShowMoreMenu(true)}
            aria-expanded={showMoreMenu}
            aria-current={isPhoneMoreActive ? 'page' : undefined}
            aria-label="More Dhikrly pages"
            className={`flex flex-col items-center justify-center gap-[5px] min-w-[var(--tap-min)] min-h-[var(--tap-min)] border-0 bg-transparent text-[11px] font-medium cursor-pointer ${
              isPhoneMoreActive ? 'text-white' : 'text-white/65'
            }`}
          >
            <KhatamStar
              state={isPhoneMoreActive ? 'next' : 'nav-outlined'}
              size={22}
            />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* ── Tool Launcher (Desktop centered dialog / Phone bottom sheet) ── */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-[var(--cobalt-deep)]/40 md:p-[var(--space-6)]"
          onClick={() => setShowMoreMenu(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="launcher-heading"
        >
          <div
            className="relative z-10 w-full md:max-w-3xl max-h-[85dvh] overflow-y-auto rounded-t-[28px] md:rounded-[22px] border border-line bg-bg-page p-[var(--space-5)] md:p-[var(--space-6)] text-ink"
            style={{ boxShadow: 'var(--shadow-dialog)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mx-auto mb-4 h-1 w-10 rounded-pill bg-line-strong md:hidden"
              aria-hidden="true"
            />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <KhatamStar state="brand" size={26} />
                <div>
                  <h2
                    id="launcher-heading"
                    className="font-display text-[22px] leading-[1.2] font-semibold text-ink m-0"
                  >
                    All Dhikrly tools
                  </h2>
                  <p className="text-[13px] text-ink-subtle m-0">
                    Open any companion or add a reminder
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowQuickAdd(true);
                  }}
                  className="z-btn z-btn--outline !min-h-[40px] !px-3.5 text-[13px]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Quick add</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowCommandPalette(true);
                  }}
                  className="z-btn z-btn--outline !min-h-[40px] !px-3.5 text-[13px]"
                >
                  <Search className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Search</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMoreMenu(false)}
                  aria-label="Close launcher"
                  className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] text-ink-muted hover:bg-bg-tile hover:text-ink border-0 bg-transparent cursor-pointer"
                >
                  <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {HUB_CATEGORIES.map((cat) => (
                <section
                  key={cat.title}
                  className="z-tile !p-[var(--space-5)]"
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
                          onClick={() => setShowMoreMenu(false)}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`z-row !px-2 no-underline rounded-[10px] transition-colors ${
                            isCurrent
                              ? 'bg-cobalt-soft text-cobalt'
                              : 'text-ink hover:bg-bg-sunken/70'
                          }`}
                        >
                          <KhatamStar
                            state={isCurrent ? 'prayed' : 'later'}
                            size={18}
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block text-[15px] font-medium text-ink truncate">
                              {item.label}
                            </span>
                            <span className="block text-[13px] text-ink-subtle truncate">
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

            <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="z-btn z-btn--outline !min-h-[40px] !px-4 text-[13px] no-underline"
              >
                <Coffee className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Support Dhikrly</span>
              </a>

              <Link
                href="/settings"
                onClick={() => setShowMoreMenu(false)}
                className="z-btn z-btn--primary !min-h-[40px] !px-4 text-[13px] no-underline"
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
