'use client';

import Link from 'next/link';
import {
  Bell,
  BookOpen,
  CircleDot,
  Clock3,
  Coffee,
  Compass,
  HeartHandshake,
  Headphones,
  Landmark,
  LineChart,
  MoonStar,
  Plus,
  RotateCcw,
  Search,
  Heart,
  Play,
  Star,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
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
  { key: 'quran', label: "Qur'ān" },
  { key: 'athkar', label: 'Athkār' },
  { key: 'dua', label: "Du'ā" },
  { key: 'custom', label: 'Custom' },
];

const CELESTIAL_PHASES = [
  { id: 'fajr', periodId: 'morning', label: 'Dawn & Morning', icon: '🌅', filterTarget: 'athkar', hours: 'Fajr to Midday' },
  { id: 'duha', periodId: 'midday', label: 'Midday Renewal', icon: '☀️', filterTarget: 'all', hours: 'Dhuhr Window' },
  { id: 'asr', periodId: 'evening', label: 'Evening Adhkār', icon: '🌤️', filterTarget: 'athkar', hours: '‘Asr to Maghrib' },
  { id: 'night', periodId: 'evening', label: 'Sleep & Night', icon: '🌙', filterTarget: 'athkar', hours: 'Night Routine' },
  { id: 'tahajjud', periodId: 'tahajjud', label: 'Tahajjud Sanctuary', icon: '🌌', filterTarget: 'all', hours: 'Third of Night' },
] as const;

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
        desc: 'The third of the night: a sacred time when supplications find immediate answer.',
        cta: 'Begin Night Adhkār',
        filterTarget: 'all',
        gradient: dark
          ? 'from-[#0d1310] via-[#131d18] to-[#0a0f0d]'
          : 'from-[#063327] via-[#084534] to-[#0a4e3c]',
      };
    }
    if (hour < 12) {
      return {
        period: 'morning',
        arabic: 'صَبَاحُ الخَيْرِ وَالبَرَكَة',
        title: 'Morning of Grace & Barakah',
        desc: 'Begin your day with authentic morning protection, gratitude, and tranquil presence.',
        cta: 'Start Morning Adhkār',
        filterTarget: 'athkar',
        gradient: dark
          ? 'from-[#0e1713] via-[#16231c] to-[#0b110e]'
          : 'from-[#064e3b] via-[#065f46] to-[#0d6e53]',
      };
    }
    if (hour < 17) {
      return {
        period: 'midday',
        arabic: 'سَكِينَةُ الظَّهِيرَة',
        title: 'Midday Calm & Focus',
        desc: 'Pause amidst daily routines to re-center your heart on what truly matters.',
        cta: 'Continue Daily Adhkār',
        filterTarget: 'all',
        gradient: dark
          ? 'from-[#0f1713] via-[#15241d] to-[#0b120f]'
          : 'from-[#075340] via-[#09664f] to-[#085a46]',
      };
    }
    if (hour < 21) {
      return {
        period: 'evening',
        arabic: 'مَسَاءُ الحِمَايَةِ وَالأَمَان',
        title: 'Evening Protection & Peace',
        desc: 'Wind down your day with the evening fortress athkār and authentic prophetic supplications.',
        cta: 'Start Evening Adhkār',
        filterTarget: 'athkar',
        gradient: dark
          ? 'from-[#111614] via-[#18211b] to-[#0c100e]'
          : 'from-[#084c3b] via-[#0d5945] to-[#126852]',
      };
    }
    return {
      period: 'night',
      arabic: 'لَيْلَةٌ مُبَارَكَة',
      title: 'Night of Peace & Gratitude',
      desc: 'Reflect upon the day’s blessings and entrust your night and sleep to the Almighty.',
      cta: 'Read Bedtime Du‘ās',
      filterTarget: 'athkar',
      gradient: dark
        ? 'from-[#0c100e] via-[#111714] to-[#080c0a]'
        : 'from-[#063b2d] via-[#074b3a] to-[#063327]',
    };
  }, [dark]);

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

  const bg = 'min-h-screen bg-canvas text-ink antialiased selection:bg-primary/20';

  return (
    <div className={bg}>
      <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((value) => !value)}>
        <PWAProvider dark={dark} />

        {/* Toast */}
        {toast !== null && (
          <div
            className="animate-fade-in fixed left-1/2 top-6 z-[9999] -translate-x-1/2 rounded-[14px] border border-cobalt bg-cobalt px-5 py-2.5 text-[14px] font-medium text-on-cobalt"
            style={{ boxShadow: 'var(--shadow-dialog)' }}
          >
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

        <div className="mx-auto w-full max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-5)] md:py-[var(--space-6)]">
          {/* Jumu'ah Mode Banner (Active on Fridays or preview) */}
          <JumuahBanner dark={dark} />

          {/* ── Top Context Bar ── */}
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div suppressHydrationWarning className="z-chip">
                <KhatamStar state="next" size={14} />
                <span suppressHydrationWarning>{getHijriDate()}</span>
                <span aria-hidden="true">·</span>
                <span suppressHydrationWarning>{getGregorianDate()}</span>
              </div>

              {nextPrayerInfo && (
                <Link
                  href="/salah"
                  className="z-chip no-underline hover:border-cobalt"
                >
                  <Clock3 className="h-3.5 w-3.5 text-cobalt" strokeWidth={2} aria-hidden="true" />
                  <span>
                    {nextPrayerInfo.name} at {nextPrayerInfo.timeStr}
                  </span>
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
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
                title={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
                aria-label={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
                className="z-chip cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('notifications')}
                title="Notification Reminders"
                aria-label="Notification Reminders"
                className="z-chip cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span className="hidden sm:inline">Reminders</span>
              </button>

              {authLoading ? (
                <div className="h-9 w-24 animate-pulse rounded-[14px] bg-bg-sunken shrink-0" />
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
                  className="z-btn z-btn--primary !min-h-[38px] !px-4 text-[13px] shrink-0"
                >
                  Sync / Login
                </button>
              )}
            </div>
          </div>

          {/* ── Zellige Adhkār Today Hero Tile ── */}
          <div className="mb-6">
            <section
              className="z-pattern-soft rounded-[22px] md:rounded-[28px] p-[var(--space-6)] md:p-[var(--space-8)] text-white"
              aria-label="Daily Remembrance Sanctuary"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-pill bg-white/15 px-3 py-1 text-[13px] font-medium text-white">
                    <KhatamStar state="brand" size={14} />
                    <span>{timeGreeting.title}</span>
                  </div>

                  <h1 className="font-display text-[32px] sm:text-[40px] leading-[1.1] font-semibold tracking-tight text-white m-0">
                    Make room for what matters.
                  </h1>

                  <p
                    className="arabic-dhikr text-white/95 m-0 !text-[24px] sm:!text-[28px]"
                    dir="rtl"
                    lang="ar"
                    translate="no"
                  >
                    أَذْكَار يَوْمِيَّة · {timeGreeting.arabic}
                  </p>

                  <p className="body text-white/85 max-w-xl m-0">
                    {done === total && total > 0
                      ? 'All daily remembrances completed today. Take each sacred moment with presence.'
                      : done > 0
                        ? `${done} of ${total} remembrances completed today.`
                        : timeGreeting.desc}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleStartFocusFlow()}
                      className="z-btn z-btn--saffron"
                      title="Enter full-screen focused recitation sanctuary"
                    >
                      <Play className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span>Start Khushū‘ Flow</span>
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
                      className="z-btn bg-white/15 text-white hover:bg-white/25"
                    >
                      <span>
                        {done === total && total > 0 ? 'Review Adhkār' : timeGreeting.cta}
                      </span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Calm Progress Tile inside Hero */}
                <div className="z-tile bg-bg-tile text-ink shrink-0 md:w-64 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="z-label">Today&apos;s readings</span>
                    <KhatamStar state={pct === 100 ? 'qibla' : 'next'} size={20} />
                  </div>
                  <div suppressHydrationWarning className="font-display text-[36px] leading-none font-semibold text-ink z-num">
                    {done} of {total}
                  </div>
                  <div className="z-bar">
                    <i
                      suppressHydrationWarning
                      style={{
                        width: `${pct}%`,
                        background: pct === 100 ? 'var(--mint)' : 'var(--cobalt)',
                      }}
                    />
                  </div>
                  <div className="text-[13px] text-ink-subtle z-num" suppressHydrationWarning>
                    {pct}% completed · {streak.current} day steady
                  </div>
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
                star: 'prayed' as const,
                title: 'Daily Adhkār',
                desc: `${done} of ${total} finished`,
                active: activePillarTab === 'daily',
                onClick: () => setActivePillarTab('daily'),
              },
              {
                id: 'istighfar',
                href: '#istighfar-10k',
                star: 'next' as const,
                title: '10k Istighfār',
                desc: 'Repentance & Rizq',
                active: activePillarTab === 'istighfar',
                onClick: () => setActivePillarTab('istighfar'),
              },
              {
                id: 'salah',
                href: '/salah',
                star: 'qibla' as const,
                title: 'Ṣalāh Times',
                desc: nextPrayerInfo ? `${nextPrayerInfo.name} at ${nextPrayerInfo.timeStr}` : 'Prayer schedule',
                active: false,
              },
              {
                id: 'quran',
                href: '/quran',
                star: 'later' as const,
                title: 'Noble Qur’an',
                desc: 'Read & listen',
                active: false,
              },
              {
                id: 'tasbeeh',
                href: '/tasbeeh',
                star: 'prayed' as const,
                title: 'Tasbīḥ Counter',
                desc: 'Count on the star',
                active: false,
              },
            ].map((pillar) => {
              const isHash = pillar.href.startsWith('#');
              const cardClass = `z-tile !p-[var(--space-4)] flex items-center gap-3 no-underline text-left w-full cursor-pointer transition-colors ${
                pillar.active
                  ? 'z-tile--cobalt'
                  : 'hover:border-line-strong'
              }`;

              const content = (
                <>
                  <KhatamStar
                    state={pillar.active ? 'next' : pillar.star}
                    size={26}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`truncate font-display text-[17px] leading-[1.2] font-semibold ${
                        pillar.active ? 'text-[var(--on-cobalt)]' : 'text-ink'
                      }`}
                    >
                      {pillar.title}
                    </div>
                    <div
                      className={`truncate text-[13px] mt-0.5 ${
                        pillar.active ? 'text-[var(--on-cobalt)]/85' : 'text-ink-subtle'
                      }`}
                    >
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
                <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 scroll-reveal">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--app-ink)] scroll-reveal-text">
                    Daily Remembrances
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 scroll-reveal-text scroll-delay-1">
                    Authentic athkār and prophetic supplications for daily barakah
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span
                    suppressHydrationWarning
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300"
                  >
                    <span>{done} of {total} Completed</span>
                  </span>

                  <button
                    type="button"
                    onClick={handleReset}
                    title="Reset today's checks"
                    className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-stone-200 dark:border-white/10 px-2 text-[11px] font-semibold text-stone-500 hover:text-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Toolbar: Search, Filters & Actions */}
              <div className="mb-5 space-y-3">
                {/* Search Bar + Priority + Add Dua */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="relative min-w-[14rem] flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      placeholder="Search remembrances by title, meaning or Arabic..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      aria-label="Search remembrances"
                      className="h-10 w-full rounded-[4px] border border-border bg-surface pl-10 pr-9 text-xs text-ink placeholder-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-xs"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </label>

                  <button
                    type="button"
                    onClick={() => setPriOnly((p) => !p)}
                    aria-pressed={priOnly}
                    className={`tap-bounce inline-flex h-10 items-center gap-1.5 rounded-[4px] border px-3 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      priOnly
                        ? 'border-link/50 bg-link-light text-link shadow-xs'
                        : 'border-border bg-surface text-muted hover:text-ink shadow-xs'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 shrink-0 ${priOnly ? 'fill-current text-amber-500' : 'text-stone-400'}`}
                      aria-hidden="true"
                    />
                    <span>Priority</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveModal('addDua')}
                    className="tap-bounce inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-primary/30 bg-primary-light px-3.5 text-xs font-bold text-primary transition hover:bg-primary/20 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Add Custom</span>
                  </button>
                </div>

                {/* Category Filter Chips */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {CATS.map(({ key, label }: CatEntry) => {
                    const active = filter === key;
                    const count = catCount(key);
                    if (count === 0 && key !== 'all') return null;
                    return (
                      <button
                        key={key}
                        onClick={() => setFilter(key)}
                        aria-pressed={active}
                        className={`tap-bounce inline-flex min-h-8 shrink-0 items-center gap-2 rounded-[4px] px-3 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-primary text-white shadow-xs'
                            : 'border border-border bg-surface text-muted hover:text-ink shadow-xs'
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`rounded-[2px] px-1.5 py-0.2 text-[10px] tabular-nums font-mono ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-black/5 dark:bg-white/10 text-muted'
                          }`}
                        >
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
                  <div className="col-span-full rounded-3xl border border-dashed border-stone-300 dark:border-white/10 p-12 text-center">
                    <Heart className="mx-auto h-8 w-8 text-stone-400" />
                    <h3 className="mt-2 text-sm font-bold text-[var(--app-ink)]">
                      No remembrances found
                    </h3>
                    <p className="mt-1 text-xs text-stone-500">
                      Try searching with a different term or clear your active filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setFilter('all');
                        setPriOnly(false);
                      }}
                      className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover"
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
              className="grid min-w-0 content-start gap-4 min-[1100px]:sticky min-[1100px]:top-24 scroll-reveal scroll-delay-1"
              aria-label="Your Spiritual Companion"
            >
              {/* 4 Stat Cards in 2x2 Grid */}
              <div suppressHydrationWarning className="grid grid-cols-2 gap-2.5">
                <StatCard label="Total" value={total} accent="green" dark={dark} />
                <StatCard label="Done" value={done} accent="green" dark={dark} />
                <StatCard
                  label="Pending"
                  value={pending}
                  accent={pending > 0 ? 'amber' : 'green'}
                  dark={dark}
                />
                <StatCard
                  label="Streak"
                  value={`${streak.current}d`}
                  accent="gold"
                  dark={dark}
                />
              </div>

              {/* Today's Progress Card */}
              <section
                className="rounded-3xl border border-border bg-surface/90 backdrop-blur-md p-5 shadow-xs transition-all"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--app-ink)]">Today&apos;s Devotion Goal</span>
                  <span
                    suppressHydrationWarning
                    className="font-mono text-sm text-emerald-700 dark:text-emerald-300 font-extrabold"
                  >
                    {pct}%
                  </span>
                </div>
                <div className="my-3">
                  <ProgressBar pct={pct} dark={dark} />
                </div>
                {/* Milestone indicators */}
                <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono mb-2">
                  <span>Start</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span className={pct === 100 ? 'text-amber-500 font-bold' : ''}>100%</span>
                </div>
                <p
                  suppressHydrationWarning
                  className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed"
                >
                  {done === total && total > 0
                    ? '✨ All daily duas finished. BarakAllahu feek!'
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
              <div
                className="overflow-hidden rounded-3xl border border-border bg-surface/90 shadow-xs transition-all"
              >
                <button
                  type="button"
                  onClick={() => setShowHeatmap((v) => !v)}
                  aria-expanded={showHeatmap}
                  className="flex min-h-12 w-full items-center justify-between px-4 text-xs font-bold text-[var(--app-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <span>{showHeatmap ? 'Hide 365-Day Activity Map' : 'View 365-Day Activity Map'}</span>
                  <span
                    className="grid h-6 w-6 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold"
                    aria-hidden="true"
                  >
                    {showHeatmap ? '−' : '+'}
                  </span>
                </button>
                {showHeatmap && (
                  <div className="p-3 border-t border-[var(--app-line)]">
                    <StreakHeatmap dark={dark} total={total} />
                  </div>
                )}
              </div>
            </aside>
          </div>
          )}

          {/* ── Footer ── */}
          <footer className="mt-16 border-t border-border pt-8 pb-12 text-center scroll-reveal">
            <p
              className="font-arabic text-2xl text-primary/85"
              dir="rtl"
              lang="ar"
              translate="no"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <p className="mt-3 text-xs uppercase tracking-widest text-muted">
              {user
                ? `${
                    syncStatus === 'synced'
                      ? 'All changes synced with your account'
                      : syncStatus === 'syncing'
                        ? 'Syncing changes…'
                        : syncStatus === 'offline'
                          ? 'Saved locally · Waiting for connection'
                          : 'Sync retry in progress'
                  } · ${user.email} · v2.4.6`
                : 'Progress saved securely in your browser · v2.4.6'}
            </p>

            {/* Support & Reviews Badges */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          

              <a
                href="https://buymeacoffee.com/nazrulislambhat"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Support Dhikrly"
                className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-[#FFDD00] px-3 py-2 text-xs font-black text-amber-950 no-underline shadow-sm transition-all hover:scale-105 hover:bg-[#ffe234] active:scale-95"
              >
                <Coffee className="h-4 w-4 text-amber-900" />
                <span>Support Dhikrly</span>
              </a>
            </div>

            {/* Navigation Links */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-muted">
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
                Tech Stack & APIs
              </Link>
              <Link href="/contact" className="transition-colors hover:text-ink">
                Contact
              </Link>
            </div>

            <p className="mt-4 text-xs text-muted">
              © {new Date().getFullYear()} Dhikrly — Made for the Ummah
            </p>
          </footer>
        </div>
      </AppShell>
    </div>
  );
}
