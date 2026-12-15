'use client';

import Link from 'next/link';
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
  CloseOutlineIcon,
  PlusOutlineIcon,
  SearchOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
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
import ProgressBar from '@/components/ProgressBar';
import StatCard from '@/components/StatCard';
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
  { key: 'quran', label: 'Qur’ān' },
  { key: 'athkar', label: 'Athkār' },
  { key: 'dua', label: 'Du’ā' },
  { key: 'custom', label: 'Custom' },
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
    const onHashChange = () => syncPillarTab();
    queueMicrotask(syncPillarTab);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  /* ── Custom duas ── */
  const [customDuas, setCustomDuas] = useState<Dua[]>([]);
  const allDuas = useMemo<Dua[]>(
    () => [...BASE_DUAS, ...customDuas],
    [customDuas],
  );

  const { toast, showToast } = useToast();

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
  const [showHeatmap, setShowHeatmap] = useState(false);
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
        arabic: 'قِيَامُ اللَّيْلِ وَالسَّكِينَة',
        title: 'Night of Intimacy & Tahajjud',
        desc: 'The third of the night: a quiet hour when supplications find answer.',
        cta: 'Begin Night Adhkār',
        filterTarget: 'all',
      };
    }
    if (hour < 12) {
      return {
        period: 'morning',
        arabic: 'صَبَاحُ الخَيْرِ وَالبَرَكَة',
        title: 'Morning of Grace & Barakah',
        desc: 'Begin the day with morning protection, gratitude, and quiet presence.',
        cta: 'Start Morning Adhkār',
        filterTarget: 'athkar',
      };
    }
    if (hour < 17) {
      return {
        period: 'midday',
        arabic: 'سَكِينَةُ الظَّهِيرَة',
        title: 'Midday Calm & Focus',
        desc: 'Pause amidst daily routines to re-center your heart.',
        cta: 'Continue Daily Adhkār',
        filterTarget: 'all',
      };
    }
    if (hour < 21) {
      return {
        period: 'evening',
        arabic: 'مَسَاءُ الحِمَايَةِ وَالأَمَان',
        title: 'Evening Protection & Peace',
        desc: 'Wind down the day with evening athkār and prophetic supplications.',
        cta: 'Start Evening Adhkār',
        filterTarget: 'athkar',
      };
    }
    return {
      period: 'night',
      arabic: 'لَيْلَةٌ مُبَارَكَة',
      title: 'Night of Peace & Gratitude',
      desc: 'Reflect upon the day’s blessings and entrust your night to the Almighty.',
      cta: 'Read Bedtime Du‘ās',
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

  const bg = 'min-h-screen bg-bg text-ink antialiased';

  return (
    <div className={bg}>
      <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((value) => !value)}>
        <PWAProvider dark={dark} />

        {/* Toast */}
        {toast !== null && (
          <div className="fixed left-1/2 top-6 z-[9999] -translate-x-1/2 border border-malachite bg-bg-raised px-5 py-2.5 text-xs font-medium text-ink shadow-overlay">
            {toast}
          </div>
        )}

        {/* Modals */}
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

        {/* Khushū‘ Focus Flow Recitation Modal */}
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

        <div className="mx-auto w-[min(calc(100%-2rem),1200px)] px-2 py-5 sm:py-7 lg:px-4">
          {/* Jumu'ah Mode Banner (Active on Fridays or preview) */}
          <JumuahBanner dark={dark} />

          {/* ── Top Context Bar ── */}
          <div className="mb-6 flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
            {/* Left: Date & Next Prayer */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                suppressHydrationWarning
                className="inline-flex min-h-[36px] items-center gap-2 border border-line bg-bg-raised px-3.5 py-1 text-xs text-ink-2 whitespace-nowrap"
              >
                <span suppressHydrationWarning className="font-medium text-ink">
                  {getHijriDate()}
                </span>
                <span className="text-ink-4">·</span>
                <span suppressHydrationWarning className="font-mono text-[11px] text-ink-3">
                  {getGregorianDate()}
                </span>
              </div>

              {nextPrayerInfo && (
                <Link
                  href="/salah"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-2 border border-line bg-bg-raised px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-lapis no-underline whitespace-nowrap transition-colors hover:border-line-strong"
                >
                  <span>Next: {nextPrayerInfo.name} · {nextPrayerInfo.timeStr}</span>
                </Link>
              )}
            </div>

            {/* Right: Quick Controls (Sound, Reminders, Library, Auth/Sync) */}
            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              <Link
                href="/adhkar/library"
                className="pk-btn min-h-[38px] px-3 text-xs no-underline whitespace-nowrap"
              >
                Library
              </Link>

              <button
                type="button"
                onClick={() => {
                  setSoundEnabled((s) => {
                    const nextVal = !s;
                    if (nextVal) playCheck();
                    return nextVal;
                  });
                }}
                title={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
                aria-label={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border px-3 text-xs whitespace-nowrap transition-colors ${
                  soundEnabled
                    ? 'border-malachite bg-malachite-wash text-ink'
                    : 'border-line bg-bg-raised text-ink-3'
                }`}
              >
                <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('notifications')}
                title="Notification Reminders"
                aria-label="Notification Reminders"
                className="pk-btn min-h-[38px] px-3 text-xs whitespace-nowrap"
              >
                Reminders
              </button>

              {authLoading ? (
                <div className="h-[38px] w-24 shrink-0 border border-line bg-bg-sunken" />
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
                  className="pk-btn pk-btn--primary min-h-[38px] shrink-0 px-3.5 text-xs whitespace-nowrap"
                >
                  Sync / Sign In
                </button>
              )}
            </div>
          </div>

          {/* ── Sanctuary Header Frame ── */}
          <div className="mb-8">
            <section
              className="pk-frame pk-frame--raised relative bg-bg-raised p-6 sm:p-8"
              aria-label="Daily Remembrance Sanctuary"
            >
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                {/* Left: Headline & Actions */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                      {timeGreeting.title}
                    </span>
                  </div>

                  <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl lg:text-5xl">
                    Make room for what matters.
                  </h1>

                  <p
                    className="mt-2 font-arabic text-xl leading-[1.9] text-lapis sm:text-2xl"
                    dir="rtl"
                    lang="ar"
                    translate="no"
                  >
                    أَذْكَار يَوْمِيَّة · {timeGreeting.arabic}
                  </p>

                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-ink-3 sm:text-sm">
                    {done === total && total > 0
                      ? 'Alḥamdulillāh — all daily remembrances completed today.'
                      : done > 0
                        ? `${done} of ${total} remembrances completed. Steadiness over speed.`
                        : timeGreeting.desc}
                  </p>

                  {/* Primary & Secondary Actions */}
                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleStartFocusFlow()}
                      className="pk-btn pk-btn--primary min-h-[44px] px-5 text-xs whitespace-nowrap"
                      title="Enter focused recitation sanctuary"
                    >
                      Start Khushū‘ Flow
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (timeGreeting.filterTarget && timeGreeting.filterTarget !== 'all') {
                          setFilter(timeGreeting.filterTarget);
                        }
                        const el = document.getElementById('daily-adhkar');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="pk-btn min-h-[44px] px-4 text-xs whitespace-nowrap"
                    >
                      {done === total && total > 0 ? 'Review Adhkār' : timeGreeting.cta}
                    </button>
                  </div>
                </div>

                {/* Right: Completion Summary Frame */}
                <div className="shrink-0 border border-line bg-bg p-5 text-center sm:min-w-[200px]">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                    {pct === 100 ? 'Completed' : 'Today'}
                  </span>
                  <strong
                    suppressHydrationWarning
                    className="mt-1 block font-display text-4xl font-medium tabular-nums text-lapis"
                  >
                    {pct}%
                  </strong>
                  <div className="mt-3 h-1.5 w-full border border-line bg-bg-sunken">
                    <div
                      suppressHydrationWarning
                      className={`h-full transition-all duration-500 ${
                        pct === 100 ? 'bg-malachite' : 'bg-lapis'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p suppressHydrationWarning className="mt-2 font-mono text-[11px] tabular-nums text-ink-3">
                    {done} / {total} Done · {streak.current}d Streak
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* ── Daily Spiritual Pillars Hub ── */}
          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              {
                id: 'daily',
                href: '#daily-adhkar',
                title: 'Daily Adhkār',
                desc: `${done} of ${total} finished`,
                active: activePillarTab === 'daily',
                onClick: () => setActivePillarTab('daily'),
              },
              {
                id: 'istighfar',
                href: '#istighfar-10k',
                title: '10k Istighfār',
                desc: 'Repentance & Rizq',
                active: activePillarTab === 'istighfar',
                onClick: () => setActivePillarTab('istighfar'),
              },
              {
                id: 'salah',
                href: '/salah',
                title: 'Ṣalāh Times',
                desc: nextPrayerInfo ? `Next: ${nextPrayerInfo.name} ${nextPrayerInfo.timeStr}` : 'Prayer schedule',
                active: false,
              },
              {
                id: 'quran',
                href: '/quran',
                title: 'Noble Qur’an',
                desc: '114 Surahs',
                active: false,
              },
              {
                id: 'tasbeeh',
                href: '/tasbeeh',
                title: 'Tasbīḥ Counter',
                desc: 'Digital subḥah',
                active: false,
              },
            ].map((pillar) => {
              const isHash = pillar.href.startsWith('#');
              const cardClass = `flex min-h-[56px] w-full items-center gap-3 border p-3.5 text-left no-underline transition-colors ${
                pillar.active
                  ? 'border-carnelian bg-carnelian-wash text-carnelian'
                  : 'border-line bg-bg-raised text-ink hover:border-line-strong'
              }`;

              const content = (
                <>
                  <InlayFlower
                    size={18}
                    stroke={pillar.active ? 'var(--carnelian)' : 'var(--lapis)'}
                    center="var(--jasper)"
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium leading-tight">{pillar.title}</div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-ink-3">
                      {pillar.desc}
                    </div>
                  </div>
                </>
              );

              if (isHash) {
                return (
                  <button
                    key={pillar.title}
                    type="button"
                    onClick={() => {
                      pillar.onClick?.();
                      if (typeof window !== 'undefined') {
                        window.location.hash = pillar.href;
                      }
                    }}
                    data-testid={pillar.id ? `pillar-tab-${pillar.id}` : undefined}
                    className={cardClass}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <Link
                  key={pillar.title}
                  href={pillar.href}
                  onClick={pillar.onClick}
                  data-testid={pillar.id ? `pillar-tab-${pillar.id}` : undefined}
                  className={cardClass}
                >
                  {content}
                </Link>
              );
            })}
          </div>

          {/* ── Main View: 10,000 Istighfār Sanctuary OR Daily Remembrances ── */}
          {activePillarTab === 'istighfar' ? (
            <div className="mb-8">
              <Istighfar10kCard dark={dark} soundEnabled={soundEnabled} />
            </div>
          ) : (
            <div className="grid gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_20rem] min-[1100px]:items-start">
              {/* Left: Remembrances Collection */}
              <section
                className="min-w-0"
                id="daily-adhkar"
                aria-label="Daily Remembrances Collection"
              >
                {/* Collection Header */}
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
                      Daily Remembrances
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-3">
                      Authentic athkār and prophetic supplications for daily barakah
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span suppressHydrationWarning className="pk-badge pk-badge--malachite">
                      {done} of {total} Completed
                    </span>

                    <button
                      type="button"
                      onClick={handleReset}
                      title="Reset today’s checks"
                      className="min-h-[36px] shrink-0 border border-line bg-bg-raised px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 transition-colors hover:border-carnelian hover:text-carnelian whitespace-nowrap"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Toolbar: Search, Filters & Actions */}
                <div className="mb-5 space-y-3">
                  {/* Search Bar + Priority + Add Dua */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="relative min-w-[14rem] flex-1">
                      <SearchOutlineIcon
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Search remembrances by title, meaning or Arabic…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search remembrances"
                        className="pk-field__input h-11 w-full pl-10 pr-10 text-xs"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          aria-label="Clear search"
                          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-ink-3 hover:text-ink"
                        >
                          <CloseOutlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </label>

                    <button
                      type="button"
                      onClick={() => setPriOnly((p) => !p)}
                      aria-pressed={priOnly}
                      className={`inline-flex min-h-[44px] shrink-0 items-center border px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        priOnly
                          ? 'border-lapis bg-lapis-wash text-lapis'
                          : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <span>Essential</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveModal('addDua')}
                      className="pk-btn pk-btn--primary min-h-[44px] shrink-0 gap-1.5 px-4 text-xs whitespace-nowrap"
                    >
                      <PlusOutlineIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Add Custom</span>
                    </button>
                  </div>

                  {/* Category Filter Tabs */}
                  <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1">
                    {CATS.map(({ key, label }: CatEntry) => {
                      const active = filter === key;
                      const count = catCount(key);
                      if (count === 0 && key !== 'all') return null;
                      return (
                        <button
                          key={key}
                          onClick={() => setFilter(key)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 border px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                            active
                              ? 'border-carnelian bg-carnelian-wash text-carnelian'
                              : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          <span>{label}</span>
                          <span className="font-mono text-[10px] tabular-nums opacity-80">
                            {catDone(key)}/{count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dua Cards Grid */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {filtered.length === 0 && (
                    <div className="col-span-full border border-dashed border-line-strong bg-bg-raised p-12 text-center">
                      <InlayFlower
                        size={28}
                        stroke="var(--ink-3)"
                        center="var(--jasper)"
                        className="mx-auto"
                      />
                      <h3 className="mt-3 font-display text-lg font-medium text-ink">
                        No remembrances found
                      </h3>
                      <p className="mt-1 text-xs text-ink-3">
                        Try searching with a different term or clear your active filters.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setFilter('all');
                          setPriOnly(false);
                        }}
                        className="pk-btn pk-btn--primary mt-4 min-h-[44px] px-4 text-xs"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}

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
              </section>

              {/* Right: Companion Sidebar Rail */}
              <aside
                className="grid min-w-0 content-start gap-4 min-[1100px]:sticky min-[1100px]:top-24"
                aria-label="Your Spiritual Companion"
              >
                <div className="grid grid-cols-2 border border-line bg-bg-raised">
                  <div className="border-b border-r border-rule p-3.5">
                    <div className="pk-stat__label">Total</div>
                    <div suppressHydrationWarning className="pk-stat__value text-2xl">
                      {total}
                    </div>
                  </div>
                  <div className="border-b border-rule p-3.5">
                    <div className="pk-stat__label">Done</div>
                    <div suppressHydrationWarning className="pk-stat__value text-2xl text-malachite">
                      {done}
                    </div>
                  </div>
                  <div className="border-r border-rule p-3.5">
                    <div className="pk-stat__label">Pending</div>
                    <div suppressHydrationWarning className="pk-stat__value text-2xl text-lapis">
                      {pending}
                    </div>
                  </div>
                  <div className="p-3.5">
                    <div className="pk-stat__label">Streak</div>
                    <div suppressHydrationWarning className="pk-stat__value text-2xl text-carnelian">
                      {streak.current}d
                    </div>
                  </div>
                </div>

                {/* Today's Progress Card */}
                <section className="pk-frame bg-bg-raised p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                      Today’s Goal
                    </span>
                    <span
                      suppressHydrationWarning
                      className="font-mono text-sm font-medium text-lapis"
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="my-3">
                    <ProgressBar pct={pct} dark={dark} />
                  </div>
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-ink-3">
                    <span>Start</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span className={pct === 100 ? 'font-medium text-malachite' : ''}>100%</span>
                  </div>
                  <p suppressHydrationWarning className="text-[11px] leading-relaxed text-ink-3">
                    {done === total && total > 0
                      ? 'All daily duas finished. BarakAllahu feek.'
                      : `${done} of ${total} finished · ${pending} remaining for today`}
                  </p>
                </section>

                {/* Weekly Consistency Bar Chart */}
                <WeeklyHistory dark={dark} total={total} streakBest={streak.best} />

                {/* Daily Spiritual Checklist */}
                <div>
                  <DailyTodoWidget />
                </div>

                {/* Activity Heatmap Accordion */}
                <div className="overflow-hidden border border-line bg-bg-raised">
                  <button
                    type="button"
                    onClick={() => setShowHeatmap((v) => !v)}
                    aria-expanded={showHeatmap}
                    className="flex min-h-[48px] w-full items-center justify-between px-4 text-xs font-medium text-ink transition-colors hover:bg-bg-sunken"
                  >
                    <span>
                      {showHeatmap ? 'Hide 365-Day Activity Map' : 'View 365-Day Activity Map'}
                    </span>
                    <span className="font-mono text-sm text-lapis" aria-hidden="true">
                      {showHeatmap ? '−' : '+'}
                    </span>
                  </button>
                  {showHeatmap && (
                    <div className="border-t border-line p-3">
                      <StreakHeatmap dark={dark} total={total} />
                    </div>
                  )}
                </div>
              </aside>
            </div>
          )}

          {/* ── Footer ── */}
          <footer className="mt-14 pb-12 text-center">
            <VineDivider variant="wide" className="mb-6" />

            <p
              className="font-arabic text-2xl text-lapis"
              dir="rtl"
              lang="ar"
              translate="no"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              {user
                ? `${
                    syncStatus === 'synced'
                      ? 'All changes synced with your account'
                      : syncStatus === 'syncing'
                        ? 'Syncing changes…'
                        : syncStatus === 'offline'
                          ? 'Saved locally · Waiting for connection'
                          : 'Sync retry in progress'
                  } · ${user.email}`
                : 'Progress saved locally in your browser'}
            </p>

            {/* Support Badge */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Support Dhikrly"
                className="pk-btn min-h-[40px] px-4 text-xs no-underline"
              >
                Support Dhikrly
              </a>
            </div>

            {/* Navigation Links */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs text-ink-3">
              <Link href="/about" className="transition-colors hover:text-ink">
                About
              </Link>
              <Link href="/privacy-policy" className="transition-colors hover:text-ink">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-ink">
                Terms of Use
              </Link>
              <Link href="/tech" className="transition-colors hover:text-ink">
                Tech Stack &amp; APIs
              </Link>
              <Link href="/contact" className="transition-colors hover:text-ink">
                Contact
              </Link>
            </div>

            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
              © {new Date().getFullYear()} Dhikrly · Made for the Ummah
            </p>
          </footer>
        </div>
      </AppShell>
    </div>
  );
}
