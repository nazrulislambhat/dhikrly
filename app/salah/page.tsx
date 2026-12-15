'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getHijriDate, getTodayKey, formatSafeDate } from '@/lib/dates';
import {
  DEFAULT_SALAH_SETTINGS,
  getSalahSettings,
  saveSalahSettings,
  saveDayLog,
  getLocalMasjidsList,
  getActiveLocalMasjid,
  saveLocalMasjidsList,
  saveLocalMasjidSettings,
  isPrayed,
} from '@/lib/salahStorage';
import { markLocalEdit } from '@/lib/localEdits';
import { getCurrentAndNextPrayer, formatTime } from '@/lib/prayerTimes';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { startAzanNotificationScheduler } from '@/lib/azanNotificationService';
import { pullLocalMasjidsFromSupabase, pushLocalMasjidsToSupabase } from '@/lib/masjidSync';
import { hasSupabaseConfig } from '@/lib/supabase';

import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { useSalahLog } from '@/hooks/useSalahLog';
import { useSalahSync } from '@/hooks/useSalahSync';
import { useAuth } from '@/hooks/useAuth';

import LocationSetup from '@/components/salah/LocationSetup';
import type { MasjidPrayerItem } from '@/components/salah/PrayerCard';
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
import { PrayerFlower, type PrayerFlowerItem } from '@/components/parchinkari/PrayerFlower';
import { PrayerList } from '@/components/parchinkari/PrayerList';
import { StatRow } from '@/components/parchinkari/StatRow';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { AdhkarListPanel } from '@/components/parchinkari/AdhkarListPanel';

import type {
  PrayerName,
  SalahLocation,
  SalahSettings,
  DayLog,
  LocalMasjidSettings,
  LocalMasjidItem,
} from '@/types/salah';
import { PRAYERS, PRAYER_LABELS, MAX_LOCAL_MASJIDS } from '@/types/salah';
import AppShell from '@/components/AppShell';
import JumuahBanner from '@/components/JumuahBanner';
import MakroohTimesCard from '@/components/salah/MakroohTimesCard';
import { checkMakroohStatus } from '@/lib/makroohTimes';

type Tab = 'today' | 'insights' | 'masjid';

export default function SalahPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState<boolean>(false);
  const [settings, setSettings] = useState<SalahSettings>(DEFAULT_SALAH_SETTINGS);
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [now, setNow] = useState(new Date());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLocalMasjidModal, setShowLocalMasjidModal] = useState(false);
  const [prayerFocusForModal, setPrayerFocusForModal] = useState<PrayerName | undefined>(undefined);
  const [editingMasjidIdForModal, setEditingMasjidIdForModal] = useState<string | undefined>(undefined);
  const [selectedMasjidTab, setSelectedMasjidTab] = useState<string>('all');
  const [showExtraDevotions, setShowExtraDevotions] = useState(false);

  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const isToday = selectedDate === today;

  useEffect(() => {
    setMounted(true);
    setSettings(getSalahSettings());
    const savedDark = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
    setDark(savedDark);
  }, []);

  const yesterdayStr = useMemo(
    () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10),
    [],
  );
  const isYesterday = selectedDate === yesterdayStr;

  const selectedDateObj = useMemo(() => {
    return new Date(`${selectedDate}T12:00:00`);
  }, [selectedDate]);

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

  // Date navigation handlers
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

  // Sync callbacks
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

  // Dedicated Save & Sync handler for Nimaz page
  const handleSaveAndSync = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // 1. Commit current day's log to localStorage
      saveDayLog(log);

      // 2. Mark local edits for prayers and sunnahs for zero-data-loss sync
      for (const p of PRAYERS) {
        if (log.prayers[p] !== null) {
          markLocalEdit('salah', selectedDate, `prayer:${p}`);
        }
      }
      const sunnahKeys = ['fajrPre', 'dhuhrPre', 'dhuhrPost', 'asrPre', 'maghribPost', 'ishaPost'] as const;
      for (const s of sunnahKeys) {
        if (log.sunnah?.[s]) {
          markLocalEdit('salah', selectedDate, `sunnah:${s}`);
        }
      }

      // 3. Trigger cloud sync if authenticated and online
      if (user && hasSupabaseConfig && navigator.onLine) {
        await manualSync();
      }

      // 4. Dispatch events to immediately refresh all graphs, heatmaps & insights across Dhikrly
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

  const renderSaveButton = (size: 'sm' | 'md' | 'lg' = 'md', className = '') => {
    const isSm = size === 'sm';
    const isLg = size === 'lg';

    return (
      <button
        type="button"
        onClick={handleSaveAndSync}
        disabled={isSaving}
        className={`pk-btn ${
          saveSuccess ? 'pk-btn--outline text-malachite border-malachite' : 'pk-btn--solid'
        } ${
          isSm
            ? '!min-h-[var(--tap-min)] !py-2 !px-4 text-[14px]'
            : isLg
              ? 'pk-btn--block'
              : '!min-h-[var(--tap-min)] !py-2.5 !px-5 text-[14px]'
        } ${className}`}
        aria-label="Save and sync Nimaz log"
        title="Save prayer log and sync"
      >
        {isSaving
          ? 'Saving…'
          : saveSuccess
            ? 'Saved and synced'
            : 'Save and sync'}
      </button>
    );
  };

  // Tick every minute for live next-prayer countdown
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Sync dark mode from main app settings
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    const currentSettings = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, { dark, sound: true });
    save(SETTINGS_KEY, { ...currentSettings, dark });
  }, [dark]);

  // Recurring scheduler for planned Azan notifications
  useEffect(() => {
    const cleanup = startAzanNotificationScheduler(() => settings.localMasjid);
    return cleanup;
  }, [settings.localMasjid]);

  // Pull remote masjids when user is signed in (Zero Data Loss non-destructive merge)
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

  const handleSaveLocalMasjid = (updatedLocalMasjid: LocalMasjidSettings | null) => {
    saveLocalMasjidSettings(updatedLocalMasjid);
    const updated = getSalahSettings();
    setSettings(updated);

    // Push to Supabase with zero data loss
    if (user?.id && hasSupabaseConfig) {
      const list = getLocalMasjidsList(updated);
      const active = getActiveLocalMasjid(updated);
      void pushLocalMasjidsToSupabase(user.id, list, active?.id ?? null, updated.deletedMasjidIds);
    }
  };

  const handleSwitchActiveMasjid = (masjidId: string) => {
    const list = getLocalMasjidsList(settings);
    saveLocalMasjidsList(list, masjidId);
    const updated = getSalahSettings();
    setSettings(updated);

    // Sync active selection to Supabase
    if (user?.id && hasSupabaseConfig) {
      void pushLocalMasjidsToSupabase(user.id, list, masjidId);
    }
  };

  const { current, next, minutesUntilNext } = times && isToday
    ? getCurrentAndNextPrayer(times, now)
    : { current: null, next: 'fajr' as const, minutesUntilNext: 0 };

  const makroohStatus =
    times && isToday
      ? checkMakroohStatus(times, now, settings.asrMethod)
      : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };

  // Show skeleton during SSR and before mount so server HTML matches client initial render
  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg-page text-ink">
        <AppShell active="salah" dark={dark} onToggleDark={() => setDark((value) => !value)}>
          <div className="mx-auto max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-6)]">
            <h1 className="pk-display text-[40px] md:text-[54px] font-semibold leading-none text-ink mb-6">
              Today
            </h1>
            <PrayerCardSkeleton />
          </div>
        </AppShell>
      </div>
    );
  }

  // Show location setup if no location
  if (!settings.location) {
    return (
      <div className="min-h-screen bg-bg-page text-ink">
        <AppShell active="salah" dark={dark} onToggleDark={() => setDark((value) => !value)}>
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

  const fardDone = PRAYERS.filter((p) => isPrayed(log.prayers[p])).length;

  const flowerItems: PrayerFlowerItem[] = PRAYERS.map((prayer) => {
    const status = log.prayers[prayer];
    const prayed = isPrayed(status);
    const isNextPrayer = isToday && !prayed && next === prayer;
    const t = prayerTimeMap[prayer];
    return {
      name: prayer,
      label: PRAYER_LABELS[prayer].en,
      timeLabel: t ? formatTime(t, settings.location!.timezone) : '—',
      state: prayed ? 'prayed' : isNextPrayer ? 'next' : 'later',
      status,
    };
  });

  const headlineText = !isToday
    ? isYesterday
      ? 'Yesterday’s prayers'
      : formatSafeDate(selectedDate, { weekday: 'long', month: 'short', day: 'numeric' }, selectedDate)
    : times
      ? minutesUntilNext <= 0
        ? `${PRAYER_LABELS[next].en} now`
        : minutesUntilNext < 60
          ? `${PRAYER_LABELS[next].en} in ${minutesUntilNext} minutes`
          : `${PRAYER_LABELS[next].en} in ${Math.floor(minutesUntilNext / 60)} hr ${minutesUntilNext % 60} min`
      : 'Today’s prayers';

  const prayerMasjids: MasjidPrayerItem[] = masjidsList.map((m) => ({
    id: m.id,
    name: m.name,
    label: m.label,
    timing: m.timings?.[next] ?? null,
    isPrimary: Boolean(activeMasjid && m.id === activeMasjid.id),
  }));

  return (
    <div className="min-h-screen bg-bg-page text-ink">
      {/* Auth modal */}
      {showAuthModal && (
        <AuthModal dark={dark} onClose={() => setShowAuthModal(false)} />
      )}

      {/* Local Masjid & Azan Timings Modal */}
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

      <AppShell active="salah" dark={dark} onToggleDark={() => setDark((value) => !value)}>
      <div className="mx-auto max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-6)] md:py-[var(--space-8)] min-w-0">
        {/* ── Sub-navigation tabs & account bar ── */}
        <div className="mb-[var(--space-6)] flex flex-wrap items-center justify-between gap-4 border-b border-vein pb-3">
          <nav className="flex items-center gap-[var(--space-6)]" aria-label="Prayer views">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'insights', label: 'Insights' },
                { id: 'masjid', label: 'Masjids' },
              ] as { id: Tab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                className="pk-tab min-h-[var(--tap-min)] bg-transparent border-x-0 border-t-0 cursor-pointer"
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {authLoading ? (
              <span className="text-[13px] text-ink-subtle">Loading…</span>
            ) : user ? (
              <UserMenu
                user={user}
                dark={dark}
                syncStatus={syncStatus}
                onManualSync={manualSync}
                lastSyncedAt={lastSyncedAt}
                onSignOut={async () => {
                  await signOut();
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] text-[14px]"
              >
                Sign in to sync
              </button>
            )}
            {renderSaveButton('sm')}
          </div>
        </div>

        {/* ── Today tab (Parchinkari Signature Layout) ── */}
        {activeTab === 'today' && (
          <div className="lg:border-2 lg:border-frame lg:outline lg:outline-1 lg:outline-frame lg:-outline-offset-[7px] lg:bg-bg-page">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_var(--panel-width)] items-stretch">
              {/* Main Column */}
              <div className="lg:p-[var(--space-10)] min-w-0">
                {/* Top Meta & Date Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-[14px] text-ink-subtle">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span suppressHydrationWarning>{getHijriDate()}</span>
                    <span aria-hidden="true">·</span>
                    <span suppressHydrationWarning>
                      {settings.location.city}, {settings.location.country}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...settings, location: null };
                        setSettings(updated);
                        saveSalahSettings(updated);
                      }}
                      className="pk-btn pk-btn--quiet !py-0 !min-h-[var(--tap-min)] text-[14px]"
                    >
                      Change city
                    </button>
                  </div>

                  {/* Date Navigation */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goToPreviousDay}
                      aria-label="Previous day"
                      className="pk-btn pk-btn--outline !py-1.5 !px-3 text-[13px]"
                    >
                      Previous
                    </button>

                    <label className="relative inline-flex min-h-[var(--tap-min)] items-center border-[1.5px] border-vein bg-bg-raised px-3 text-[13px] font-medium text-ink cursor-pointer hover:border-frame">
                      <span suppressHydrationWarning>
                        {isToday
                          ? `Today, ${formatSafeDate(today, { month: 'short', day: 'numeric' }, today)}`
                          : formatSafeDate(selectedDate, { month: 'short', day: 'numeric', year: 'numeric' }, selectedDate)}
                      </span>
                      <input
                        type="date"
                        value={selectedDate}
                        max={today}
                        onChange={(e) => {
                          if (e.target.value) {
                            setSelectedDate(e.target.value > today ? today : e.target.value);
                          }
                        }}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        aria-label="Select prayer date"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={goToNextDay}
                      disabled={isToday}
                      aria-label="Next day"
                      className="pk-btn pk-btn--outline !py-1.5 !px-3 text-[13px]"
                    >
                      Next
                    </button>

                    {!isToday && (
                      <button
                        type="button"
                        onClick={jumpToToday}
                        className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] text-[13px]"
                      >
                        Back to today
                      </button>
                    )}
                  </div>
                </div>

                {/* Screen Headline */}
                <h1
                  suppressHydrationWarning
                  className="pk-display text-[40px] md:text-[54px] font-semibold leading-[1.05] md:leading-[1] text-ink mt-[var(--space-4)] m-0"
                >
                  {headlineText}
                </h1>
                <p suppressHydrationWarning className="mt-[var(--space-2)] text-[15px] text-ink-muted">
                  {isToday && times
                    ? `${fardDone} of 5 prayers kept · ${
                        current ? `${PRAYER_LABELS[current].en} window` : 'Before Fajr'
                      }`
                    : `${fardDone} of 5 prayers recorded`}
                </p>

                {/* Jumu'ah & Makrūh Alerts */}
                <div className="mt-[var(--space-5)] space-y-3">
                  <JumuahBanner
                    dark={dark}
                    dhuhrTime={times?.dhuhr}
                    asrTime={times?.asr}
                    maghribTime={times?.maghrib}
                  />

                  {isToday && times && makroohStatus.isMakrooh && makroohStatus.activeInterval && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="border-[1.5px] border-carnelian bg-bg-raised p-[var(--space-4)]"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[14px] font-semibold text-carnelian">
                          Prohibited nafl prayer window · {makroohStatus.minutesRemaining} min left
                        </span>
                        <span className="text-[13px] text-ink-subtle">
                          {formatTime(makroohStatus.activeInterval.start, settings.location?.timezone)} —{' '}
                          {formatTime(makroohStatus.activeInterval.end, settings.location?.timezone)}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] text-ink-muted m-0">
                        {makroohStatus.activeInterval.name}: {makroohStatus.activeInterval.rule}
                      </p>
                    </div>
                  )}
                </div>

                {/* Vine 1 (Section Divider above PrayerFlower) */}
                <div className="my-[var(--space-8)] lg:my-[var(--space-12)] flex justify-center">
                  <VineDivider />
                </div>

                {/* Signature Prayer Flower */}
                {timesLoading ? (
                  <PrayerCardSkeleton />
                ) : (
                  <div className="py-[var(--space-2)]">
                    <PrayerFlower
                      prayers={flowerItems}
                      onTogglePrayer={(prayer) =>
                        updatePrayer(prayer, isPrayed(log.prayers[prayer]) ? null : 'prayed')
                      }
                    />
                  </div>
                )}

                {/* Five-Prayer List + Sunrise */}
                <div className="mt-[var(--space-8)]">
                  <PrayerList
                    times={times}
                    log={log.prayers}
                    timezone={settings.location!.timezone}
                    current={current}
                    next={next}
                    minutesUntilNext={minutesUntilNext}
                    isToday={isToday}
                    masjids={prayerMasjids}
                    onStatusChange={(p, s) => updatePrayer(p, s)}
                    onEditLocalTiming={(prayer, masjidId) => {
                      setPrayerFocusForModal(prayer);
                      setEditingMasjidIdForModal(masjidId || activeMasjid?.id);
                      setShowLocalMasjidModal(true);
                    }}
                  />
                </div>

                {/* Vine 2 (Section Divider above StatRow) */}
                <div className="my-[var(--space-8)] lg:my-[var(--space-12)] flex justify-center">
                  <VineDivider />
                </div>

                {/* Stat Row */}
                <StatRow />

                {/* Extra Devotions & Local Mosques (Preserved & Collapsible) */}
                <div className="mt-[var(--space-8)] pt-[var(--space-5)] border-t border-vein space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setShowExtraDevotions((v) => !v)}
                      aria-expanded={showExtraDevotions}
                      className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] text-[14px]"
                    >
                      {showExtraDevotions
                        ? 'Hide Sunnah, Tahajjud & local mosques'
                        : 'Sunnah, Tahajjud, Nafl & local mosques'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPrayerFocusForModal(undefined);
                        setEditingMasjidIdForModal(activeMasjid?.id);
                        setShowLocalMasjidModal(true);
                      }}
                      className="pk-btn pk-btn--outline !py-2 !px-4 text-[13px]"
                    >
                      {masjidsList.length > 0
                        ? `Local mosques (${masjidsList.length}/${MAX_LOCAL_MASJIDS})`
                        : 'Add local mosque'}
                    </button>
                  </div>

                  {showExtraDevotions && (
                    <div className="space-y-4 pt-2">
                      {masjidsList.length > 0 && activeMasjid && (
                        <div className="border-[1.5px] border-vein bg-bg-panel p-[var(--space-4)] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="pk-display text-[20px] font-bold text-ink">
                              Local mosques
                            </span>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedMasjidTab('all')}
                                className={`min-h-[var(--tap-min)] border px-3 py-1 text-[13px] cursor-pointer ${
                                  selectedMasjidTab === 'all'
                                    ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                                    : 'border-vein bg-bg-raised text-ink-muted'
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
                                  className={`min-h-[var(--tap-min)] border px-3 py-1 text-[13px] cursor-pointer ${
                                    selectedMasjidTab === m.id
                                      ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                                      : 'border-vein bg-bg-raised text-ink-muted'
                                  }`}
                                >
                                  {m.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {times && (
                        <MakroohTimesCard
                          times={times}
                          timezone={settings.location!.timezone}
                          dark={dark}
                          now={now}
                          asrMethod={settings.asrMethod}
                        />
                      )}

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
                          timezone={settings.location!.timezone}
                          dark={dark}
                          onUpdate={updateTahajjud}
                        />
                      )}

                      {settings.trackNafl && (
                        <NaflPanel nafl={log.nafl} dark={dark} onToggle={toggleNafl} />
                      )}

                      <div className="border-t border-vein pt-3 flex flex-wrap gap-4">
                        {[
                          { key: 'trackSunnah' as const, label: 'Track Sunnah' },
                          { key: 'trackTahajjud' as const, label: 'Track Tahajjud' },
                          { key: 'trackNafl' as const, label: 'Track Nafl' },
                        ].map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              const updated = {
                                ...settings,
                                [opt.key]: !settings[opt.key],
                              };
                              setSettings(updated);
                              saveSalahSettings(updated);
                            }}
                            className={`min-h-[var(--tap-min)] border px-3 py-1.5 text-[13px] cursor-pointer ${
                              settings[opt.key]
                                ? 'border-carnelian text-carnelian font-semibold bg-bg-raised'
                                : 'border-vein text-ink-muted bg-bg-raised'
                            }`}
                          >
                            {opt.label}: {settings[opt.key] ? 'On' : 'Off'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Adhkār Panel (400px desktop) */}
              <AdhkarListPanel
                now={now}
                asrTime={times?.asr}
                fajrTime={times?.fajr}
                timezone={settings.location!.timezone}
              />
            </div>
          </div>
        )}

        {/* ── Insights tab ── */}
        {activeTab === 'insights' && (
          <div className="space-y-4 min-w-0 max-w-full overflow-hidden">
            <InsightsDashboard dark={dark} />

            <button
              onClick={() => setShowHeatmap((v) => !v)}
              className={`w-full rounded-[4px] border px-4 py-2 text-[11px] uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer ${
                dark
                  ? 'border-white/[0.07] text-stone-600 hover:text-stone-400'
                  : 'border-stone-200 text-stone-400 hover:text-stone-600'
              }`}
            >
              {showHeatmap ? '▲ Hide Heatmap' : '▼ Prayer Heatmap'}
            </button>
            {showHeatmap && <SalahHeatmap dark={dark} />}
          </div>
        )}

        {/* ── Masjid tab ── */}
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
                    updatedList = [...updatedList.slice(0, MAX_LOCAL_MASJIDS - 1), newItem];
                  } else {
                    updatedList.push(newItem);
                  }
                  activeId = newId;
                }
                saveLocalMasjidsList(updatedList, activeId);
                const updated = getSalahSettings();
                setSettings(updated);
                if (user?.id && hasSupabaseConfig) {
                  void pushLocalMasjidsToSupabase(user.id, updatedList, activeId);
                }
                setEditingMasjidIdForModal(activeId);
                setShowLocalMasjidModal(true);
              }}
            />
          </div>
        )}

        {/* ── Footer ── */}
        <footer
          className={`mt-8 border-t pt-4 text-center ${dark ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}
        >
          <p
            className={`text-[10px] uppercase tracking-widest ${dark ? 'text-stone-700' : 'text-stone-400'}`}
          >
            {user
              ? `${syncStatus === 'synced' ? 'All changes synced' : syncStatus === 'syncing' ? 'Syncing changes…' : syncStatus === 'offline' ? 'Waiting for connection' : 'Sync failed; retrying'} · ${user.email} · v2.4.6`
              : 'Progress saved locally · Sign in to sync · v2.4.6'}
          </p>
        </footer>
      </div>
      </AppShell>
    </div>
  );
}
