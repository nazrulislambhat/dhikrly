'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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

export type { NavGroup, NavItem } from '@/lib/navigation';
export { NAV_GROUPS, TAB_ITEMS, isActiveItem, sectionLabel } from '@/lib/navigation';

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
              >
                <SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={20} />
              </button>
            </div>
          </div>
        </aside>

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
