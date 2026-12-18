'use client';

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  Bell,
  Calendar,
  ChartColumnIncreasing,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Cloud,
  Landmark,
  LocateFixed,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  Save,
} from 'lucide-react';
import { getHijriDate, getTodayKey, formatSafeDate } from '@/lib/dates';
import {
  getSalahSettings,
  saveSalahSettings,
  saveDayLog,
  getLocalMasjidsList,
  getActiveLocalMasjid,
  saveLocalMasjidsList,
  saveLocalMasjidSettings,
} from '@/lib/salahStorage';
import { markLocalEdit } from '@/lib/localEdits';
import {
  getCurrentAndNextPrayer,
  formatTimeString,
  formatTime,
} from '@/lib/prayerTimes';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { startAzanNotificationScheduler } from '@/lib/azanNotificationService';
import {
  pullLocalMasjidsFromSupabase,
  pushLocalMasjidsToSupabase,
} from '@/lib/masjidSync';
import { hasSupabaseConfig } from '@/lib/supabase';

import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { useSalahLog } from '@/hooks/useSalahLog';
import { useSalahSync } from '@/hooks/useSalahSync';
import { useAuth } from '@/hooks/useAuth';

import LocationSetup from '@/components/salah/LocationSetup';
import PrayerCard, { MasjidPrayerItem } from '@/components/salah/PrayerCard';
import LocalMasjidModal from '@/components/salah/LocalMasjidModal';
import SunnahPanel from '@/components/salah/SunnahPanel';
import TahajjudPanel from '@/components/salah/TahajjudPanel';
import NaflPanel from '@/components/salah/NaflPanel';
import InsightsDashboard from '@/components/salah/InsightsDashboard';
import SalahHeatmap from '@/components/salah/SalahHeatmap';
import MasjidFinder from '@/components/salah/MasjidFinder';
import UserMenu from '@/components/UserMenu';
import AuthModal from '@/components/AuthModal';
import { PrayerCardSkeleton } from '@/components/Skeleton';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { WeekStarGridTile } from '@/components/zellige/WeekStarGridTile';

import type {
  PrayerName,
  PrayerStatus,
  SalahLocation,
  SalahSettings,
  DayLog,
  LocalMasjidSettings,
  LocalMasjidItem,
} from '@/types/salah';
import { PRAYERS, PRAYER_LABELS, MAX_LOCAL_MASJIDS } from '@/types/salah';
import AppShell from '@/components/AppShell';
import { Tabs, TopBar } from '@/components/ui';
import JumuahBanner from '@/components/JumuahBanner';
import MakroohTimesCard from '@/components/salah/MakroohTimesCard';
import { getPrayerWindows, checkMakroohStatus } from '@/lib/makroohTimes';

type Tab = 'today' | 'insights' | 'masjid';

const emptySubscribe = () => () => {};

export default function SalahPage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );
  const [settings, setSettings] = useState<SalahSettings>(() =>
    getSalahSettings(),
  );
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLocalMasjidModal, setShowLocalMasjidModal] = useState(false);
  const [prayerFocusForModal, setPrayerFocusForModal] = useState<
    PrayerName | undefined
  >(undefined);
  const [editingMasjidIdForModal, setEditingMasjidIdForModal] = useState<
    string | undefined
  >(undefined);
  const [selectedMasjidTab, setSelectedMasjidTab] = useState<string>('all');

  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const isToday = selectedDate === today;

  const yesterdayStr = useMemo(
    () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10),
    [],
  );
  const isYesterday = selectedDate === yesterdayStr;

  const selectedDateObj = useMemo(
    () => new Date(`${selectedDate}T12:00:00`),
    [selectedDate],
  );

  const {
    log,
    setLog,
    localRevision,
    updatePrayer,
    toggleSunnah,
    updateTahajjud,
    toggleNafl,
  } = useSalahLog(selectedDate);
  const { user, loading: authLoading, signOut } = useAuth();
  const { times, loading: timesLoading } = usePrayerTimes(
    settings.location,
    settings.calcMethod,
    settings.asrMethod,
    selectedDateObj,
  );

  const goToPreviousDay = useCallback(() => {
    setSelectedDate((curr) => {
      const d = new Date(`${curr}T12:00:00`);
      d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    });
  }, []);

  const goToNextDay = useCallback(() => {
    setSelectedDate((curr) => {
      if (curr >= today) return today;
      const d = new Date(`${curr}T12:00:00`);
      d.setDate(d.getDate() + 1);
      const nextStr = d.toISOString().slice(0, 10);
      return nextStr > today ? today : nextStr;
    });
  }, [today]);

  const jumpToToday = useCallback(() => {
    setSelectedDate(today);
  }, [today]);

  const handlePullComplete = useCallback(
    (logs: DayLog[]) => {
      const activeLog = logs.find((l) => l.date === selectedDate);
      if (activeLog) setLog(activeLog);
    },
    [selectedDate, setLog],
  );

  const handleRemoteLogUpdate = useCallback(
    (remoteLog: DayLog) => {
      if (remoteLog.date === selectedDate) {
        setLog(remoteLog);
      }
    },
    [selectedDate, setLog],
  );

  const {
    status: syncStatus,
    manualSync,
    lastSyncedAt,
  } = useSalahSync({
    user,
    today: selectedDate,
    log,
    localRevision,
    onPullComplete: handlePullComplete,
    onRemoteLogUpdate: handleRemoteLogUpdate,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveAndSync = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      saveDayLog(log);

      for (const p of PRAYERS) {
        if (log.prayers[p] !== null) {
          markLocalEdit('salah', selectedDate, `prayer:${p}`);
        }
      }
      const sunnahKeys = [
        'fajrPre',
        'dhuhrPre',
        'dhuhrPost',
        'asrPre',
        'maghribPost',
        'ishaPost',
      ] as const;
      for (const s of sunnahKeys) {
        if (log.sunnah?.[s]) {
          markLocalEdit('salah', selectedDate, `sunnah:${s}`);
        }
      }

      if (user && hasSupabaseConfig && navigator.onLine) {
        await manualSync();
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
        window.dispatchEvent(new Event('dhikrly:salah-synced'));
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 2500);
    } catch (err) {
      console.error('Error saving and syncing salah log:', err);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
      }
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, log, selectedDate, user, manualSync]);

  const renderSaveButton = (
    size: 'sm' | 'md' | 'lg' = 'md',
    className = '',
  ) => {
    const isSm = size === 'sm';
    return (
      <button
        type="button"
        onClick={handleSaveAndSync}
        disabled={isSaving}
        className={`z-pill ${saveSuccess ? 'bg-mint text-cobalt-deep' : 'z-pill-primary'} ${
          isSm ? 'h-9 px-3.5 text-xs' : 'h-10 px-4 text-xs'
        } disabled:opacity-60 ${className}`}
        aria-label="Save and sync Nimaz log"
        title="Save log and update insights across Dhikrly"
      >
        {isSaving ? (
          <>
            <RefreshCw
              className="h-3.5 w-3.5 animate-spin shrink-0"
              aria-hidden="true"
            />
            <span>Saving…</span>
          </>
        ) : saveSuccess ? (
          <>
            <KhatamStar state="qibla" size={14} />
            <span>Saved</span>
          </>
        ) : (
          <>
            <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Save &amp; Sync</span>
          </>
        )}
      </button>
    );
  };

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    const currentSettings = load<{ dark: boolean; sound?: boolean }>(
      SETTINGS_KEY,
      { dark, sound: true },
    );
    save(SETTINGS_KEY, { ...currentSettings, dark });
  }, [dark]);

  useEffect(() => {
    const cleanup = startAzanNotificationScheduler(() => settings.localMasjid);
    return cleanup;
  }, [settings.localMasjid]);

  useEffect(() => {
    if (!user || !hasSupabaseConfig) return;
    let cancelled = false;
    pullLocalMasjidsFromSupabase(user.id).then((merged) => {
      if (cancelled || !merged) return;
      setSettings(getSalahSettings());
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleLocation = (loc: SalahLocation) => {
    const updated = { ...settings, location: loc };
    setSettings(updated);
    saveSalahSettings(updated);
  };

  const masjidsList = getLocalMasjidsList(settings);
  const activeMasjid = getActiveLocalMasjid(settings);

  const handleSaveLocalMasjid = (
    updatedLocalMasjid: LocalMasjidSettings | null,
  ) => {
    saveLocalMasjidSettings(updatedLocalMasjid);
    const updated = getSalahSettings();
    setSettings(updated);

    if (user?.id && hasSupabaseConfig) {
      const list = getLocalMasjidsList(updated);
      const active = getActiveLocalMasjid(updated);
      void pushLocalMasjidsToSupabase(
        user.id,
        list,
        active?.id ?? null,
        updated.deletedMasjidIds,
      );
    }
  };

  const handleSwitchActiveMasjid = (masjidId: string) => {
    const list = getLocalMasjidsList(settings);
    saveLocalMasjidsList(list, masjidId);
    const updated = getSalahSettings();
    setSettings(updated);

    if (user?.id && hasSupabaseConfig) {
      void pushLocalMasjidsToSupabase(user.id, list, masjidId);
    }
  };

  const { current, next, minutesUntilNext } =
    times && isToday
      ? getCurrentAndNextPrayer(times, now)
      : { current: null, next: 'fajr' as const, minutesUntilNext: 0 };

  const makroohStatus =
    times && isToday
      ? checkMakroohStatus(times, now, settings.asrMethod)
      : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-page text-ink">
        <AppShell
          active="salah"
          dark={dark}
          onToggleDark={() => setDark((value) => !value)}
        >
          <div className="z-content-wrap pt-5 pb-10 sm:pt-6">
            <header className="mb-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Ṣalāh
              </h1>
              <p className="mt-1 text-sm text-ink-2">
                Loading prayer schedule…
              </p>
            </header>
            <PrayerCardSkeleton />
          </div>
        </AppShell>
      </div>
    );
  }

  if (!settings.location) {
    return (
      <div className="min-h-screen bg-page text-ink">
        <AppShell
          active="salah"
          dark={dark}
          onToggleDark={() => setDark((value) => !value)}
        >
          <LocationSetup dark={dark} onLocation={handleLocation} />
        </AppShell>
      </div>
    );
  }

  const prayerTimeMap: Record<PrayerName, Date | null> = {
    fajr: times?.fajr ?? null,
    dhuhr: times?.dhuhr ?? null,
    asr: times?.asr ?? null,
    maghrib: times?.maghrib ?? null,
    isha: times?.isha ?? null,
  };

  const fardDone = PRAYERS.filter(
    (p) =>
      log.prayers[p] === 'prayed' ||
      log.prayers[p] === 'jamah' ||
      log.prayers[p] === 'delayed',
  ).length;
  const fardPct = Math.round((fardDone / 5) * 100);

  return (
    <div className="min-h-screen bg-page text-ink">
      {showAuthModal && (
        <AuthModal dark={dark} onClose={() => setShowAuthModal(false)} />
      )}

      <LocalMasjidModal
        isOpen={showLocalMasjidModal}
        onClose={() => setShowLocalMasjidModal(false)}
        dark={dark}
        currentSettings={settings.localMasjid ?? null}
        allMasjids={masjidsList}
        initialActiveId={activeMasjid?.id}
        initialEditingId={editingMasjidIdForModal || activeMasjid?.id}
        calculatedTimes={times}
        timezone={settings.location?.timezone}
        initialPrayerFocus={prayerFocusForModal}
        onSave={handleSaveLocalMasjid}
      />

      <AppShell
        active="salah"
        dark={dark}
        onToggleDark={() => setDark((value) => !value)}
      >
        <TopBar title="Prayer times" subtitle="Your prayer log, sunnah and nafl" />
        <Tabs
          label="Prayer times view"
          value="log"
          items={[
            { value: 'today', label: 'Today', href: '/salah' },
            { value: 'week', label: 'Week', href: '/salah' },
            { value: 'month', label: 'Month', href: '/salah' },
            { value: 'log', label: 'Log', href: '/salah/log' },
          ]}
        />
        <div className="z-content-wrap pt-5 pb-12 sm:pt-6 min-w-0 overflow-x-clip">
          {/* Header */}
          <header className="mb-6 min-w-0 max-w-full">
            <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-bold tracking-tight text-ink m-0">
                  Log
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-2 min-w-0">
                  <span suppressHydrationWarning>
                    Prayer times for {settings.location.city},{' '}
                    {formatSafeDate(
                      selectedDate,
                      { weekday: 'short', month: 'short', day: 'numeric' },
                      selectedDate,
                    )}
                  </span>
                </div>
              </div>

              {/* Auth + location */}
              {/* Location */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="z-chip text-xs">
                  {settings.location?.city || 'Set location'}
                </span>
                <button
                  type="button"
                  aria-label="Change prayer location"
                  title="Change location"
                  onClick={() => {
                    const updated = { ...settings, location: null };
                    setSettings(updated);
                    saveSalahSettings(updated);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-tile text-ink-2 hover:text-cobalt transition-colors cursor-pointer"
                >
                  <LocateFixed className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Jumu'ah Mode */}
            <div className="mt-4 min-w-0 max-w-full">
              <JumuahBanner
                dark={dark}
                dhuhrTime={times?.dhuhr}
                asrTime={times?.asr}
                maghribTime={times?.maghrib}
              />
            </div>

            {/* Active Makrooh Window Alert */}
            {isToday &&
              times &&
              makroohStatus.isMakrooh &&
              makroohStatus.activeInterval && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="mt-4 rounded-[22px] border border-garnet bg-garnet-soft p-4 sm:p-5 text-ink min-w-0 max-w-full"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <KhatamStar
                        state="missed"
                        size={26}
                        className="mt-0.5 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-garnet">
                            Forbidden prayer window
                          </span>
                          <span className="font-semibold text-ink">
                            · {makroohStatus.minutesRemaining} min remaining
                          </span>
                          <span className="text-ink-3">· Ṣaḥīḥ Muslim 831</span>
                        </div>
                        <h3 className="mt-1 font-display text-base sm:text-lg font-semibold text-ink truncate">
                          {makroohStatus.activeInterval.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-2">
                          {makroohStatus.activeInterval.rule}
                        </p>
                      </div>
                    </div>

                    <div className="self-start sm:self-auto rounded-[14px] border border-garnet/35 bg-tile px-3.5 py-2 text-left sm:text-right shrink-0">
                      <span className="block text-xs font-semibold tabular-nums text-garnet">
                        {formatTime(
                          makroohStatus.activeInterval.start,
                          settings.location?.timezone,
                        )}{' '}
                        —{' '}
                        {formatTime(
                          makroohStatus.activeInterval.end,
                          settings.location?.timezone,
                        )}
                      </span>
                      <span className="text-[11px] text-ink-3">
                        Voluntary prayers paused
                      </span>
                    </div>
                  </div>
                </div>
              )}

            {/* Next prayer banner OR Historical banner */}
            {!isToday ? (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[22px] border border-saffron/40 bg-saffron-soft px-5 py-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-ink-2">
                    <KhatamStar state="next" size={14} />
                    <span>Historical prayer record</span>
                  </div>
                  <p className="mt-1 font-display text-xl font-semibold text-ink">
                    {formatSafeDate(
                      selectedDate,
                      {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      },
                      selectedDate,
                    )}
                  </p>
                  <p className="text-xs text-ink-2 mt-0.5">
                    Viewing a past day. Updates save automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="z-pill z-pill-primary h-10 text-xs self-start sm:self-auto shrink-0"
                >
                  Jump to Today
                </button>
              </div>
            ) : (
              times && (
                <div className="mt-4 rounded-[22px] z-pattern-glaze border border-hairline p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-ink-2">
                      <KhatamStar state="next" size={16} />
                      <span>
                        {current
                          ? `Now · ${current.charAt(0).toUpperCase() + current.slice(1)}`
                          : 'Before Fajr'}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-ink truncate">
                      {next.charAt(0).toUpperCase() + next.slice(1)} is next
                    </p>
                    <p
                      suppressHydrationWarning
                      className="mt-0.5 text-sm text-ink-2 tabular-nums"
                    >
                      {times[next].toLocaleTimeString('en', {
                        hour: 'numeric',
                        minute: '2-digit',
                        timeZone: settings.location.timezone,
                      })}
                    </p>
                  </div>

                  <div className="rounded-[18px] bg-tile border border-hairline px-5 py-3 text-right shrink-0">
                    <p
                      suppressHydrationWarning
                      className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-cobalt"
                    >
                      {minutesUntilNext < 60
                        ? `${minutesUntilNext}m`
                        : `${Math.floor(minutesUntilNext / 60)}h ${minutesUntilNext % 60}m`}
                    </p>
                    <p className="text-xs text-ink-3">until {next}</p>
                  </div>
                </div>
              )
            )}

            {timesLoading && (
              <div className="z-tile mt-4 flex items-center gap-2 px-4 py-3 text-xs text-ink-3">
                Calculating prayer times…
              </div>
            )}

            {/* Daily progress bar */}
            <div className="mt-3">
              <div className="z-bar h-2">
                <span style={{ width: `${fardPct}%` }} />
              </div>
              <div
                suppressHydrationWarning
                className="mt-1.5 flex justify-between text-xs text-ink-2 tabular-nums"
              >
                <span>{fardDone} of 5 prayers kept</span>
                <span>{fardPct}%</span>
              </div>
            </div>
          </header>

          {/* Tab strip */}
          <div className="mb-5 grid grid-cols-3 rounded-[14px] border border-hairline bg-tile p-1">
            {(['today', 'insights', 'masjid'] as Tab[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`flex min-h-10 items-center justify-center gap-2 rounded-[10px] py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-cobalt text-white'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {tab === 'today' ? (
                    <>
                      <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />{' '}
                      <span>Today</span>
                    </>
                  ) : tab === 'insights' ? (
                    <>
                      <ChartColumnIncreasing
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />{' '}
                      <span>Insights</span>
                    </>
                  ) : (
                    <>
                      <MapPinned
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />{' '}
                      <span>Masjids</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Today tab */}
          {activeTab === 'today' && (
            <div className="space-y-4">
              {/* Date Navigation & Quick Segmented Strip */}
              <div className="z-tile flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 sm:px-5 sm:py-3.5 min-w-0 max-w-full">
                <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={goToPreviousDay}
                    className="grid h-9 w-9 place-items-center rounded-[12px] border border-hairline bg-page text-ink hover:border-cobalt/40 transition-colors shrink-0 cursor-pointer"
                    aria-label="Previous day"
                    title="Previous day"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="relative flex-1 sm:flex-initial min-w-0">
                    <div
                      className={`flex items-center justify-center sm:justify-start gap-2 rounded-[12px] border px-3.5 py-2 min-w-0 ${
                        !isToday
                          ? 'border-saffron/50 bg-saffron-soft text-ink font-semibold'
                          : 'border-hairline bg-page text-ink'
                      }`}
                    >
                      <Calendar
                        className="h-4 w-4 shrink-0 text-cobalt"
                        aria-hidden="true"
                      />
                      <span
                        suppressHydrationWarning
                        className="text-xs sm:text-sm font-medium truncate"
                      >
                        {isToday
                          ? `Today · ${formatSafeDate(today, { weekday: 'short', month: 'short', day: 'numeric' }, today)}`
                          : isYesterday
                            ? `Yesterday · ${formatSafeDate(yesterdayStr, { weekday: 'short', month: 'short', day: 'numeric' }, yesterdayStr)}`
                            : formatSafeDate(
                                selectedDate,
                                {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                },
                                selectedDate,
                              )}
                      </span>
                      <Pencil
                        className="h-3 w-3 text-ink-3 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <input
                      type="date"
                      value={selectedDate}
                      max={today}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedDate(
                            e.target.value > today ? today : e.target.value,
                          );
                        }
                      }}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      aria-label="Select prayer date"
                      title="Choose a date"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={goToNextDay}
                    disabled={isToday}
                    className={`grid h-9 w-9 place-items-center rounded-[12px] border transition-colors shrink-0 ${
                      isToday
                        ? 'cursor-not-allowed opacity-35 border-transparent bg-page'
                        : 'border-hairline bg-page text-ink hover:border-cobalt/40 cursor-pointer'
                    }`}
                    aria-label="Next day"
                    title={isToday ? 'Today is the latest date' : 'Next day'}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 text-xs w-full sm:w-auto shrink-0">
                  {!isToday && (
                    <button
                      type="button"
                      onClick={jumpToToday}
                      className="z-pill z-pill-ghost h-9 px-3 text-xs"
                    >
                      Today
                    </button>
                  )}
                  <div className="flex-1 sm:flex-initial text-right">
                    {renderSaveButton('sm', 'w-full sm:w-auto')}
                  </div>
                </div>
              </div>

              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.28fr)_minmax(18rem,0.72fr)] min-w-0 max-w-full">
                <section
                  className="space-y-3 sm:space-y-4 min-w-0 max-w-full"
                  aria-label="Prayer times and log"
                >
                  {/* Local Masjid Multi-Mosque Card */}
                  {masjidsList.length > 0 && activeMasjid ? (
                    <div className="z-tile p-4 sm:p-5">
                      {(() => {
                        const currentTabMasjid =
                          selectedMasjidTab === 'all'
                            ? null
                            : (masjidsList.find(
                                (m) => m.id === selectedMasjidTab,
                              ) ?? activeMasjid);
                        const tabTimings = currentTabMasjid?.timings;
                        const tabTimingsCount = tabTimings
                          ? Object.values(tabTimings).filter(
                              (t) => t?.azanTime || t?.iqamahTime,
                            ).length
                          : 0;
                        const tabPlannedAzanCount = tabTimings
                          ? Object.values(tabTimings).filter(
                              (t) => t?.notifyAzan && t?.azanTime,
                            ).length
                          : 0;

                        return (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt">
                                  <Landmark
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="font-display text-base font-semibold text-ink">
                                      {selectedMasjidTab === 'all'
                                        ? 'Local masjid times'
                                        : currentTabMasjid?.name ||
                                          'Local masjid times'}
                                    </h2>
                                    {currentTabMasjid?.label && (
                                      <span className="z-chip text-[11px] py-0.5 px-2">
                                        {currentTabMasjid.label}
                                      </span>
                                    )}
                                    <span className="text-xs text-ink-3 tabular-nums">
                                      {masjidsList.length} of{' '}
                                      {MAX_LOCAL_MASJIDS}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-3">
                                    {selectedMasjidTab === 'all' ? (
                                      <span>
                                        Showing all {masjidsList.length} masjids
                                        across 5 daily prayers
                                      </span>
                                    ) : (
                                      <>
                                        <span>
                                          {tabTimingsCount} timings active
                                        </span>
                                        {tabPlannedAzanCount > 0 ? (
                                          <span className="inline-flex items-center gap-1 font-medium text-cobalt">
                                            <Bell className="h-3 w-3" />
                                            <span>
                                              {tabPlannedAzanCount} adhān alerts
                                            </span>
                                          </span>
                                        ) : (
                                          <span>· No adhān alerts</span>
                                        )}
                                      </>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                {currentTabMasjid &&
                                  currentTabMasjid.id !== activeMasjid.id && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSwitchActiveMasjid(
                                          currentTabMasjid.id,
                                        )
                                      }
                                      className="z-pill z-pill-ghost h-9 px-3 text-xs"
                                    >
                                      Set as primary
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPrayerFocusForModal(undefined);
                                    setEditingMasjidIdForModal(
                                      currentTabMasjid?.id || activeMasjid.id,
                                    );
                                    setShowLocalMasjidModal(true);
                                  }}
                                  className="z-pill z-pill-ghost h-9 px-3 text-xs"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Manage</span>
                                </button>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-3 border-t border-hairline">
                              <button
                                type="button"
                                onClick={() => setSelectedMasjidTab('all')}
                                className={`rounded-[12px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                  selectedMasjidTab === 'all'
                                    ? 'bg-cobalt text-white'
                                    : 'bg-page text-ink-2 hover:text-ink'
                                }`}
                              >
                                All ({masjidsList.length})
                              </button>

                              {masjidsList.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedMasjidTab(m.id);
                                    handleSwitchActiveMasjid(m.id);
                                  }}
                                  className={`inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                    selectedMasjidTab === m.id
                                      ? 'bg-cobalt text-white'
                                      : 'bg-page text-ink-2 hover:text-ink'
                                  }`}
                                >
                                  <span className="truncate max-w-[120px]">
                                    {m.name}
                                  </span>
                                </button>
                              ))}

                              {masjidsList.length < MAX_LOCAL_MASJIDS && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPrayerFocusForModal(undefined);
                                    setEditingMasjidIdForModal(undefined);
                                    setShowLocalMasjidModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-[12px] border border-hairline px-2.5 py-1 text-xs font-medium text-cobalt hover:bg-cobalt-soft transition-colors cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Add</span>
                                </button>
                              )}
                            </div>

                            {selectedMasjidTab === 'all' ? (
                              <div className="mt-3 space-y-2 border-t border-hairline pt-3">
                                {masjidsList.map((m) => (
                                  <div
                                    key={m.id}
                                    className="rounded-[14px] p-3 border border-hairline bg-page"
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-ink">
                                          {m.name}
                                        </span>
                                        {m.label && (
                                          <span className="rounded-[8px] bg-cobalt-soft px-1.5 py-0.2 text-[10px] font-medium text-cobalt">
                                            {m.label}
                                          </span>
                                        )}
                                        {m.id === activeMasjid.id && (
                                          <span className="text-[11px] font-medium text-mint-ink">
                                            Primary
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPrayerFocusForModal(undefined);
                                          setEditingMasjidIdForModal(m.id);
                                          setShowLocalMasjidModal(true);
                                        }}
                                        className="text-xs font-medium text-cobalt hover:underline cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-5 gap-1.5 text-center">
                                      {PRAYERS.map((p) => {
                                        const t = m.timings?.[p];
                                        return (
                                          <div
                                            key={p}
                                            className="rounded-[10px] bg-tile border border-hairline p-1.5 text-[11px]"
                                          >
                                            <div className="font-semibold text-ink">
                                              {PRAYER_LABELS[p].en.slice(0, 3)}
                                            </div>
                                            <div className="text-ink-3 text-[10px] tabular-nums mt-0.5 truncate">
                                              {t?.azanTime
                                                ? formatTimeString(t.azanTime)
                                                : '—'}
                                            </div>
                                            <div className="font-semibold text-mint-ink text-[10px] tabular-nums truncate">
                                              {t?.iqamahTime
                                                ? formatTimeString(t.iqamahTime)
                                                : '—'}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="mt-3 grid grid-cols-5 gap-1.5 border-t border-hairline pt-3 text-center">
                                {PRAYERS.map((p) => {
                                  const t = currentTabMasjid?.timings?.[p];
                                  return (
                                    <div
                                      key={p}
                                      className="rounded-[12px] bg-page border border-hairline p-2"
                                    >
                                      <div className="text-xs font-semibold text-ink">
                                        {PRAYER_LABELS[p].en.slice(0, 3)}
                                      </div>
                                      <div className="mt-1 text-[10px] text-ink-3">
                                        Adhān
                                      </div>
                                      <div className="text-xs font-medium tabular-nums text-ink truncate">
                                        {t?.azanTime
                                          ? formatTimeString(t.azanTime)
                                          : '—'}
                                      </div>
                                      <div className="mt-0.5 text-[10px] text-ink-3">
                                        Jamā‘ah
                                      </div>
                                      <div className="text-xs font-semibold tabular-nums text-mint-ink truncate">
                                        {t?.iqamahTime
                                          ? formatTimeString(t.iqamahTime)
                                          : '—'}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  ) : null}

                  {/* Makrooh Times Summary */}
                  {times && (
                    <MakroohTimesCard
                      times={times}
                      timezone={settings.location.timezone}
                      dark={dark}
                      now={now}
                      asrMethod={settings.asrMethod}
                    />
                  )}

                  {/* Daily 5 Prayers */}
                  {timesLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="z-tile h-24 animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    PRAYERS.map((prayer) => {
                      const prayerWindow = times
                        ? getPrayerWindows(times)[prayer]
                        : null;
                      const prayerMasjids: MasjidPrayerItem[] = masjidsList.map(
                        (m) => ({
                          id: m.id,
                          name: m.name,
                          label: m.label,
                          timing: m.timings?.[prayer] ?? null,
                          isPrimary: Boolean(
                            activeMasjid && m.id === activeMasjid.id,
                          ),
                        }),
                      );

                      return (
                        <PrayerCard
                          key={prayer}
                          prayer={prayer}
                          status={log.prayers[prayer]}
                          time={prayerWindow?.start ?? prayerTimeMap[prayer]}
                          endTime={prayerWindow?.end}
                          endLabel={prayerWindow?.endLabel}
                          timezone={settings.location!.timezone}
                          isCurrent={isToday && current === prayer}
                          isNext={
                            isToday && next === prayer && current !== prayer
                          }
                          dark={dark}
                          allMasjids={prayerMasjids}
                          activeMasjidTab={selectedMasjidTab}
                          onSelectMasjidTab={(tabId) =>
                            setSelectedMasjidTab(tabId)
                          }
                          onEditLocalTiming={(targetMasjidId) => {
                            setPrayerFocusForModal(prayer);
                            setEditingMasjidIdForModal(
                              targetMasjidId || activeMasjid?.id,
                            );
                            setShowLocalMasjidModal(true);
                          }}
                          onStatusChange={(s: PrayerStatus) =>
                            updatePrayer(prayer, s)
                          }
                        />
                      );
                    })
                  )}

                  {/* Night & Sunrise Solar Stats (matching 03-salah mockup) */}
                  {times && (
                    <div className="z-tile p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        {
                          label: 'Sunrise',
                          value: formatTime(
                            times.sunrise,
                            settings.location.timezone,
                          ),
                        },
                        {
                          label: 'Zawāl',
                          value: formatTime(
                            new Date(times.dhuhr.getTime() - 10 * 60_000),
                            settings.location.timezone,
                          ),
                        },
                        {
                          label: 'Midnight',
                          value: times.midnight
                            ? formatTime(
                                times.midnight,
                                settings.location.timezone,
                              )
                            : '—',
                        },
                        {
                          label: 'Last third',
                          value: formatTime(
                            times.lastThirdOfNight,
                            settings.location.timezone,
                          ),
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-[14px] bg-page border border-hairline px-3.5 py-2.5"
                        >
                          <p className="text-xs text-ink-3">{item.label}</p>
                          <p
                            suppressHydrationWarning
                            className="mt-0.5 font-display text-sm sm:text-base font-bold tabular-nums text-ink"
                          >
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Save & Sync Footer */}
                  <div className="z-tile flex flex-col sm:flex-row items-center justify-between gap-3.5 p-4 sm:p-5">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt">
                        <Save className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-ink">
                          Done logging today?
                        </h3>
                        <p className="text-xs text-ink-3">
                          Save locally and sync updates to your insights.
                        </p>
                      </div>
                    </div>
                    <div className="w-full sm:w-auto shrink-0">
                      {renderSaveButton('md', 'w-full sm:w-auto')}
                    </div>
                  </div>
                </section>

                {/* Right Sidebar Rail */}
                <aside className="space-y-3 sm:space-y-4 min-w-0 max-w-full">
                  <WeekStarGridTile currentNextPrayer={next} />

                  {/* Your Masjid Deep Cobalt Tile */}
                  <section className="rounded-[22px] bg-cobalt-deep text-white p-5">
                    <p className="text-xs text-white/70">Your masjid</p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-white truncate">
                      {activeMasjid ? activeMasjid.name : 'No masjid set'}
                    </h2>
                    <p className="mt-1 text-xs text-white/80 leading-relaxed">
                      {activeMasjid
                        ? `${masjidsList.length} of ${MAX_LOCAL_MASJIDS} masjids saved · Custom jamā‘ah times & adhān alerts.`
                        : 'Add your local masjid jamā‘ah times and custom adhān alerts.'}
                    </p>
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setPrayerFocusForModal(undefined);
                          setEditingMasjidIdForModal(activeMasjid?.id);
                          setShowLocalMasjidModal(true);
                        }}
                        className="z-pill bg-saffron text-on-saffron h-10 px-4 text-xs font-semibold"
                      >
                        {activeMasjid ? 'Change masjid' : 'Add local masjid'}
                      </button>
                    </div>
                  </section>

                  {/* Daily Star Strip Summary */}
                  <section
                    className="z-tile p-5"
                    aria-label="Daily prayer summary"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-base font-semibold text-ink">
                          Today’s stars
                        </h2>
                        <p className="mt-0.5 text-xs text-ink-3">
                          Five daily prayers
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('insights')}
                        className="text-xs font-medium text-cobalt hover:underline cursor-pointer"
                      >
                        Insights
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      {PRAYERS.map((prayer) => {
                        const st = log.prayers[prayer];
                        const completed =
                          st === 'prayed' || st === 'jamah' || st === 'delayed';
                        const missed = st === 'missed';
                        const starState = completed
                          ? 'prayed'
                          : missed
                            ? 'missed'
                            : isToday && (current === prayer || next === prayer)
                              ? 'next'
                              : 'later';
                        return (
                          <div
                            key={prayer}
                            className="grid justify-items-center gap-1.5"
                          >
                            <KhatamStar state={starState} size={24} />
                            <span className="text-[11px] font-medium text-ink-2">
                              {PRAYER_LABELS[prayer].en.slice(0, 3)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {settings.trackSunnah && (
                    <SunnahPanel
                      sunnah={log.sunnah}
                      dark={dark}
                      onToggle={toggleSunnah}
                    />
                  )}

                  {settings.trackTahajjud && (
                    <TahajjudPanel
                      tahajjud={log.tahajjud}
                      times={times}
                      timezone={settings.location.timezone}
                      dark={dark}
                      onUpdate={updateTahajjud}
                    />
                  )}

                  {settings.trackNafl && (
                    <NaflPanel
                      nafl={log.nafl}
                      dark={dark}
                      onToggle={toggleNafl}
                    />
                  )}

                  {/* Options Toggles */}
                  <div className="z-tile p-5">
                    <h3 className="font-display text-base font-semibold text-ink mb-3">
                      Options
                    </h3>
                    <div className="divide-y divide-hairline">
                      {[
                        {
                          key: 'trackSunnah' as const,
                          label: 'Track Sunnah prayers',
                        },
                        {
                          key: 'trackTahajjud' as const,
                          label: 'Track Tahajjud',
                        },
                        {
                          key: 'trackNafl' as const,
                          label: 'Track Nafl prayers',
                        },
                      ].map((opt) => {
                        const checked = Boolean(settings[opt.key]);
                        return (
                          <div
                            key={opt.key}
                            className="flex items-center justify-between py-2.5 first:pt-0"
                          >
                            <span className="text-sm text-ink-2">
                              {opt.label}
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={checked}
                              aria-label={opt.label}
                              onClick={() => {
                                const updated = {
                                  ...settings,
                                  [opt.key]: !settings[opt.key],
                                };
                                setSettings(updated);
                                saveSalahSettings(updated);
                              }}
                              className="z-tog cursor-pointer"
                            >
                              <span />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {/* Insights tab */}
          {activeTab === 'insights' && (
            <div className="space-y-4 min-w-0 max-w-full overflow-hidden">
              <InsightsDashboard dark={dark} />

              <button
                type="button"
                onClick={() => setShowHeatmap((v) => !v)}
                className="z-pill z-pill-ghost w-full h-10 text-xs justify-center"
              >
                {showHeatmap
                  ? 'Hide 52-week prayer grid'
                  : 'Show 52-week prayer grid'}
              </button>
              {showHeatmap && <SalahHeatmap dark={dark} />}
            </div>
          )}

          {/* Masjid tab */}
          {activeTab === 'masjid' && (
            <div className="min-w-0 max-w-full overflow-hidden">
              <MasjidFinder
                location={settings.location}
                dark={dark}
                onSelectLocalMasjid={(name) => {
                  const currentList = getLocalMasjidsList(settings);
                  const existingIdx = currentList.findIndex(
                    (m) => m.name.toLowerCase() === name.toLowerCase(),
                  );
                  let updatedList = [...currentList];
                  let activeId: string;
                  if (existingIdx >= 0) {
                    activeId = updatedList[existingIdx].id;
                  } else {
                    const newId = `masjid_${Date.now()}`;
                    const newItem: LocalMasjidItem = {
                      id: newId,
                      name,
                      label: currentList.length === 0 ? 'Home' : 'Local',
                      timings: {},
                      updatedAt: new Date().toISOString(),
                    };
                    if (updatedList.length >= MAX_LOCAL_MASJIDS) {
                      updatedList = [
                        ...updatedList.slice(0, MAX_LOCAL_MASJIDS - 1),
                        newItem,
                      ];
                    } else {
                      updatedList.push(newItem);
                    }
                    activeId = newId;
                  }
                  saveLocalMasjidsList(updatedList, activeId);
                  const updated = getSalahSettings();
                  setSettings(updated);
                  if (user?.id && hasSupabaseConfig) {
                    void pushLocalMasjidsToSupabase(
                      user.id,
                      updatedList,
                      activeId,
                    );
                  }
                  setEditingMasjidIdForModal(activeId);
                  setShowLocalMasjidModal(true);
                }}
              />
            </div>
          )}

          {/* Footer */}
          <footer className="mt-8 border-t border-hairline pt-4 text-center">
            <p className="text-xs text-ink-3">
              {user
                ? `${syncStatus === 'synced' ? 'Synced' : syncStatus === 'syncing' ? 'Syncing…' : syncStatus === 'offline' ? 'Offline' : 'Retry pending'} · ${user.email}`
                : 'Saved on this device'}
            </p>
          </footer>
        </div>
      </AppShell>
    </div>
  );
}
