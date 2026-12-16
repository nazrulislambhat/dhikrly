'use client';

import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import CommandPaletteModal from '@/components/CommandPaletteModal';
import QuickAddDialog from '@/components/QuickAddDialog';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import BrandMark from '@/components/BrandMark';
import {
  CloseOutlineIcon,
  GridOutlineIcon,
  MoonOutlineIcon,
  PlusOutlineIcon,
  SearchOutlineIcon,
  SettingsOutlineIcon,
  SunOutlineIcon,
} from '@/components/parchinkari/Icons';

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
  { href: '/salah', label: 'Prayer times', phoneLabel: 'Ṣalāh', section: 'salah' },
  { href: '/adhkar', label: 'Adhkār', phoneLabel: 'Adhkār', section: 'adhkar' },
  { href: '/quran', label: 'Qur’an', phoneLabel: 'Qur’an', section: 'quran' },
  { href: '/tasbeeh', label: 'Tasbīḥ', phoneLabel: 'Tasbīḥ', section: 'tasbeeh' },
];

export interface HubCategory {
  title: string;
  items: {
    href: string;
    label: string;
    desc: string;
    section: string;
    badge?: string;
  }[];
}

const HUB_CATEGORIES: HubCategory[] = [
  {
    title: 'Daily worship & tadabbur',
    items: [
      {
        href: '/adhkar',
        label: 'Daily adhkār & duʿā',
        desc: 'Daily checklist and remembrances',
        section: 'adhkar',
      },
      {
        href: '/names',
        label: '99 Names of Allāh',
        desc: 'Asmā’ al-Ḥusnā, audio and study',
        section: 'names',
      },
      {
        href: '/tadabbur',
        label: 'Situational duʿā',
        desc: 'Supplications for relief, gratitude and travel',
        section: 'tadabbur',
      },
      {
        href: '/sunnah',
        label: 'Daily sunnah',
        desc: 'Prophetic daily habits and reminders',
        section: 'sunnah',
      },
      {
        href: '/adhkar/library',
        label: 'Ḥiṣn al-Muslim library',
        desc: 'Categorized adhkār collection',
        section: 'adhkar-library',
      },
      {
        href: '/books',
        label: 'Sunni fiqh library',
        desc: 'Books across four madhhabs',
        section: 'books',
      },
    ],
  },
  {
    title: 'Deen companions',
    items: [
      {
        href: '/qibla',
        label: 'Qibla compass',
        desc: 'Direction toward the Kaʿbah',
        section: 'qibla',
      },
      {
        href: '/masjids',
        label: 'Masjid finder',
        desc: 'Nearby mosques and congregations',
        section: 'masjids',
      },
      {
        href: '/halal',
        label: 'Halal food scanner',
        desc: 'Barcode lookup and additives',
        section: 'halal',
      },
      {
        href: '/qada',
        label: 'Qaḍā tracker',
        desc: 'Record and repay missed prayers',
        section: 'qada',
      },
    ],
  },
  {
    title: 'Sacred seasons & pillars',
    items: [
      {
        href: '/ramadan',
        label: 'Ramaḍān hub',
        desc: 'Suhoor, ifṭār and khatmah',
        section: 'ramadan',
      },
      {
        href: '/zakat',
        label: 'Zakāt & niṣāb',
        desc: 'Gold and silver nisāb calculator',
        section: 'zakat',
      },
      {
        href: '/umrah',
        label: 'Ḥajj & ʿUmrah',
        desc: 'Ṭawāf and Saʿī round counters',
        section: 'umrah',
      },
    ],
  },
  {
    title: 'Heart, records & device',
    items: [
      {
        href: '/ambient',
        label: 'Ambient focus',
        desc: 'Calm rain and dhikr breathing',
        section: 'ambient',
      },
      {
        href: '/insights',
        label: 'Spiritual insights',
        desc: 'Weekly consistency and prayer log',
        section: 'insights',
      },
      {
        href: '/settings',
        label: 'Settings & sync',
        desc: 'Calculation methods, reminders and backup',
        section: 'settings',
      },
      {
        href: '/download',
        label: 'Offline app & PWA',
        desc: 'Install Dhikrly on this device',
        section: 'download',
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
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const desktopDropdownRef = useRef<HTMLDivElement>(null);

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
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((el) => el.setAttribute('content', dark ? '#1d1c1a' : '#f4f4f1'));
  }, [dark]);

  // Global Cmd+K / Ctrl+K keyboard shortcut for Launcher Search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setDesktopDropdownOpen(false);
        setShowQuickAdd(false);
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setDesktopDropdownOpen(false);
        setShowCommandPalette(false);
        setShowQuickAdd(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Close desktop launcher dropdown on outside click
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

  let rowCounter = 0;

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-ink">
      <UpdateBanner dark={dark} />

      {/* Search Launcher Dialog */}
      {showCommandPalette && (
        <CommandPaletteModal
          dark={dark}
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      )}

      {/* Quick-Add Dialog */}
      {showQuickAdd && (
        <QuickAddDialog
          dark={dark}
          isOpen={showQuickAdd}
          onClose={() => setShowQuickAdd(false)}
        />
      )}

      {/* ── Desktop NavBar (Parchinkari) ── */}
      <header className="desktop-drag-header hidden md:block border-b border-vein bg-bg-page sticky top-0 z-40">
        <div className="pk-nav mx-auto max-w-[var(--content-max)] [.desktop-app_&]:pl-20">
          <Link
            href="/"
            className="pk-wordmark inline-flex items-center gap-2 no-underline shrink-0 mr-2"
            aria-label="Dhikrly home"
          >
            <BrandMark size={26} />
            <span>Dhikrly</span>
          </Link>

          <nav
            className="flex items-center gap-[var(--space-6)] shrink-0"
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
                  className="pk-tab inline-flex items-center min-h-[var(--tap-min)] whitespace-nowrap shrink-0"
                >
                  {item.label}
                </Link>
              );
            })}

            {/* Desktop Tool Launcher */}
            <div className="relative shrink-0" ref={desktopDropdownRef}>
              <button
                type="button"
                onClick={() => setDesktopDropdownOpen((v) => !v)}
                aria-expanded={desktopDropdownOpen}
                aria-current={isDropdownActive ? 'page' : undefined}
                className="pk-tab inline-flex items-center gap-1.5 min-h-[var(--tap-min)] bg-transparent border-x-0 border-t-0 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {activeDropdownItem ? activeDropdownItem.label : 'More'}
                </span>
              </button>

              {desktopDropdownOpen && (
                <div
                  className="pk-frame pk-frame--raised absolute left-0 top-full mt-2 w-[38rem] max-w-[calc(100vw-4rem)] p-[var(--space-6)] text-ink z-50"
                  style={{ boxShadow: 'var(--shadow-overlay)' }}
                  role="dialog"
                  aria-label="All Dhikrly tools"
                >
                  <div className="pb-[var(--space-4)] border-b border-vein flex items-center justify-between gap-4">
                    <div>
                      <h3 className="pk-heading text-ink">All tools</h3>
                      <p className="pk-sub">
                        Open a companion or search by name
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopDropdownOpen(false);
                        setShowCommandPalette(true);
                      }}
                      className="pk-btn pk-btn--outline !py-2.5 !px-4 text-[14px]"
                    >
                      Search (⌘K)
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-[var(--space-8)] max-h-[26rem] overflow-y-auto pt-[var(--space-4)]">
                    {HUB_CATEGORIES.map((cat) => (
                      <div key={cat.title} className="mb-[var(--space-5)]">
                        <span className="block pb-2 border-b border-rule text-[13px] font-medium text-ink-subtle">
                          {cat.title}
                        </span>
                        <div>
                          {cat.items.map((item) => {
                            const isCurrent =
                              active === item.section ||
                              (item.section === 'ramadan' &&
                                active === 'ramadhan');
                            const flowerTone =
                              rowCounter++ % 2 === 0 ? 'lapis' : 'carnelian';
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setDesktopDropdownOpen(false)}
                                className={`pk-row no-underline px-2 ${
                                  isCurrent
                                    ? 'bg-lapis-tint text-lapis font-bold'
                                    : 'text-ink hover:bg-bg-panel'
                                }`}
                              >
                                <InlayFlower tone={flowerTone} />
                                <div className="min-w-0 flex-1">
                                  <p className="m-0 text-[15px] leading-snug truncate">
                                    {item.label}
                                  </p>
                                  <p
                                    className={`m-0 text-[13px] leading-snug truncate ${
                                      isCurrent ? 'text-lapis font-normal' : 'text-ink-subtle'
                                    }`}
                                  >
                                    {item.desc}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 pt-[var(--space-4)] border-t border-vein flex items-center justify-between gap-4 text-[14px]">
                    <a
                      href="https://buymeacoffee.com/nazrulislambhat"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)]"
                    >
                      Support Dhikrly
                    </a>
                    <div className="flex items-center gap-[var(--space-5)]">
                      <Link
                        href="/download"
                        onClick={() => setDesktopDropdownOpen(false)}
                        className="pk-tab no-underline"
                      >
                        Get the app
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setDesktopDropdownOpen(false)}
                        className="pk-tab no-underline"
                      >
                        Settings
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </nav>

          <span className="flex-1" />

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowQuickAdd(true)}
              aria-label="Quick add reminder or duʿā"
              title="Quick add"
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center border border-transparent text-frame hover:border-vein cursor-pointer"
            >
              <PlusOutlineIcon />
            </button>

            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              aria-label="Search launcher"
              title="Launcher (⌘K)"
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center border border-transparent text-frame hover:border-vein cursor-pointer"
            >
              <SearchOutlineIcon />
            </button>

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              aria-current={active === 'settings' ? 'page' : undefined}
              className={`grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center border border-transparent hover:border-vein no-underline ${
                active === 'settings' ? 'text-carnelian' : 'text-frame'
              }`}
            >
              <SettingsOutlineIcon />
            </Link>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? 'Switch to Marble theme' : 'Switch to Onyx night theme'}
              title={dark ? 'Marble theme' : 'Onyx night'}
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center border border-transparent text-frame hover:border-vein cursor-pointer"
            >
              {dark ? <SunOutlineIcon /> : <MoonOutlineIcon />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content Area ── */}
      <main className="min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(var(--tabbar-height)+var(--space-4)+env(safe-area-inset-bottom))] md:pb-12">
        {/* Phone Top Header (< 768px) */}
        <div className="sticky top-0 z-30 border-b border-vein bg-bg-page pt-[env(safe-area-inset-top)] md:hidden">
          <div className="flex min-h-[60px] items-center justify-between px-[var(--space-5)]">
            <Link
              href="/"
              className="pk-wordmark inline-flex items-center gap-2 !text-[24px] no-underline"
              aria-label="Dhikrly home"
            >
              <BrandMark size={22} />
              <span>Dhikrly</span>
            </Link>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setShowQuickAdd(true)}
                aria-label="Quick add reminder or duʿā"
                title="Quick add"
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame cursor-pointer"
              >
                <PlusOutlineIcon />
              </button>

              <button
                type="button"
                onClick={() => setShowMoreMenu(true)}
                aria-label="Open launcher"
                aria-expanded={showMoreMenu}
                title="All tools"
                className={`grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center cursor-pointer ${
                  isDropdownActive || active === 'settings' || active === 'download'
                    ? 'text-carnelian'
                    : 'text-frame'
                }`}
              >
                <GridOutlineIcon />
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={dark ? 'Switch to Marble theme' : 'Switch to Onyx night theme'}
                title={dark ? 'Marble theme' : 'Onyx night'}
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame cursor-pointer"
              >
                {dark ? <SunOutlineIcon /> : <MoonOutlineIcon />}
              </button>
            </div>
          </div>
        </div>

        {children}
      </main>

      {/* ── Phone Tab Bar (replaces floating dock on screens < 768px) ── */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden">
        <nav
          className="pk-tabbar pb-[env(safe-area-inset-bottom)] h-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))]"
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
                className="px-3"
              >
                {item.phoneLabel}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* ── Phone Launcher Sheet ── */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgba(29,28,26,0.56)] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="All Dhikrly tools"
        >
          <div
            className="fixed inset-0"
            onClick={() => setShowMoreMenu(false)}
            aria-hidden="true"
          />
          <div
            className="relative z-10 max-h-[85dvh] overflow-y-auto border-t-2 border-frame bg-bg-raised px-[var(--space-5)] pt-[var(--space-5)] pb-[calc(var(--space-6)+env(safe-area-inset-bottom))] text-ink"
            style={{ boxShadow: 'var(--shadow-overlay)' }}
          >
            <div className="flex items-start justify-between gap-3 pb-[var(--space-4)] border-b border-vein">
              <div>
                <h3 className="pk-heading text-ink">All tools</h3>
                <p className="pk-sub">Every companion in Dhikrly</p>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                aria-label="Close launcher"
                className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame cursor-pointer"
              >
                <CloseOutlineIcon />
              </button>
            </div>

            <div className="mt-[var(--space-4)] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowCommandPalette(true);
                }}
                className="pk-btn pk-btn--outline flex-1 justify-start text-ink-muted"
              >
                <SearchOutlineIcon />
                <span>Search launcher</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowQuickAdd(true);
                }}
                className="pk-btn pk-btn--primary"
              >
                Quick add
              </button>
            </div>

            <div className="mt-[var(--space-5)] space-y-[var(--space-5)]">
              {HUB_CATEGORIES.map((cat) => (
                <div key={cat.title}>
                  <h4 className="m-0 pb-2 border-b border-rule text-[13px] font-medium text-ink-subtle">
                    {cat.title}
                  </h4>
                  <div>
                    {cat.items.map((item) => {
                      const isCurrent =
                        active === item.section ||
                        (item.section === 'ramadan' && active === 'ramadhan') ||
                        (item.section === 'adhkar' && active === 'adhkaar');
                      const flowerTone =
                        rowCounter++ % 2 === 0 ? 'lapis' : 'carnelian';

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setShowMoreMenu(false)}
                          className={`pk-row no-underline px-2 min-h-[var(--tap-min)] ${
                            isCurrent
                              ? 'bg-lapis-tint text-lapis font-bold'
                              : 'text-ink hover:bg-bg-panel'
                          }`}
                        >
                          <InlayFlower tone={flowerTone} />
                          <div className="min-w-0 flex-1">
                            <span className="block text-[16px] leading-snug">
                              {item.label}
                            </span>
                            <span
                              className={`block text-[13px] truncate ${
                                isCurrent ? 'text-lapis font-normal' : 'text-ink-subtle'
                              }`}
                            >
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

            <div className="mt-[var(--space-6)] pt-[var(--space-4)] border-t border-vein">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                className="pk-btn pk-btn--outline pk-btn--block"
              >
                Support Dhikrly
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
