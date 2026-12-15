'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Coffee } from 'lucide-react';
import { AppShell as AstryxAppShell } from '@astryxdesign/core/AppShell';
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import { ToastViewport } from '@astryxdesign/core/Toast';
import { TopNav } from '@astryxdesign/core/TopNav';
import { MobileNav } from '@astryxdesign/core/MobileNav';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Kbd } from '@astryxdesign/core/Kbd';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';

import { useServiceWorker } from '@/hooks/useServiceWorker';
import { scheduleNotifications } from '@/components/NotificationSettings';
import UpdateBanner from '@/components/UpdateBanner';
import dynamic from 'next/dynamic';
import OfflinePackPrompt from '@/components/OfflinePackPrompt';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import BrandMark from '@/components/BrandMark';
import { minutesLabel, useMounted, useNow } from '@/hooks/useClock';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { getSalahSettings } from '@/lib/salahStorage';
import { formatTime, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
import { PRAYER_LABELS } from '@/lib/prayerDial';
import {
  FOOTER_ITEMS,
  NAV_GROUPS,
  OPEN_LAUNCHER_EVENT,
  TAB_ITEMS,
  isActiveItem,
  sectionLabel,
} from '@/lib/navigation';

/** Loaded on first use: search is opened, not shown on every page load. */
const CommandPaletteModal = dynamic(() => import('@/components/CommandPaletteModal'), { ssr: false });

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

const SUPPORT_URL = 'https://buymeacoffee.com/nazrulislambhat';

/** Every group of pages, as SideNav sections. Shared by the sidebar and the phone drawer. */
function NavSections({ active, onNavigate }: { active: string; onNavigate?: () => void }) {
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <SideNavSection key={group.title} title={group.title}>
          {group.items.map((item) => (
            <SideNavItem
              key={item.href}
              label={item.label}
              href={item.href}
              icon={<SanctuaryIcon glyph={item.glyph} size={18} />}
              isSelected={isActiveItem(item, active)}
              onClick={onNavigate}
            />
          ))}
        </SideNavSection>
      ))}
    </>
  );
}

/** The next prayer, live, at the foot of the sidebar. Its time is the one gold detail. */
function NextPrayer() {
  const mounted = useMounted();
  const now = useNow(30_000);
  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted]);
  const location = settings?.location ?? null;
  const { times } = usePrayerTimes(
    location,
    settings?.calcMethod ?? 'Karachi',
    settings?.asrMethod ?? 'Standard',
  );
  const next = times ? getCurrentAndNextPrayer(times, now) : null;

  return (
    <ClickableCard href="/salah" label="Prayer times" padding={3} variant="muted">
      {next && location ? (
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary">
            Next prayer
          </Text>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text weight="semibold">{PRAYER_LABELS[next.next].en}</Text>
            <Text weight="semibold">
              {formatTime(next.nextTime, location.timezone)}
            </Text>
            <Text type="supporting" className="text-[var(--dhikrly-color-prayer-now)] tabular-nums">
              in {minutesLabel(next.minutesUntilNext)}
            </Text>
          </HStack>
        </VStack>
      ) : (
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary">
            Prayer times
          </Text>
          <Text weight="semibold">{mounted && !location ? 'Set your location' : 'Loading'}</Text>
        </VStack>
      )}
    </ClickableCard>
  );
}

/** Settings, offline, support and appearance: the same four controls in the sidebar and the drawer. */
function UtilityControls({
  active,
  dark,
  onToggleDark,
  onNavigate,
}: {
  active: string;
  dark: boolean;
  onToggleDark: () => void;
  onNavigate?: () => void;
}) {
  return (
    <HStack gap={1}>
      {[...FOOTER_ITEMS].reverse().map((item) => (
        <IconButton
          key={item.href}
          href={item.href}
          label={item.label}
          tooltip={item.label}
          variant={isActiveItem(item, active) ? 'secondary' : 'ghost'}
          icon={<SanctuaryIcon glyph={item.glyph} size={18} />}
          onClick={onNavigate}
        />
      ))}
      <IconButton
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        label="Support Dhikrly"
        tooltip="Support Dhikrly"
        variant="ghost"
        icon={<Coffee size={18} strokeWidth={1.75} aria-hidden="true" />}
      />
      <IconButton
        label={dark ? 'Use light appearance' : 'Use dark appearance'}
        tooltip={dark ? 'Light appearance' : 'Dark appearance'}
        variant="ghost"
        icon={<SanctuaryIcon glyph={dark ? 'sunrise' : 'moon'} size={18} />}
        onClick={onToggleDark}
      />
    </HStack>
  );
}

/** Bottom tab bar on phones: the four main pages, and More for the drawer. */
function TabBar({ active, onMore, moreOpen }: { active: string; onMore: () => void; moreOpen: boolean }) {
  const moreActive = !TAB_ITEMS.some((item) => isActiveItem(item, active));
  const tab = (current: boolean) =>
    `flex min-h-12 flex-col items-center justify-center gap-1 rounded-[var(--radius-element)] text-xs no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline-color)] ${
      current
        ? 'font-semibold text-[var(--color-text-primary)]'
        : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
    }`;
  const pill = (current: boolean) =>
    `grid h-7 w-12 place-items-center rounded-full transition-colors ${
      current ? 'bg-[var(--color-accent-muted)] text-[var(--color-text-accent)]' : ''
    }`;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 gap-1 border-t border-[var(--color-border)] bg-[var(--color-background-surface)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 md:hidden"
    >
      {TAB_ITEMS.map((item) => {
        const current = isActiveItem(item, active);
        return (
          <Link key={item.href} href={item.href} aria-current={current ? 'page' : undefined} className={tab(current)}>
            <span className={pill(current)}>
              <SanctuaryIcon glyph={item.glyph} size={20} />
            </span>
            {item.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onMore}
        aria-expanded={moreOpen}
        aria-haspopup="dialog"
        className={tab(moreActive)}
      >
        <span className={pill(moreActive)}>
          <SanctuaryIcon glyph="menu" size={20} />
        </span>
        More
      </button>
    </nav>
  );
}

export default function AppShell({ active, dark, onToggleDark, children }: AppShellProps) {
  useServiceWorker();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const openSearch = useCallback(() => setShowCommandPalette(true), []);

  useEffect(() => {
    scheduleNotifications();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') scheduleNotifications();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Browser chrome matches the page background of the theme.
  useEffect(() => {
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute('content', dark ? '#1b1b1b' : '#f1f1f1'));
  }, [dark]);

  // ⌘K / Ctrl+K opens search. "All tools" on Today opens the phone drawer, or
  // search on wider screens, where every tool is already in the sidebar.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    const openAllTools = () => {
      if (window.matchMedia('(min-width: 768px)').matches) setShowCommandPalette(true);
      else setDrawerOpen(true);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener(OPEN_LAUNCHER_EVENT, openAllTools);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener(OPEN_LAUNCHER_EVENT, openAllTools);
    };
  }, []);

  // One top bar at every width. Phones: the page name, search and the menu
  // toggle. Wider screens: the brand and a search field with its shortcut.
  // Swapped with CSS so the server and the first paint agree.
  const topNav = (
    <TopNav
      label="Dhikrly"
      heading={
        <>
          <span className="md:hidden">
            <Text weight="semibold" maxLines={1}>
              {sectionLabel(active)}
            </Text>
          </span>
          <Link
            href="/today"
            aria-label="Dhikrly, Today"
            className="hidden items-center gap-2 rounded-[var(--radius-element)] text-[var(--color-text-primary)] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outline-color)] md:inline-flex"
          >
            <BrandMark size={20} />
            <Text weight="semibold">Dhikrly</Text>
          </Link>
        </>
      }
      endContent={
        <>
          <span className="md:hidden">
            <IconButton
              label="Search Dhikrly"
              variant="ghost"
              icon={<SanctuaryIcon glyph="search" size={20} />}
              onClick={openSearch}
            />
          </span>
          <span className="hidden md:inline-flex">
            <Button
              label="Search"
              variant="secondary"
              width={240}
              icon={<SanctuaryIcon glyph="search" size={16} />}
              endContent={<Kbd keys="mod+k" />}
              onClick={openSearch}
            />
          </span>
        </>
      }
    />
  );

  return (
    <>
      <ToastViewport position="bottomEnd" inset={{ bottom: 88 }} />
      {showCommandPalette ? (
        <CommandPaletteModal
          dark={dark}
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      ) : null}
      <AstryxAppShell
        height="auto"
        variant="section"
        banner={<UpdateBanner dark={dark} />}
        topNav={topNav}
        sideNav={
          <SideNav
            footer={<NextPrayer />}
            footerIcons={<UtilityControls active={active} dark={dark} onToggleDark={onToggleDark} />}
          >
            <NavSections active={active} />
          </SideNav>
        }
        mobileNav={{
          isOpen: drawerOpen,
          onOpenChange: setDrawerOpen,
          content: (
            <MobileNav
              isOpen={drawerOpen}
              onOpenChange={setDrawerOpen}
              label="Menu"
              header={<Text weight="semibold">Dhikrly</Text>}
            >
              <VStack gap={4} paddingBlockEnd={4}>
                <NavSections active={active} onNavigate={closeDrawer} />
                <UtilityControls
                  active={active}
                  dark={dark}
                  onToggleDark={onToggleDark}
                  onNavigate={closeDrawer}
                />
              </VStack>
            </MobileNav>
          ),
        }}
      >
        <div className="page-enter min-w-0 max-w-full overflow-x-clip pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10">
          {children}
        </div>
      </AstryxAppShell>
      <TabBar active={active} moreOpen={drawerOpen} onMore={() => setDrawerOpen(true)} />
      <OfflinePackPrompt />
    </>
  );
}
