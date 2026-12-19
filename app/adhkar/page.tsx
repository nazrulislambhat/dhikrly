'use client';

import { Search, X } from '@/components/icons/glyphs';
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
import { BigNumber, Row, SectionHead, Sheet, Tabs, Toggle, TopBar } from '@/components/ui';
import { NowPanel, ReadingRow, SetTile, WeeksStrip } from '@/components/adhkar/SessionParts';
import { StateIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';

const SET_ICON: Record<string, DhikrlyIconName> = {
  morning: 'sunrise',
  evening: 'maghrib',
  'after-prayer': 'mat',
  'before-sleep': 'sleep',
  'waking-up': 'wake',
};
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

import StreakHeatmap from '@/components/StreakHeatmap';
import NotificationSettings from '@/components/NotificationSettings';
import AddDuaModal from '@/components/AddDuaModal';
import AuthModal from '@/components/AuthModal';
import DhikrFlowModal from '@/components/DhikrFlowModal';
import UserMenu from '@/components/UserMenu';
import DailyTodoWidget from '@/components/DailyTodoWidget';
import JumuahBanner from '@/components/JumuahBanner';
import Istighfar10k from '@/components/istighfar/Istighfar10k';
import { ISTIGHFAR_10K_EVENT, ISTIGHFAR_TARGET, loadIstighfar10kState } from '@/lib/istighfar10k';
import { useChecked } from '@/hooks/useChecked';
import { useStreak } from '@/hooks/useStreak';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { useSync } from '@/hooks/useSync';
import { loadSalah } from '@/lib/salahStorage';
import { calculatePrayerTimes, getCurrentAndNextPrayer } from '@/lib/prayerTimes';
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
  const [view, setView] = useState<'home' | 'all'>('home');
  const isLoaded = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPillarTab = () => {
      if (window.location.hash === '#istighfar-10k' || window.location.search.includes('tab=istighfar')) {
        setActivePillarTab('istighfar');
        setView('home');
      } else if (window.location.hash === '#all-readings') {
        setActivePillarTab('daily');
        setView('all');
        window.scrollTo(0, 0);
      } else {
        if (window.location.hash === '#daily-adhkar') setActivePillarTab('daily');
        setView('home');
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

  // Ticks that another device made arrive through the account sync: show them here at once.
  useEffect(() => {
    const onUpdated = () => {
      const day = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {})[today] ?? {};
      const added = Object.keys(day).filter((id) => day[id] === true && !checked[id]);
      if (added.length > 0) setChecked({ ...checked, ...Object.fromEntries(added.map((id) => [id, true])) });
    };
    window.addEventListener('dhikrly:adhkar-updated', onUpdated);
    return () => window.removeEventListener('dhikrly:adhkar-updated', onUpdated);
  }, [checked, today, setChecked]);

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [priOnly, setPriOnly] = useState(false);
  const [activeModal, setActiveModal] = useState<Modal>(null);
  const [heatmapOpen, setHeatmapOpen] = useState(false);
  const [currentPrayer, setCurrentPrayer] = useState<string | null | undefined>(undefined);
  const [notif, setNotif] = useState<NotifSettings>({
    morningEnabled: false,
    morningTime: '06:00',
    eveningEnabled: false,
    eveningTime: '18:00',
  });
  const [istighfarCount, setIstighfarCount] = useState(0);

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
          .then((times) => setCurrentPrayer(getCurrentAndNextPrayer(times, new Date()).current))
          .catch(() => {});
      }
    } catch {
      // No location yet: fall back to the clock below.
    }
  }, []);

  useEffect(() => {
    const read = () => setIstighfarCount(loadIstighfar10kState().count);
    queueMicrotask(read);
    window.addEventListener(ISTIGHFAR_10K_EVENT, read);
    return () => window.removeEventListener(ISTIGHFAR_10K_EVENT, read);
  }, []);

  useEffect(() => {
    if (activeModal !== null) return;
    queueMicrotask(() =>
      setNotif(
        load<NotifSettings>(NOTIFICATION_KEY, {
          morningEnabled: false,
          morningTime: '06:00',
          eveningEnabled: false,
          eveningTime: '18:00',
        }),
      ),
    );
  }, [activeModal]);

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

  const { nowSet, nowWhen } = useMemo(() => {
    const byId = (id: string) => setSummaries.find((x) => x.id === id) ?? null;
    let id: string;
    let when: string;
    if (currentPrayer !== undefined) {
      const map: Record<string, [string, string]> = {
        fajr: ['morning', 'Now, after Fajr'],
        dhuhr: ['after-prayer', 'Now, after Ẓuhr'],
        asr: ['evening', 'Now, until Maghrib'],
        maghrib: ['evening', 'Now, after Maghrib'],
        isha: ['before-sleep', 'Now, before you sleep'],
      };
      [id, when] = map[currentPrayer ?? 'isha'] ?? ['morning', 'Now'];
    } else {
      const h = new Date().getHours();
      [id, when] =
        h < 4 ? ['before-sleep', 'Now, before you sleep']
        : h < 12 ? ['morning', 'This morning']
        : h < 15 ? ['after-prayer', 'After prayer']
        : h < 20 ? ['evening', 'This evening']
        : ['before-sleep', 'Now, before you sleep'];
    }
    const timed = byId(id);
    if (timed && timed.done < timed.total) return { nowSet: timed, nowWhen: when };
    const next = setSummaries.find((x) => x.done < x.total) ?? null;
    return { nowSet: next, nowWhen: 'Next up' };
  }, [currentPrayer, setSummaries]);

  const clock = (hhmm: string) => {
    const [hs, ms] = hhmm.split(':');
    const h = Number(hs);
    return `${h % 12 || 12}:${ms} ${h < 12 ? 'am' : 'pm'}`;
  };

  const morningSet = setSummaries[0];
  const headerSubtitle =
    morningSet && morningSet.done === morningSet.total && morningSet.total > 0
      ? 'Morning done today. Evening opens at Asr.'
      : done > 0
        ? `${done} of ${total} readings done today`
        : 'Morning, evening, sleep and after prayer';

  return (
    <div className="min-h-dvh bg-bg text-ink antialiased overflow-x-hidden">
      <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((value) => !value)}>

        {toast !== null && (
          <div className="fixed left-1/2 top-6 z-[9999] -translate-x-1/2 rounded-[14px] border border-tint bg-tint px-5 py-2.5 text-[14px] font-medium text-on-tint shadow-dialog">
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

        <Sheet open={heatmapOpen} onClose={() => setHeatmapOpen(false)} label="The last year">
          <h2 className="mb-3 text-[20px] font-bold text-ink">The last year</h2>
          <StreakHeatmap dark={dark} total={total} />
        </Sheet>

        {view === 'all' && activePillarTab === 'daily' ? (
          <>
            <TopBar
              title="All readings"
              subtitle={<span suppressHydrationWarning>{done} of {total} done today</span>}
              onBack={() => {
                window.location.hash = '#daily-adhkar';
              }}
              backLabel="Back to Adhkār"
              action={
                <button type="button" onClick={handleReset} className="s-quiet">
                  Reset
                </button>
              }
            />
            <main className="z-content-wrap space-y-4 pb-10">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <input
                  type="text"
                  placeholder="Search by title or meaning"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search readings"
                  className="h-11 w-full rounded-full border border-line bg-alt pl-10 pr-10 text-[14px] text-ink placeholder:text-ink-3 outline-none focus:border-tint"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-ink-3 hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATS.map(({ key, label }: CatEntry) => {
                  const count = catCount(key);
                  if (count === 0 && key !== 'all') return null;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      aria-pressed={filter === key}
                      className={`z-chip shrink-0 ${filter === key ? 'is-on' : ''}`}
                    >
                      <span>{label}</span>
                      <span className="tabular-nums" suppressHydrationWarning>
                        {catDone(key)}/{count}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setPriOnly((v) => !v)}
                  aria-pressed={priOnly}
                  className={`z-chip shrink-0 ${priOnly ? 'is-on' : ''}`}
                >
                  Essential
                </button>
              </div>
              {filtered.length === 0 ? (
                <div className="z-tile space-y-2 p-8 text-center">
                  <h2 className="text-[17px] font-bold text-ink">No matching readings</h2>
                  <p className="text-[13px] text-ink-2">Try another word or clear the filters.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilter('all');
                      setPriOnly(false);
                    }}
                    className="s-btn s-btn--primary mt-2 px-4"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <ul className="z-tile m-0 list-none divide-y divide-line p-0" aria-label="Readings">
                  {filtered.map((d) => (
                    <ReadingRow
                      key={d.id}
                      dua={d}
                      checked={!!checked[d.id]}
                      onToggle={() => {
                        if (soundEnabled && !checked[d.id]) playCheck();
                        toggle(d.id);
                      }}
                      onRead={() => handleStartFocusFlow(d)}
                      onDelete={d.custom ? () => handleDeleteDua(d.id) : undefined}
                    />
                  ))}
                </ul>
              )}
              <button type="button" onClick={() => setActiveModal('addDua')} className="s-btn s-btn--secondary w-full">
                Add a duʿāʾ
              </button>
            </main>
          </>
        ) : (
          <>
            <TopBar
              title="Adhkār"
              subtitle={<span suppressHydrationWarning>{headerSubtitle}</span>}
            />
            <Tabs
              label="Adhkār view"
              value={activePillarTab}
              onChange={(v) => {
                setActivePillarTab(v);
                if (typeof window !== 'undefined') window.location.hash = v === 'daily' ? '#daily-adhkar' : '#istighfar-10k';
              }}
              items={[
                { value: 'daily', label: 'Daily' },
                { value: 'istighfar', label: '10k Istighfār' },
              ]}
            />

            <main className="z-content-wrap space-y-6 py-5 sm:py-7">
              <JumuahBanner dark={dark} />

              {activePillarTab === 'istighfar' ? (
                <div className="pb-6">
                  <Istighfar10k soundEnabled={soundEnabled} />
                </div>
              ) : (
                <div className="space-y-6" id="daily-adhkar">
                  <NowPanel
                    set={nowSet}
                    when={nowWhen}
                    allDone={done === total && total > 0}
                    onContinue={() => nowSet && handleStartFocusFlow(undefined, nowSet.items)}
                  />

                  <section aria-labelledby="sets-title">
                    <h2 id="sets-title" className="mb-3 text-[17px] font-bold text-ink">
                      Today’s sets
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {setSummaries
                        .filter((s) => s.id !== nowSet?.id)
                        .map((s) => (
                          <SetTile
                            key={s.id}
                            set={s}
                            icon={SET_ICON[s.id] ?? 'hands'}
                            onOpen={() => handleStartFocusFlow(undefined, s.items)}
                          />
                        ))}
                      <button
                        type="button"
                        onClick={() => {
                          window.location.hash = '#all-readings';
                        }}
                        className="z-tile row-press flex min-h-[76px] flex-wrap items-center justify-between gap-x-3 gap-y-1 p-4 text-left"
                      >
                        <span className="text-[16px] font-semibold text-ink">All {total} readings</span>
                        <span className="text-[13px] text-ink-2">Search, filter, add your own</span>
                      </button>
                    </div>
                  </section>

                  <section aria-labelledby="practice-title">
                    <h2 id="practice-title" className="mb-3 text-[17px] font-bold text-ink">
                      Your practice
                    </h2>
                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="z-tile flex flex-col gap-3 p-5">
                        <p className="text-[13px] font-semibold text-ink-2">Steady</p>
                        <BigNumber size={40} rollKey={streak.current}>
                          {streak.current} {streak.current === 1 ? 'day' : 'days'}
                        </BigNumber>
                        <WeeksStrip total={total} />
                        <p className="text-[13px] text-ink-2">Best {streak.best} {streak.best === 1 ? 'day' : 'days'}</p>
                        <button type="button" onClick={() => setHeatmapOpen(true)} className="s-quiet self-start text-[13px]">
                          See the whole year
                        </button>
                      </div>
                      <div className="z-tile flex flex-col p-5">
                        <p className="mb-1 text-[13px] font-semibold text-ink-2">Reminders</p>
                        {[
                          { label: 'Morning adhkār', on: notif.morningEnabled, time: notif.morningTime },
                          { label: 'Evening adhkār', on: notif.eveningEnabled, time: notif.eveningTime },
                        ].map((r) => (
                          <div key={r.label} className="flex min-h-11 items-center justify-between gap-3 border-b border-line">
                            <span className="text-[14px] text-ink">{r.label}</span>
                            <span className="tabular text-[14px] text-ink-2">{r.on ? clock(r.time) : 'Off'}</span>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setActiveModal('notifications')}
                          className="s-quiet mt-3 self-start text-[13px]"
                        >
                          Change reminders
                        </button>
                      </div>
                      <div className="z-tile flex flex-col gap-3 p-5">
                        <p className="text-[13px] font-semibold text-ink-2">10,000 Istighfār</p>
                        <BigNumber size={40} tint rollKey={istighfarCount}>
                          {istighfarCount.toLocaleString('en-US')}
                        </BigNumber>
                        <span className="z-bar block">
                          <span style={{ width: `${Math.min(100, Math.round((istighfarCount / ISTIGHFAR_TARGET) * 100))}%` }} />
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePillarTab('istighfar');
                            window.location.hash = '#istighfar-10k';
                          }}
                          className="s-quiet self-start text-[13px]"
                        >
                          {istighfarCount > 0 ? 'Keep counting' : 'Start counting'}
                        </button>
                      </div>
                    </div>
                  </section>

                  <DailyTodoWidget />
                </div>
              )}
            </main>

            {activePillarTab === 'daily' && (
              <div className="pb-8">
                <SectionHead>Your duʿāʾ</SectionHead>
                <Row title="Add a duʿāʾ" sub="One you want to keep reading, with its meaning" leading={<StateIcon name="hands" state="later" label="Add" />} onClick={() => setActiveModal('addDua')} />
                <Row title="Duʿāʾ library" leading={<StateIcon name="book" state="later" label="Library" />} href="/adhkar/library" />
                <SectionHead>Settings</SectionHead>
                <Row
                  title="Tick sound"
                  trailing={
                    <Toggle
                      checked={soundEnabled}
                      label="Tick sound"
                      onChange={(v) => {
                        setSoundEnabled(v);
                        if (v) playCheck();
                      }}
                    />
                  }
                />
                {authLoading ? null : user ? (
                  <Row title="Sync" sub="Your readings sync to your account" trailing={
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
                  } />
                ) : (
                  <Row title="Sign in to sync" sub="Keep your readings on every device" onClick={() => setActiveModal('auth')} />
                )}
              </div>
            )}
          </>
        )}
      </AppShell>
    </div>
  );
}
