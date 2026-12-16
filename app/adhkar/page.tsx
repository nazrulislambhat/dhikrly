'use client';

import Link from 'next/link';
import {
  Bell,
  Clock3,
  Heart,
  RotateCcw,
  Search,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';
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

const BASE_DUAS = DUAS_JSON as Dua[];

const CATS: CatEntry[] = [
  { key: 'all', label: 'All' },
  { key: 'quran', label: 'Qur’ān' },
  { key: 'athkar', label: 'Adhkār' },
  { key: 'dua', label: 'Du‘ā’' },
  { key: 'custom', label: 'Custom' },
];

type Modal = 'notifications' | 'addDua' | 'auth' | null;

interface AdhkarSetDef {
  id: string;
  title: string;
  subtitle: string;
  star: 'next' | 'prayed' | 'qibla';
  match: (d: Dua) => boolean;
}

const ADHKAR_SETS: AdhkarSetDef[] = [
  {
    id: 'morning',
    title: 'Morning',
    subtitle: 'After Fajr until sunrise',
    star: 'next',
    match: (d) =>
      Boolean(d.session?.includes('Morning')) ||
      d.count.toLowerCase().includes('morning'),
  },
  {
    id: 'evening',
    title: 'Evening',
    subtitle: 'Opens at ‘Aṣr',
    star: 'prayed',
    match: (d) =>
      Boolean(d.session?.includes('Evening')) ||
      d.count.toLowerCase().includes('evening'),
  },
  {
    id: 'after-prayer',
    title: 'After prayer',
    subtitle: 'After each farḍ ṣalāh',
    star: 'qibla',
    match: (d) =>
      Boolean(d.session?.some((s) => s.includes('Ṣalāh') || s.includes('Salah'))) ||
      d.count.toLowerCase().includes('fard'),
  },
  {
    id: 'before-sleep',
    title: 'Before sleep',
    subtitle: 'After ‘Ishā’',
    star: 'prayed',
    match: (d) =>
      d.count.toLowerCase().includes('sleep') ||
      d.title.toLowerCase().includes('sleep') ||
      d.title.toLowerCase().includes('kursī') ||
      d.category === 'quran',
  },
  {
    id: 'waking-up',
    title: 'Waking up',
    subtitle: 'On rising',
    star: 'next',
    match: (d) =>
      d.count.toLowerCase().includes('morning') ||
      d.title.toLowerCase().includes('wake') ||
      d.title.toLowerCase().includes('praise'),
  },
  {
    id: 'daily-duas',
    title: 'Prophetic du‘ā’s',
    subtitle: 'Protection, guidance, & peace',
    star: 'qibla',
    match: (d) => d.category === 'dua',
  },
];

export default function DuasTracker() {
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

  const [customDuas, setCustomDuas] = useState<Dua[]>([]);
  const allDuas = useMemo<Dua[]>(() => [...BASE_DUAS, ...customDuas], [customDuas]);

  const { toast, showToast } = useToast();

  const handleAllCompleted = useCallback(() => {
    showToast('All daily adhkār completed. BārakAllāhu fīk!');
  }, [showToast]);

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

      const localAll = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
      const mergedByDate: Record<string, Record<string, boolean>> = {
        ...data.checkedByDate,
        ...localAll,
      };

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

      if (data.streak && streak.setStreak) {
        streak.setStreak(data.streak);
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:adhkar-updated'));
      }
    },
    [today, checked, localRevision, setChecked, streak],
  );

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

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [priOnly, setPriOnly] = useState(false);
  const [activeModal, setActiveModal] = useState<Modal>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [nextPrayerInfo, setNextPrayerInfo] = useState<{ name: string; timeStr: string } | null>(null);

  useEffect(() => {
    try {
      const salahSettings = loadSalah<SalahSettings | null>('salah_settings_v1', null);
      if (salahSettings?.location) {
        calculatePrayerTimes(
          salahSettings.location,
          new Date(),
          salahSettings.calcMethod ?? 'Karachi',
          salahSettings.asrMethod ?? 'Standard',
        )
          .then((times) => {
            const { next, nextTime } = getCurrentAndNextPrayer(times, new Date());
            const capitalized = next.charAt(0).toUpperCase() + next.slice(1);
            setNextPrayerInfo({
              name: capitalized,
              timeStr: formatTime(nextTime, salahSettings.location?.timezone),
            });
          })
          .catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
        dark: false,
        sound: true,
      });
      setDark(saved.dark);
      setSoundEnabled(saved.sound ?? true);
      const custom = load<Dua[]>(CUSTOM_DUAS_KEY, []);
      if (Array.isArray(custom) && custom.length > 0) setCustomDuas(custom);
      isLoaded.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded.current) return;
    save(SETTINGS_KEY, { dark, sound: soundEnabled });
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark, soundEnabled]);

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
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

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
      showToast('Custom du‘ā’ removed.');
    },
    [customDuas, showToast],
  );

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

  const [focusFlowOpen, setFocusFlowOpen] = useState(false);
  const [focusInitialIndex, setFocusInitialIndex] = useState(0);
  const [focusDuas, setFocusDuas] = useState<Dua[] | null>(null);

  const handleStartFocusFlow = useCallback(
    (targetDua?: Dua, setOverride?: Dua[]) => {
      const list = setOverride && setOverride.length > 0 ? setOverride : filtered.length > 0 ? filtered : allDuas;
      setFocusDuas(list);
      if (targetDua) {
        const idx = list.findIndex((d) => d.id === targetDua.id);
        setFocusInitialIndex(idx >= 0 ? idx : 0);
      } else {
        const firstUnchecked = list.findIndex((d) => !checked[d.id]);
        setFocusInitialIndex(firstUnchecked >= 0 ? firstUnchecked : 0);
      }
      setFocusFlowOpen(true);
    },
    [filtered, allDuas, checked],
  );

  const setSummaries = useMemo(
    () =>
      ADHKAR_SETS.map((setDef) => {
        const items = allDuas.filter(setDef.match);
        const list = items.length > 0 ? items : BASE_DUAS.slice(0, 5);
        const setDone = list.filter((d) => Boolean(checked[d.id])).length;
        const setTotal = list.length;
        const setPct = setTotal > 0 ? Math.round((setDone / setTotal) * 100) : 0;
        return {
          ...setDef,
          items: list,
          done: setDone,
          total: setTotal,
          pct: setPct,
        };
      }),
    [allDuas, checked],
  );

  const morningSet = setSummaries[0];
  const headerSubtitle =
    morningSet && morningSet.done === morningSet.total && morningSet.total > 0
      ? 'Morning done today · Evening opens at ‘Aṣr'
      : done > 0
        ? `${done} of ${total} readings completed today`
        : 'Daily adhkār and authentic prophetical supplications';

  return (
    <div className="min-h-dvh bg-page text-ink antialiased overflow-x-hidden">
      <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((value) => !value)}>
        <PWAProvider dark={dark} />

        {toast !== null && (
          <div className="fixed left-1/2 top-6 z-[9999] -translate-x-1/2 rounded-[14px] border border-cobalt bg-cobalt px-5 py-2.5 text-[14px] font-medium text-white shadow-dialog">
            {toast}
          </div>
        )}

        {activeModal === 'auth' && (
          <AuthModal dark={dark} onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'notifications' && (
          <NotificationSettings
            dark={dark}
            userId={user?.id ?? null}
            onClose={() => setActiveModal(null)}
          />
        )}
        {activeModal === 'addDua' && (
          <AddDuaModal
            dark={dark}
            onAdd={handleAddDua}
            onClose={() => setActiveModal(null)}
          />
        )}

        <DhikrFlowModal
          isOpen={focusFlowOpen}
          onClose={() => setFocusFlowOpen(false)}
          duas={focusDuas && focusDuas.length > 0 ? focusDuas : filtered.length > 0 ? filtered : allDuas}
          initialIndex={focusInitialIndex}
          checked={checked}
          onToggle={toggle}
          dark={dark}
          soundEnabled={soundEnabled}
        />

        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-5 sm:py-7 space-y-5">
          <JumuahBanner dark={dark} />

          {/* Clean Zellige Header matching 04-adhkar mockup */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
                Adhkār
              </h1>
              <p suppressHydrationWarning className="mt-1.5 text-[14px] text-ink-2">
                {headerSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="z-seg" role="group" aria-label="Adhkār view">
                <button
                  type="button"
                  data-testid="pillar-tab-daily"
                  aria-pressed={activePillarTab === 'daily'}
                  onClick={() => {
                    setActivePillarTab('daily');
                    if (typeof window !== 'undefined') window.location.hash = '#daily-adhkar';
                  }}
                >
                  Daily sets
                </button>
                <button
                  type="button"
                  data-testid="pillar-tab-istighfar"
                  aria-pressed={activePillarTab === 'istighfar'}
                  onClick={() => {
                    setActivePillarTab('istighfar');
                    if (typeof window !== 'undefined') window.location.hash = '#istighfar-10k';
                  }}
                >
                  10k Istighfār
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSoundEnabled((s) => {
                    const nextVal = !s;
                    if (nextVal) playCheck();
                    return nextVal;
                  });
                }}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
                className="z-chip cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('notifications')}
                aria-label="Notification Reminders"
                className="z-chip cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reminders</span>
              </button>

              {authLoading ? (
                <div className="h-9 w-24 animate-pulse rounded-full bg-sunken shrink-0" />
              ) : user ? (
                <UserMenu
                  user={user}
                  dark={dark}
                  syncStatus={syncStatus}
                  onManualSync={manualSync}
                  lastSyncedAt={lastSyncedAt}
                  onSignOut={async () => {
                    await signOut();
                    showToast('Signed out.');
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveModal('auth')}
                  className="z-pill z-pill-primary h-9 px-4 text-[13px]"
                >
                  Sync
                </button>
              )}
            </div>
          </header>

          {activePillarTab === 'istighfar' ? (
            <div className="pb-6">
              <Istighfar10kCard dark={dark} soundEnabled={soundEnabled} />
            </div>
          ) : (
            <div className="space-y-5" id="daily-adhkar">
              {/* 3×2 Category Set Tiles matching 04-adhkar mockup */}
              <section
                aria-label="Adhkār sets"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
              >
                {setSummaries.map((setItem) => {
                  const completed = setItem.done === setItem.total && setItem.total > 0;
                  return (
                    <button
                      key={setItem.id}
                      type="button"
                      onClick={() => handleStartFocusFlow(undefined, setItem.items)}
                      className="z-tile p-5 text-left flex flex-col justify-between gap-4 hover:border-cobalt transition-colors cursor-pointer"
                    >
                      <div className="space-y-3">
                        <KhatamStar state={setItem.star} size={28} />
                        <div>
                          <h2 className="font-display text-[20px] font-bold text-ink leading-snug">
                            {setItem.title}
                          </h2>
                          <p className="mt-1 text-[13px] text-ink-2">
                            {setItem.items.length} {setItem.items.length === 1 ? 'reading' : 'readings'} · {setItem.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="z-bar flex-1">
                          <span
                            suppressHydrationWarning
                            style={{
                              width: `${setItem.pct}%`,
                              background: completed ? 'var(--mint)' : 'var(--cobalt)',
                            }}
                          />
                        </div>
                        <span suppressHydrationWarning className="text-[12px] font-semibold text-ink-2 tabular-nums">
                          {setItem.done}/{setItem.total}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </section>

              {/* Bottom "Your own du‘ā’" tile matching 04-adhkar mockup */}
              <section className="z-tile p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <KhatamStar state="next" size={28} />
                  <div>
                    <h2 className="font-display text-[17px] font-bold text-ink">
                      Your own du‘ā’
                    </h2>
                    <p className="text-[13px] text-ink-2 mt-0.5">
                      Add a du‘ā’ you want to keep reading, with its meaning.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveModal('addDua')}
                    className="z-pill z-pill-outline h-10 px-4 text-[13px]"
                  >
                    Add a du‘ā’
                  </button>
                  <Link href="/adhkar/library" className="z-pill z-pill-primary h-10 px-4 text-[13px]">
                    Open the library
                  </Link>
                </div>
              </section>

              {/* Individual Readings & Companion Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-2">
                <section className="lg:col-span-8 min-w-0 space-y-4" aria-label="Daily readings">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[20px] font-bold text-ink">
                        All daily readings
                      </h2>
                      <p suppressHydrationWarning className="text-[13px] text-ink-2">
                        {done} of {total} completed today · {pending} remaining
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {nextPrayerInfo && (
                        <Link href="/salah" className="z-chip no-underline hover:border-cobalt">
                          <Clock3 className="h-3.5 w-3.5 text-cobalt" />
                          <span>{nextPrayerInfo.name} · {nextPrayerInfo.timeStr}</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleReset}
                        className="z-pill z-pill-ghost h-8 px-3 text-[12px]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  {/* Search & Filter Strip */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="relative min-w-[14rem] flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                      <input
                        type="text"
                        placeholder="Search readings by title, meaning or Arabic…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search remembrances"
                        className="h-10 w-full rounded-full border border-hairline bg-tile pl-10 pr-9 text-[13px] text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </label>

                    <button
                      type="button"
                      onClick={() => setPriOnly((p) => !p)}
                      aria-pressed={priOnly}
                      className="z-chip cursor-pointer"
                    >
                      <Star className={`h-3.5 w-3.5 ${priOnly ? 'fill-current text-saffron' : ''}`} />
                      <span>Essential</span>
                    </button>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {CATS.map(({ key, label }: CatEntry) => {
                      const active = filter === key;
                      const count = catCount(key);
                      if (count === 0 && key !== 'all') return null;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFilter(key)}
                          aria-pressed={active}
                          className="z-chip shrink-0 cursor-pointer"
                        >
                          <span>{label}</span>
                          <span className="tabular-nums opacity-75">
                            {catDone(key)}/{count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {filtered.length === 0 ? (
                    <div className="z-tile p-10 text-center space-y-2">
                      <Heart className="mx-auto h-7 w-7 text-ink-3" />
                      <h3 className="font-display text-[17px] font-bold text-ink">
                        No matching readings
                      </h3>
                      <p className="text-[13px] text-ink-2">
                        Try searching with another word or clear your filters.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setFilter('all');
                          setPriOnly(false);
                        }}
                        className="z-pill z-pill-primary mt-2 h-9 px-4 text-[13px]"
                      >
                        Clear filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {filtered.map((d: Dua) => (
                        <DuaCard
                          key={d.id}
                          dua={d}
                          checked={!!checked[d.id]}
                          onToggle={toggle}
                          onDelete={d.custom ? handleDeleteDua : undefined}
                          onOpenFocus={() => handleStartFocusFlow(d)}
                          dark={dark}
                          soundEnabled={soundEnabled}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Right Companion Column */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20" aria-label="Daily progress summary">
                  <section className="z-tile p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-[17px] font-bold text-ink">Today&apos;s devotion</h3>
                      <span suppressHydrationWarning className="text-[14px] font-bold text-cobalt tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="z-bar">
                      <span
                        suppressHydrationWarning
                        style={{
                          width: `${pct}%`,
                          background: pct === 100 ? 'var(--mint)' : 'var(--cobalt)',
                        }}
                      />
                    </div>
                    <p suppressHydrationWarning className="text-[13px] text-ink-2">
                      {done === total && total > 0
                        ? 'All daily readings complete. BārakAllāhu fīk.'
                        : `${done} of ${total} finished · ${streak.current}d steady`}
                    </p>
                  </section>

                  <WeeklyHistory dark={dark} total={total} streakBest={streak.best} />
                  <DailyTodoWidget />

                  <div className="z-tile overflow-hidden p-0">
                    <button
                      type="button"
                      onClick={() => setShowHeatmap((v) => !v)}
                      aria-expanded={showHeatmap}
                      className="flex min-h-12 w-full items-center justify-between px-5 text-[13px] font-bold text-ink hover:bg-cobalt-soft/40 cursor-pointer"
                    >
                      <span>{showHeatmap ? 'Hide 365-day map' : '365-day consistency map'}</span>
                      <span className="text-cobalt font-bold">{showHeatmap ? '−' : '+'}</span>
                    </button>
                    {showHeatmap && (
                      <div className="p-4 border-t border-hairline">
                        <StreakHeatmap dark={dark} total={total} />
                      </div>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}
