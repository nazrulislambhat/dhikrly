'use client';

import Link from 'next/link';
import { Bell, Play, Plus, Star, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import PageHeader from '@/components/sanctuary/PageHeader';
import { Skeleton } from '@/components/Skeleton';
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import DUAS_JSON from '@/data/duas.json';
import type { Dua, CatEntry, Streak, NotifSettings } from '@/types';
import AppShell from '@/components/AppShell';
import {
  load,
  save,
  STORAGE_KEY,
  SETTINGS_KEY,
  CUSTOM_DUAS_KEY,
  NOTIFICATION_KEY,
} from '@/lib/storage';
import { getHijriDate, getGregorianDate } from '@/lib/dates';
import { scheduleNotifications } from '@/components/NotificationSettings';
import { playCheck } from '@/lib/sounds';

import DuaCard from '@/components/DuaCard';
import WeeklyHistory from '@/components/WeeklyHistory';
import StreakHeatmap from '@/components/StreakHeatmap';
import NotificationSettings from '@/components/NotificationSettings';
import AddDuaModal from '@/components/AddDuaModal';
import AuthModal from '@/components/AuthModal';
import DhikrFlowModal from '@/components/DhikrFlowModal';
import UserMenu from '@/components/UserMenu';
import PWAProvider from '@/components/PWAProvider';
import DailyTodoWidget from '@/components/DailyTodoWidget';
import JumuahBanner from '@/components/JumuahBanner';
import Istighfar10kCard from '@/components/Istighfar10kCard';
import { checkHardenedLock } from '@/lib/istighfar10k';
import { useChecked } from '@/hooks/useChecked';
import { useStreak } from '@/hooks/useStreak';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { useSync } from '@/hooks/useSync';
import { loadSalah } from '@/lib/salahStorage';
import { calculatePrayerTimes, getCurrentAndNextPrayer, formatTime } from '@/lib/prayerTimes';
import type { SalahSettings } from '@/types/salah';

/* ── Static data ── */
const BASE_DUAS = DUAS_JSON as Dua[];

const CATS: CatEntry[] = [
  { key: 'all', label: 'All' },
  { key: 'quran', label: 'Qurʾān' },
  { key: 'athkar', label: 'Athkār' },
  { key: 'dua', label: 'Duʿāʾ' },
  { key: 'custom', label: 'Yours' },
];

const SYNC_LINE = {
  synced: 'Synced with your account',
  syncing: 'Syncing',
  offline: 'Saved on this device, will sync when you are back online',
  error: 'Saved on this device, sync will try again',
} as const;

const FOOTER_LINKS: [string, string][] = [
  ['/about', 'About'],
  ['/privacy-policy', 'Privacy'],
  ['/terms', 'Terms'],
  ['/tech', 'How it works'],
  ['/contact', 'Contact'],
];


type Modal = 'notifications' | 'addDua' | 'missedDay' | 'auth' | null;

/* ─────────────────────────────────────────────
    MAIN COMPONENT
  ───────────────────────────────────────────── */
export default function DuasTracker() {
  /* ── Settings ── */
  const [mounted, setMounted] = useState<boolean>(false);
  const [dark, setDark] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activePillarTab, setActivePillarTab] = useState<'daily' | 'istighfar'>('daily');
  const isLoaded = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPillarTab = () => {
      const lock = checkHardenedLock();
      if (lock.isLocked || lock.reason === 'completed' || lock.reason === 'timeout') {
        setActivePillarTab('istighfar');
        return;
      }
      if (window.location.hash === '#istighfar-10k' || window.location.search.includes('tab=istighfar')) {
        setActivePillarTab('istighfar');
      } else if (window.location.hash === '#daily-adhkar') {
        setActivePillarTab('daily');
      }
    };
    syncPillarTab();
    window.addEventListener('hashchange', syncPillarTab);
    return () => window.removeEventListener('hashchange', syncPillarTab);
  }, []);

  /* ── Custom duas ── */
  const [customDuas, setCustomDuas] = useState<Dua[]>([]);
  const allDuas = useMemo<Dua[]>(
    () => [...BASE_DUAS, ...customDuas],
    [customDuas],
  );

  const { showToast } = useToast();

  const handleAllCompleted = useCallback(() => {
    showToast('All daily duas completed. Māshā’Allāh, BarakAllahu feek!');
  }, [showToast]);

  /* ── Core hooks ── */
  const {
    checked,
    setChecked,
    toggle,
    reset,
    done,
    pct,
    today,
    localRevision,
  } = useChecked(allDuas.length, {
    onCompleteAll: handleAllCompleted,
  });
  const streak = useStreak(done, allDuas.length);

  /* ── Auth ── */
  const { user, loading: authLoading, signOut } = useAuth();

  const handlePullComplete = useCallback(
    (data: {
      checkedByDate: Record<string, Record<string, boolean>>;
      customDuas: Dua[];
      streak: Streak;
    }) => {
      if (data.customDuas.length > 0) {
        setCustomDuas(data.customDuas);
        save(CUSTOM_DUAS_KEY, data.customDuas);
      }

      // Merge remote 365-day history into local storage without dropping past dates
      const localAll = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
      const mergedByDate: Record<string, Record<string, boolean>> = {
        ...data.checkedByDate,
        ...localAll,
      };

      // Apply today's remote checked state
      const todayRemote = data.checkedByDate[today];
      if (todayRemote) {
        const resolvedToday = {
          ...todayRemote,
          ...(localRevision.current > 0 ? checked : {}),
        };
        mergedByDate[today] = resolvedToday;
        setChecked(resolvedToday);
      }
      save(STORAGE_KEY, mergedByDate);

      // Apply remote streak if available
      if (data.streak && streak.setStreak) {
        streak.setStreak(data.streak);
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:adhkar-updated'));
      }
    },
    [today, checked, localRevision, setChecked, streak],
  );

  // Called by Realtime when another device updates today's progress
  const handleRemoteCheckedUpdate = useCallback(
    (remoteChecked: Record<string, boolean>) => {
      setChecked(remoteChecked);
    },
    [setChecked],
  );

  const {
    status: syncStatus,
    manualSync,
    lastSyncedAt,
  } = useSync({
    user,
    today,
    checked,
    localRevision,
    customDuas,
    streak,
    onPullComplete: handlePullComplete,
    onRemoteCheckedUpdate: handleRemoteCheckedUpdate,
  });

  /* ── UI state ── */
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [priOnly, setPriOnly] = useState(false);
  const [activeModal, setActiveModal] = useState<Modal>(null);
  const [nextPrayerInfo, setNextPrayerInfo] = useState<{ name: string; timeStr: string } | null>(null);

  /* ── Load Next Prayer Time if Location is Set ── */
  useEffect(() => {
    try {
      const salahSettings = loadSalah<SalahSettings | null>('salah_settings_v1', null);
      if (salahSettings?.location) {
        calculatePrayerTimes(
          salahSettings.location,
          new Date(),
          salahSettings.calcMethod ?? 'Karachi',
          salahSettings.asrMethod ?? 'Standard',
        ).then((times) => {
          const { next, nextTime } = getCurrentAndNextPrayer(times, new Date());
          const capitalized = next.charAt(0).toUpperCase() + next.slice(1);
          setNextPrayerInfo({
            name: capitalized,
            timeStr: formatTime(nextTime, salahSettings.location?.timezone),
          });
        }).catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  /* ── Mount effect: Load saved preferences safely on client ── */
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setMounted(true);
      const saved = load<{ dark: boolean; sound: boolean }>(SETTINGS_KEY, {
        dark: false,
        sound: true,
      });
      setDark(saved.dark);
      setSoundEnabled(saved.sound ?? true);
      const custom = load<Dua[]>(CUSTOM_DUAS_KEY, []);
      if (custom.length > 0) setCustomDuas(custom);
      isLoaded.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  /* ── Contextual Time-of-Day Spiritual Atmosphere ── */
  const timeGreeting = useMemo(() => {
    const hour = mounted ? new Date().getHours() : 12;
    if (hour < 5) {
      return {
        period: 'tahajjud',
        title: 'Night of Intimacy & Tahajjud',
        desc: 'The third of the night: a sacred time when supplications find immediate answer.',
        cta: 'Show night adhkār',
        filterTarget: 'all',
      };
    }
    if (hour < 12) {
      return {
        period: 'morning',
        title: 'Morning of Grace & Barakah',
        desc: 'Begin your day with authentic morning protection, gratitude, and tranquil presence.',
        cta: 'Show morning adhkār',
        filterTarget: 'athkar',
      };
    }
    if (hour < 17) {
      return {
        period: 'midday',
        title: 'Midday Calm & Focus',
        desc: 'Pause amidst daily routines to re-center your heart on what truly matters.',
        cta: 'Show all adhkār',
        filterTarget: 'all',
      };
    }
    if (hour < 21) {
      return {
        period: 'evening',
        title: 'Evening Protection & Peace',
        desc: 'Wind down your day with the evening fortress athkār and authentic prophetic supplications.',
        cta: 'Show evening adhkār',
        filterTarget: 'athkar',
      };
    }
    return {
      period: 'night',
      title: 'Night of Peace & Gratitude',
      desc: 'Reflect upon the day’s blessings and entrust your night and sleep to the Almighty.',
      cta: 'Show bedtime duʿāʾ',
      filterTarget: 'athkar',
    };
  }, [mounted]);

  /* ── Dark mode + sound persistence ── */
  useEffect(() => {
    if (!isLoaded.current) return;
    save(SETTINGS_KEY, { dark, sound: soundEnabled });
    document.documentElement.classList.toggle('dark', dark);
  }, [dark, soundEnabled]);

  /* ── Schedule notifications + re-check on tab focus ── */
  useEffect(() => {
    const s = load<NotifSettings>(NOTIFICATION_KEY, {
      morningEnabled: false,
      morningTime: '06:00',
      eveningEnabled: false,
      eveningTime: '18:00',
    });
    scheduleNotifications(s);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const latest = load<NotifSettings>(NOTIFICATION_KEY, {
          morningEnabled: false,
          morningTime: '06:00',
          eveningEnabled: false,
          eveningTime: '18:00',
        });
        scheduleNotifications(latest);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  /* ── Handlers ── */
  const handleReset = () => {
    if (window.confirm('Reset all completed remembrances for today?')) {
      reset();
      showToast('Reset completed. Begin again with Bismillah.');
    }
  };

  const handleAddDua = useCallback(
    (dua: Dua) => {
      const updated = [...customDuas, dua];
      setCustomDuas(updated);
      save(CUSTOM_DUAS_KEY, updated);
      showToast(`"${dua.title}" added to your collection.`);
    },
    [customDuas, showToast],
  );

  const handleDeleteDua = useCallback(
    (id: string) => {
      const updated = customDuas.filter((d) => d.id !== id);
      setCustomDuas(updated);
      save(CUSTOM_DUAS_KEY, updated);
      showToast("Custom du'ā removed.");
    },
    [customDuas, showToast],
  );

  /* ── Derived counts ── */
  const total = allDuas.length;
  const pending = total - done;

  const catCount = (cat: string): number =>
    cat === 'all' ? total : allDuas.filter((d) => d.category === cat).length;

  const catDone = (cat: string): number =>
    cat === 'all'
      ? done
      : allDuas.filter((d) => d.category === cat && checked[d.id]).length;

  const filtered: Dua[] = allDuas.filter((d) => {
    if (filter !== 'all' && d.category !== filter) return false;
    if (priOnly && !d.priority) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.titleAr.includes(search) ||
        d.en.toLowerCase().includes(q)
      );
    }
    return true;
  });

  /* ── Khushū‘ Focus Recitation Flow State ── */
  const [focusFlowOpen, setFocusFlowOpen] = useState(false);
  const [focusInitialIndex, setFocusInitialIndex] = useState(0);

  const handleStartFocusFlow = useCallback(
    (targetDua?: Dua) => {
      const activeList = filtered.length > 0 ? filtered : allDuas;
      if (targetDua) {
        const idx = activeList.findIndex((d) => d.id === targetDua.id);
        setFocusInitialIndex(idx >= 0 ? idx : 0);
      } else {
        const firstUnchecked = activeList.findIndex((d) => !checked[d.id]);
        setFocusInitialIndex(firstUnchecked >= 0 ? firstUnchecked : 0);
      }
      setFocusFlowOpen(true);
    },
    [filtered, allDuas, checked],
  );

  const selectPillar = (tab: 'daily' | 'istighfar') => {
    setActivePillarTab(tab);
    if (typeof window !== 'undefined') {
      window.location.hash = tab === 'istighfar' ? '#istighfar-10k' : '#daily-adhkar';
    }
  };

  const summary =
    done === total && total > 0
      ? 'Every remembrance is done for today'
      : `${done} of ${total} done, ${pending} left`;

  return (
    <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((value) => !value)}>
      <PWAProvider dark={dark} />

      {activeModal === 'auth' && <AuthModal dark={dark} onClose={() => setActiveModal(null)} />}
      {activeModal === 'notifications' && (
        <NotificationSettings dark={dark} userId={user?.id ?? null} onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'addDua' && (
        <AddDuaModal dark={dark} onAdd={handleAddDua} onClose={() => setActiveModal(null)} />
      )}

      <DhikrFlowModal
        isOpen={focusFlowOpen}
        onClose={() => setFocusFlowOpen(false)}
        duas={filtered.length > 0 ? filtered : allDuas}
        initialIndex={focusInitialIndex}
        checked={checked}
        onToggle={toggle}
        dark={dark}
        soundEnabled={soundEnabled}
      />

      <VStack gap={6} className="mx-auto w-full max-w-6xl px-5 pb-12 pt-5 md:px-8 md:pt-8">
        <JumuahBanner dark={dark} />

        <PageHeader
          title="Adhkār"
          className="mb-0"
          description={
            <span suppressHydrationWarning>
              {getHijriDate()}, {getGregorianDate()}
              {nextPrayerInfo ? (
                <>
                  .{' '}
                  <Link href="/salah" className="text-[var(--color-text-accent)] underline-offset-2 hover:underline">
                    {nextPrayerInfo.name} at {nextPrayerInfo.timeStr}
                  </Link>
                </>
              ) : null}
            </span>
          }
        >
          <HStack gap={2} vAlign="center" wrap="wrap">
            <ToggleButton
              label={soundEnabled ? 'Sounds on' : 'Sounds off'}
              isIconOnly
              isPressed={soundEnabled}
              icon={<Icon icon={VolumeX} size="sm" />}
              pressedIcon={<Icon icon={Volume2} size="sm" />}
              onPressedChange={(next) => {
                setSoundEnabled(next);
                if (next) playCheck();
              }}
            />
            <IconButton
              label="Reminders"
              tooltip="Reminders"
              icon={<Icon icon={Bell} size="sm" />}
              onClick={() => setActiveModal('notifications')}
            />
            {authLoading ? (
              <Skeleton className="h-10 w-32" />
            ) : user ? (
              <UserMenu
                user={user}
                dark={dark}
                syncStatus={syncStatus}
                onManualSync={manualSync}
                lastSyncedAt={lastSyncedAt}
                onSignOut={async () => {
                  await signOut();
                  showToast('Signed out');
                }}
              />
            ) : (
              <Button label="Sign in to sync" variant="secondary" onClick={() => setActiveModal('auth')} />
            )}
          </HStack>
        </PageHeader>

        <Card>
          <VStack gap={4}>
            <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
              <VStack gap={1} className="min-w-0">
                <Text type="supporting" color="secondary">
                  Today
                </Text>
                <Text type="display-3" hasTabularNumbers>
                  <span suppressHydrationWarning>{pct}%</span>
                </Text>
                <Text color="secondary">
                  <span suppressHydrationWarning>
                    {summary}.{' '}
                    {streak.current > 0
                      ? `${streak.current}-day streak, best ${streak.best}`
                      : `Best streak ${streak.best} days`}
                  </span>
                </Text>
              </VStack>
              <HStack gap={2} wrap="wrap">
                <Button
                  label="Recite in focus mode"
                  variant="primary"
                  icon={<Icon icon={Play} size="sm" />}
                  onClick={() => handleStartFocusFlow()}
                />
                <Button
                  label={done === total && total > 0 ? 'Review adhkār' : timeGreeting.cta}
                  variant="secondary"
                  onClick={() => {
                    selectPillar('daily');
                    if (timeGreeting.filterTarget !== 'all') setFilter(timeGreeting.filterTarget);
                    document.getElementById('daily-adhkar')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </HStack>
            </HStack>
            <ProgressBar label="Today’s adhkār" isLabelHidden value={pct} max={100} />
          </VStack>
        </Card>

        <TabList
          role="tablist"
          hasDivider
          value={activePillarTab}
          onChange={(v: string) => selectPillar(v === 'istighfar' ? 'istighfar' : 'daily')}
        >
          <Tab value="daily" label="Daily adhkār" data-testid="pillar-tab-daily" />
          <Tab value="istighfar" label="10,000 istighfār" data-testid="pillar-tab-istighfar" />
        </TabList>

        {activePillarTab === 'istighfar' ? (
          <Istighfar10kCard dark={dark} soundEnabled={soundEnabled} />
        ) : (
          <Grid columns={1} gap={6} className="min-[1100px]:grid-cols-[minmax(0,1fr)_20rem] min-[1100px]:items-start">
            <VStack as="section" gap={4} id="daily-adhkar" aria-labelledby="daily-adhkar-title" className="min-w-0 scroll-mt-20">
              <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                <Heading level={2} id="daily-adhkar-title">
                  Remembrances
                </Heading>
                <HStack gap={2}>
                  <Button
                    label="Add your own"
                    variant="secondary"
                    icon={<Icon icon={Plus} size="sm" />}
                    onClick={() => setActiveModal('addDua')}
                  />
                  <Button label="Reset today" variant="ghost" onClick={handleReset} />
                </HStack>
              </HStack>

              <HStack gap={2} vAlign="center" wrap="wrap">
                <VStack className="min-w-[14rem] flex-1">
                  <TextInput
                    label="Search remembrances"
                    isLabelHidden
                    placeholder="Search by title, meaning or Arabic"
                    value={search}
                    onChange={setSearch}
                    hasClear
                  />
                </VStack>
                <ToggleButton
                  label="Priority only"
                  isPressed={priOnly}
                  icon={<Icon icon={Star} size="sm" />}
                  onPressedChange={setPriOnly}
                />
              </HStack>

              <TabList role="tablist" value={filter} onChange={setFilter}>
                {CATS.filter(({ key }) => key === 'all' || catCount(key) > 0).map(({ key, label }: CatEntry) => (
                  <Tab key={key} value={key} label={`${label} ${catDone(key)}/${catCount(key)}`} />
                ))}
              </TabList>

              {filtered.length === 0 ? (
                <EmptyState
                  title="No remembrances match"
                  description="Try another word, or clear the search and filters."
                  actions={
                    <Button
                      label="Clear search and filters"
                      variant="secondary"
                      onClick={() => {
                        setSearch('');
                        setFilter('all');
                        setPriOnly(false);
                      }}
                    />
                  }
                />
              ) : (
                <Grid columns={{ minWidth: 320, max: 2 }} gap={4}>
                  {filtered.map((d: Dua) => (
                    <DuaCard
                      key={d.id}
                      dua={d}
                      checked={!!checked[d.id]}
                      onToggle={toggle}
                      onDelete={d.custom ? handleDeleteDua : undefined}
                      onOpenFocus={() => handleStartFocusFlow(d)}
                      soundEnabled={soundEnabled}
                    />
                  ))}
                </Grid>
              )}
            </VStack>

            <VStack as="aside" gap={4} aria-label="Your adhkār history" className="min-w-0 min-[1100px]:sticky min-[1100px]:top-24">
              <WeeklyHistory total={total} streakBest={streak.best} />
              <DailyTodoWidget />
              <Card>
                <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">The past year</Text>}>
                  <VStack className="pt-3">
                    <StreakHeatmap total={total} />
                  </VStack>
                </Collapsible>
              </Card>
            </VStack>
          </Grid>
        )}

        <HStack as="footer" gap={4} wrap="wrap" vAlign="center" className="border-t border-[var(--color-border)] pt-6">
          <Text type="supporting" color="secondary" className="min-w-0 flex-1">
            {user
              ? SYNC_LINE[syncStatus as keyof typeof SYNC_LINE] ?? SYNC_LINE.error
              : 'Your progress is saved in this browser'}
          </Text>
          {FOOTER_LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              {label}
            </Link>
          ))}
          <a
            href="https://buymeacoffee.com/nazrulislambhat"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Support Dhikrly
          </a>
        </HStack>
      </VStack>
    </AppShell>
  );
}
