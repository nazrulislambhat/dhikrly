'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Switch } from '@astryxdesign/core/Switch';
import { Tab as TabItem, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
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
import PrayerCard, { MasjidPrayerItem } from '@/components/salah/PrayerCard';
import LocalMasjidModal from '@/components/salah/LocalMasjidModal';
import MasjidSchedule from '@/components/salah/MasjidSchedule';
import SunnahPanel from '@/components/salah/SunnahPanel';
import TahajjudPanel from '@/components/salah/TahajjudPanel';
import NaflPanel from '@/components/salah/NaflPanel';
import InsightsDashboard from '@/components/salah/InsightsDashboard';
import SalahHeatmap from '@/components/salah/SalahHeatmap';
import MasjidFinder from '@/components/salah/MasjidFinder';
import UserMenu from '@/components/UserMenu';
import AuthModal from '@/components/AuthModal';
import { PrayerCardSkeleton } from '@/components/Skeleton';

import type {
  PrayerName,
  PrayerStatus,
  SalahLocation,
  SalahSettings,
  DayLog,
  LocalMasjidSettings,
  LocalMasjidItem,
} from '@/types/salah';
import { PRAYERS, MAX_LOCAL_MASJIDS } from '@/types/salah';
import AppShell from '@/components/AppShell';
import PrayerDial from '@/components/PrayerDial';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import JumuahBanner from '@/components/JumuahBanner';
import MakroohTimesCard from '@/components/salah/MakroohTimesCard';
import { getPrayerWindows, checkMakroohStatus } from '@/lib/makroohTimes';
import PageHeader from '@/components/sanctuary/PageHeader';

type Tab = 'today' | 'insights' | 'masjid';

const PAGE = 'mx-auto w-full max-w-6xl px-5 pb-8 pt-5 md:px-8 md:pt-8';

const TRACK_OPTIONS = [
  { key: 'trackSunnah' as const, label: 'Sunnah prayers', description: 'Before and after each farḍ' },
  { key: 'trackTahajjud' as const, label: 'Tahajjud', description: 'Night prayer, with rakʿāt and duration' },
  { key: 'trackNafl' as const, label: 'Nafl prayers', description: 'Ishrāq, Ḍuḥā and Awwābīn' },
];

const SYNC_LINE: Record<string, string> = {
  synced: 'All changes synced',
  syncing: 'Syncing changes',
  offline: 'Waiting for a connection to sync',
  error: 'Sync failed. Retrying',
};

export default function SalahPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState<boolean>(false);
  const [settings, setSettings] = useState<SalahSettings>(DEFAULT_SALAH_SETTINGS);
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [now, setNow] = useState(new Date());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLocalMasjidModal, setShowLocalMasjidModal] = useState(false);
  const [prayerFocusForModal, setPrayerFocusForModal] = useState<PrayerName | undefined>(undefined);
  const [editingMasjidIdForModal, setEditingMasjidIdForModal] = useState<string | undefined>(undefined);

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

  // Dedicated Save & Sync handler for the Ṣalāh page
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

  const { current, next } = times && isToday
    ? getCurrentAndNextPrayer(times, now)
    : { current: null, next: 'fajr' as const };

  const makroohStatus =
    times && isToday
      ? checkMakroohStatus(times, now, settings.asrMethod)
      : { isMakrooh: false, activeInterval: null, minutesRemaining: 0 };


  const toggleDark = () => setDark((value) => !value);

  // Show skeleton during SSR and before mount so server HTML matches client initial render
  if (!mounted) {
    return (
      <AppShell active="salah" dark={dark} onToggleDark={toggleDark}>
        <VStack gap={6} className={PAGE}>
          <PageHeader title="Ṣalāh" className="mb-0" />
          <PrayerCardSkeleton />
        </VStack>
      </AppShell>
    );
  }

  // Show location setup if no location
  if (!settings.location) {
    return (
      <AppShell active="salah" dark={dark} onToggleDark={toggleDark}>
        <LocationSetup dark={dark} onLocation={handleLocation} />
      </AppShell>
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
  const timezone = settings.location.timezone;

  const openMasjidModal = (masjidId?: string, prayer?: PrayerName) => {
    setPrayerFocusForModal(prayer);
    setEditingMasjidIdForModal(masjidId);
    setShowLocalMasjidModal(true);
  };

  const saveLabel = saveSuccess ? 'Saved' : user ? 'Save and sync' : 'Save';

  return (
    <>
      {showAuthModal && <AuthModal dark={dark} onClose={() => setShowAuthModal(false)} />}

      <LocalMasjidModal
        isOpen={showLocalMasjidModal}
        onClose={() => setShowLocalMasjidModal(false)}
        dark={dark}
        currentSettings={settings.localMasjid ?? null}
        allMasjids={masjidsList}
        initialActiveId={activeMasjid?.id}
        initialEditingId={editingMasjidIdForModal || activeMasjid?.id}
        calculatedTimes={times}
        timezone={timezone}
        initialPrayerFocus={prayerFocusForModal}
        onSave={handleSaveLocalMasjid}
      />

      <AppShell active="salah" dark={dark} onToggleDark={toggleDark}>
        <VStack gap={6} className={PAGE}>
          <PageHeader
            title="Ṣalāh"
            className="mb-0"
            description={
              <span suppressHydrationWarning>
                {getHijriDate()}, {settings.location.city}
              </span>
            }
          >
            <HStack gap={2} vAlign="center">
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
                  }}
                />
              ) : (
                <Button
                  label="Sign in to sync"
                  variant="secondary"
                  icon={<SanctuaryIcon glyph="sync" size={16} />}
                  onClick={() => setShowAuthModal(true)}
                />
              )}
              <IconButton
                label="Change location"
                tooltip={`Change location (${settings.location.city})`}
                icon={<SanctuaryIcon glyph="pin" size={16} />}
                onClick={() => {
                  const updated = { ...settings, location: null };
                  setSettings(updated);
                  saveSalahSettings(updated);
                }}
              />
            </HStack>
          </PageHeader>

          <JumuahBanner
            dark={dark}
            dhuhrTime={times?.dhuhr}
            asrTime={times?.asr}
            maghribTime={times?.maghrib}
          />

          {isToday && times && makroohStatus.isMakrooh && makroohStatus.activeInterval && (
            <Banner
              status="error"
              collapsible={false}
              title={`${makroohStatus.activeInterval.name}: no voluntary prayer for ${makroohStatus.minutesRemaining} min`}
              description={
                <span suppressHydrationWarning>
                  {formatTime(makroohStatus.activeInterval.start, timezone)} to{' '}
                  {formatTime(makroohStatus.activeInterval.end, timezone)}. {makroohStatus.activeInterval.rule}{' '}
                  (Ṣaḥīḥ Muslim 831{settings.asrMethod === 'Hanafi' ? ', Ḥanafī timing' : ''})
                </span>
              }
            />
          )}

          {timesLoading && (
            <HStack gap={2} vAlign="center">
              <Spinner size="sm" />
              <Text type="supporting" color="secondary">
                Calculating prayer times
              </Text>
            </HStack>
          )}

          {/* The dial is this screen's one rich element; everything around it stays neutral. */}
          {isToday && times ? (
            <section
              aria-label="Prayer dial"
              className="flex flex-col items-center gap-4 rounded-2xl bg-deep p-5 text-deep-fg sm:flex-row sm:justify-center sm:gap-10 sm:p-8"
            >
              <PrayerDial
                times={times}
                now={now}
                timezone={timezone}
                logged={Object.fromEntries(PRAYERS.map((p) => [p, isPrayed(log.prayers[p])]))}
              />
              <VStack gap={4} className="w-full max-w-xs">
                <HStack hAlign="between" vAlign="center">
                  <Text color="inherit" className="text-deep-muted">
                    Today&rsquo;s farḍ
                  </Text>
                  <Text color="inherit" weight="semibold" hasTabularNumbers>
                    {fardDone} of 5 logged
                  </Text>
                </HStack>
                <HStack hAlign="between" vAlign="center">
                  <HStack gap={2} vAlign="center">
                    <SanctuaryIcon glyph="sunrise" size={16} className="text-gold" />
                    <Text color="inherit" className="text-deep-muted">
                      Sunrise, no prayer
                    </Text>
                  </HStack>
                  <Text color="inherit" weight="semibold" hasTabularNumbers className="text-gold">
                    <span suppressHydrationWarning>{formatTime(times.sunrise, timezone)}</span>
                  </Text>
                </HStack>
              </VStack>
            </section>
          ) : null}

          <TabList role="tablist" value={activeTab} onChange={(v) => setActiveTab(v as Tab)} hasDivider>
            <TabItem value="today" label="Log" />
            <TabItem value="insights" label="Insights" />
            <TabItem value="masjid" label="Find a masjid" />
          </TabList>

          {activeTab === 'today' && (
            <VStack gap={5}>
              <HStack gap={2} vAlign="end" wrap="wrap" hAlign="between">
                <HStack gap={2} vAlign="end">
                  <IconButton
                    label="Previous day"
                    icon={<Icon icon={ChevronLeft} size="sm" className="rtl:-scale-x-100" />}
                    onClick={goToPreviousDay}
                  />
                  <DateInput
                    label="Prayer date"
                    isLabelHidden
                    value={selectedDate as ISODateString}
                    max={today as ISODateString}
                    format="date_weekday"
                    onChange={(value) => {
                      if (value) setSelectedDate(value > today ? today : value);
                    }}
                  />
                  <IconButton
                    label="Next day"
                    icon={<Icon icon={ChevronRight} size="sm" className="rtl:-scale-x-100" />}
                    isDisabled={isToday}
                    onClick={goToNextDay}
                  />
                </HStack>
                <HStack gap={2} vAlign="center">
                  {!isToday && (
                    <Button label={isYesterday ? 'Back to today' : 'Today'} variant="ghost" onClick={jumpToToday} />
                  )}
                  <Button
                    label={saveLabel}
                    variant={saveSuccess ? 'secondary' : 'primary'}
                    isLoading={isSaving}
                    icon={saveSuccess ? <SanctuaryIcon glyph="check" size={16} /> : undefined}
                    onClick={handleSaveAndSync}
                  />
                </HStack>
              </HStack>

              {!isToday && (
                <Text type="supporting" color="secondary">
                  <span suppressHydrationWarning>
                    Editing{' '}
                    {formatSafeDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, selectedDate)}
                  </span>
                  . Changes to past days are saved and synced like today&rsquo;s.
                </Text>
              )}

              <Grid columns={1} gap={6} align="start" className="lg:grid-cols-[minmax(0,1.6fr)_minmax(17rem,1fr)]">
                <VStack as="section" aria-label="Prayer times and log" gap={3} className="min-w-0">
                  {masjidsList.length > 0 && activeMasjid ? (
                    <MasjidSchedule
                      masjids={masjidsList}
                      primaryId={activeMasjid.id}
                      onEdit={(id) => openMasjidModal(id)}
                      onAdd={masjidsList.length < MAX_LOCAL_MASJIDS ? () => openMasjidModal(undefined) : undefined}
                      onMakePrimary={handleSwitchActiveMasjid}
                    />
                  ) : (
                    <Card>
                      <HStack gap={4} vAlign="center" wrap="wrap" hAlign="between">
                        <VStack gap={1} className="min-w-0 flex-1 basis-60">
                          <Heading level={2} className="text-base">
                            Add your masjid
                          </Heading>
                          <Text type="supporting" color="secondary">
                            See its adhān and iqāmah next to each prayer, with reminders. Up to {MAX_LOCAL_MASJIDS}.
                          </Text>
                        </VStack>
                        <Button
                          label="Add masjid"
                          variant="secondary"
                          icon={<SanctuaryIcon glyph="plus" size={16} />}
                          onClick={() => openMasjidModal(undefined)}
                        />
                      </HStack>
                    </Card>
                  )}

                  {times && (
                    <MakroohTimesCard
                      times={times}
                      timezone={timezone}
                      dark={dark}
                      now={now}
                      asrMethod={settings.asrMethod}
                    />
                  )}

                  {timesLoading
                    ? PRAYERS.map((p) => <Skeleton key={p} className="h-36 w-full" />)
                    : PRAYERS.map((prayer) => {
                        const window = times ? getPrayerWindows(times)[prayer] : null;
                        const prayerMasjids: MasjidPrayerItem[] = masjidsList.map((m) => ({
                          id: m.id,
                          name: m.name,
                          label: m.label,
                          timing: m.timings?.[prayer] ?? null,
                          isPrimary: Boolean(activeMasjid && m.id === activeMasjid.id),
                        }));

                        return (
                          <PrayerCard
                            key={prayer}
                            prayer={prayer}
                            status={log.prayers[prayer]}
                            time={window?.start ?? prayerTimeMap[prayer]}
                            endTime={window?.end}
                            endLabel={window?.endLabel}
                            timezone={timezone}
                            isCurrent={isToday && current === prayer && (!window?.end || now < window.end)}
                            isNext={isToday && next === prayer && current !== prayer}
                            allMasjids={prayerMasjids}
                            onEditLocalTiming={(targetMasjidId) =>
                              openMasjidModal(targetMasjidId || activeMasjid?.id, prayer)
                            }
                            onStatusChange={(s: PrayerStatus) => updatePrayer(prayer, s)}
                          />
                        );
                      })}
                </VStack>

                <VStack as="aside" aria-label="More prayers" gap={3} className="min-w-0">
                  {settings.trackSunnah && <SunnahPanel sunnah={log.sunnah} dark={dark} onToggle={toggleSunnah} />}
                  {settings.trackTahajjud && (
                    <TahajjudPanel
                      tahajjud={log.tahajjud}
                      times={times}
                      timezone={timezone}
                      dark={dark}
                      onUpdate={updateTahajjud}
                    />
                  )}
                  {settings.trackNafl && <NaflPanel nafl={log.nafl} dark={dark} onToggle={toggleNafl} />}

                  <Card>
                    <VStack gap={4}>
                      <Heading level={2} className="text-base">
                        Also track
                      </Heading>
                      {TRACK_OPTIONS.map((opt) => (
                        <Switch
                          key={opt.key}
                          label={opt.label}
                          description={opt.description}
                          labelPosition="start"
                          labelSpacing="spread"
                          value={settings[opt.key]}
                          onChange={(checked) => {
                            const updated = { ...settings, [opt.key]: checked };
                            setSettings(updated);
                            saveSalahSettings(updated);
                          }}
                        />
                      ))}
                    </VStack>
                  </Card>
                </VStack>
              </Grid>
            </VStack>
          )}

          {activeTab === 'insights' && (
            <VStack gap={4} className="min-w-0">
              <InsightsDashboard dark={dark} />
              <Collapsible
                defaultIsOpen={false}
                trigger={<Text weight="semibold">Prayer heatmap</Text>}
              >
                <SalahHeatmap dark={dark} />
              </Collapsible>
            </VStack>
          )}

          {activeTab === 'masjid' && (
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
          )}

          <Text as="p" type="supporting" color="secondary" className="border-t border-[var(--color-border)] pt-4 text-center">
            {user ? SYNC_LINE[syncStatus] ?? SYNC_LINE.synced : 'Your log is saved on this device. Sign in to sync it.'}
          </Text>
        </VStack>
      </AppShell>
    </>
  );
}
