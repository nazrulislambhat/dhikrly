'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  HandHeart,
  Heart,
  Lightbulb,
  LineChart as LineChartIcon,
  ListChecks,
  MoonStar,
  Plus,
  ShieldCheck,
  Sunrise,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import QuranTrackerModal from '@/components/QuranTrackerModal';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { computeDayScore, getRecentLogs, isPrayed, saveAllLogs, normalizeDayLog } from '@/lib/salahStorage';
import { formatSafeDate } from '@/lib/dates';
import { useAuth } from '@/hooks/useAuth';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import {
  ALL_SURAHS,
  computeQuranStats,
  deleteReadingLog,
  getQuranTrackerData,
  type QuranStats,
  type QuranTrackerData,
} from '@/lib/quranTracker';
import {
  loadIstighfar10kState,
  saveIstighfar10kState,
  incrementIstighfar10k,
  pullIstighfar10kFromSupabase,
  mergeIstighfar10kState,
  ISTIGHFAR_MILESTONES,
  ISTIGHFAR_VIRTUES,
  ISTIGHFAR_FORMULAS,
  type Istighfar10kState,
} from '@/lib/istighfar10k';
import { playBeadClick, playComplete } from '@/lib/sounds';
import type { DayLog, PrayerName } from '@/types/salah';
import { PRAYERS, PRAYER_LABELS } from '@/types/salah';

type TimeRange = '7' | '30' | '90';
type InsightTab = 'overview' | 'quran' | 'prayers' | 'istighfar' | 'milestones';
type SurahFilter = 'all' | 'completed' | 'remaining';

const subscribeMounted = (onStoreChange: () => void) => {
  const timer = setTimeout(onStoreChange, 0);
  return () => clearTimeout(timer);
};

export function InsightsView({ initialTab = 'overview' }: { initialTab?: InsightTab } = {}) {
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );
  const [dataVersion, setDataVersion] = useState<number>(0);
  const { user } = useAuth();

  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
  });
  const [timeRange, setTimeRange] = useState<TimeRange>('30');
  const [activeTab, setActiveTab] = useState<InsightTab>(initialTab);

  // Quran tracker modal state
  const [quranModalOpen, setQuranModalOpen] = useState<boolean>(false);
  const [quranModalTab, setQuranModalTab] = useState<'log' | 'checklist'>('log');
  const [quranModalSurah, setQuranModalSurah] = useState<number>(1);
  const [surahFilter, setSurahFilter] = useState<SurahFilter>('all');

  // Quran tracker state from localStorage
  const [quranTrackerData, setQuranTrackerData] = useState<QuranTrackerData>(() =>
    getQuranTrackerData(),
  );

  // 10,000 Istighfār State from localStorage
  const [istighfarState, setIstighfarState] = useState<Istighfar10kState>(() =>
    loadIstighfar10kState(),
  );
  const [istighfarTapStep, setIstighfarTapStep] = useState<number>(1);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  // Listen to Quran tracker & Salah & Adhkar & 10k Istighfar updates across windows / components
  useEffect(() => {
    const handleUpdate = () => {
      setDataVersion((v) => v + 1);
      setQuranTrackerData(getQuranTrackerData());
      setIstighfarState(loadIstighfar10kState());
    };
    window.addEventListener('dhikrly:quran-tracker-updated', handleUpdate);
    window.addEventListener('dhikrly:salah-logs-updated', handleUpdate);
    window.addEventListener('dhikrly:adhkar-updated', handleUpdate);
    window.addEventListener('dhikrly:10k-istighfar-updated', handleUpdate);
    return () => {
      window.removeEventListener('dhikrly:quran-tracker-updated', handleUpdate);
      window.removeEventListener('dhikrly:salah-logs-updated', handleUpdate);
      window.removeEventListener('dhikrly:adhkar-updated', handleUpdate);
      window.removeEventListener('dhikrly:10k-istighfar-updated', handleUpdate);
    };
  }, []);

  // Sync latest account data from Supabase if logged in
  useEffect(() => {
    if (!user || !hasSupabaseConfig) return;
    let cancelled = false;

    async function pullAccountData() {
      try {
        const [salahRes, remoteIstighfar] = await Promise.all([
          supabase
            .from('salah_progress')
            .select('date, log')
            .eq('user_id', user!.id)
            .order('date', { ascending: false })
            .limit(365),
          pullIstighfar10kFromSupabase(user!.id),
        ]);

        if (!salahRes.error && salahRes.data && salahRes.data.length > 0 && !cancelled) {
          const dict: Record<string, DayLog> = {};
          for (const row of salahRes.data) {
            if (row.date && row.log && typeof row.log === 'object') {
              dict[row.date] = normalizeDayLog(row.log as Partial<DayLog>, row.date);
            }
          }
          saveAllLogs(dict);
        }

        if (remoteIstighfar && !cancelled) {
          const merged = mergeIstighfar10kState(loadIstighfar10kState(), remoteIstighfar);
          saveIstighfar10kState(merged);
          setIstighfarState(merged);
        }
      } catch (err) {
        console.warn('Could not sync insights account data:', err);
      }
    }

    void pullAccountData();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const daysCount = parseInt(timeRange, 10);

  // Compute metrics from actual saved salah logs
  const {
    logs,
    trendData,
    prayerStats,
    overallFulfillment,
    jamahCount,
    tahajjudCount,
    fajrOnTimeRate,
    sunnahCount,
    consistencyScore,
    longestStreak,
    heatmap182,
    prayerOnTimeBars,
    lowestPrayerName,
    insightsList,
  } = useMemo(() => {
    if (!mounted) {
      return {
        logs: [],
        trendData: [],
        prayerStats: PRAYERS.map((p) => ({
          prayer: PRAYER_LABELS[p]?.en || p,
          prayed: 0,
          jamah: 0,
          delayed: 0,
          missed: 0,
        })),
        overallFulfillment: 0,
        jamahCount: 0,
        tahajjudCount: 0,
        fajrOnTimeRate: 0,
        sunnahCount: 0,
        consistencyScore: 0,
        longestStreak: 0,
        heatmap182: Array.from({ length: 182 }, (_, i) => ({ date: String(i), count: 0 })),
        prayerOnTimeBars: PRAYERS.map((p) => ({
          prayer: PRAYER_LABELS[p]?.en || p,
          pct: 0,
        })),
        lowestPrayerName: 'Fajr',
        insightsList: [],
      };
    }

    const rawLogs = dataVersion >= 0 ? getRecentLogs(daysCount) : [];
    const raw182 = dataVersion >= 0 ? getRecentLogs(182) : [];

    let curRun = 0;
    let bestRun = 0;
    const heatCells: Array<{ date: string; count: number }> = [];
    for (const l of raw182) {
      const fardCount = PRAYERS.filter((p) => {
        const s = l.prayers?.[p];
        return s === 'prayed' || s === 'jamah';
      }).length;
      if (fardCount === 5) {
        curRun += 1;
        if (curRun > bestRun) bestRun = curRun;
      } else {
        curRun = 0;
      }
      heatCells.push({ date: l.date, count: fardCount });
    }
    const paddedHeatmap =
      heatCells.length >= 182
        ? heatCells.slice(-182)
        : [
            ...Array.from({ length: 182 - heatCells.length }, (_, i) => ({
              date: `pad-${i}`,
              count: 0,
            })),
            ...heatCells,
          ];

    let totalScore = 0;
    let totalFardPrayed = 0;
    let totalJamah = 0;
    let totalTahajjud = 0;
    let totalSunnah = 0;
    let fajrOnTime = 0;

    const prayerFrequencies: Record<
      PrayerName,
      { prayed: number; jamah: number; delayed: number; missed: number }
    > = {
      fajr: { prayed: 0, jamah: 0, delayed: 0, missed: 0 },
      dhuhr: { prayed: 0, jamah: 0, delayed: 0, missed: 0 },
      asr: { prayed: 0, jamah: 0, delayed: 0, missed: 0 },
      maghrib: { prayed: 0, jamah: 0, delayed: 0, missed: 0 },
      isha: { prayed: 0, jamah: 0, delayed: 0, missed: 0 },
    };

    const trend = rawLogs.map((log) => {
      const score = Math.round(computeDayScore(log) * 100);
      totalScore += score;

      const prayersArr = Object.entries(log.prayers ?? {}) as [PrayerName, string | null][];
      let dayFard = 0;
      let dayJamah = 0;

      prayersArr.forEach(([pName, status]) => {
        if (!pName || !prayerFrequencies[pName]) return;
        if (!status || status === 'missed') {
          prayerFrequencies[pName].missed += 1;
        } else {
          dayFard += 1;
          totalFardPrayed += 1;
          if (status === 'jamah') {
            prayerFrequencies[pName].jamah += 1;
            dayJamah += 1;
            totalJamah += 1;
          } else if (status === 'delayed') {
            prayerFrequencies[pName].delayed += 1;
          } else {
            prayerFrequencies[pName].prayed += 1;
          }
        }
      });

      if (log.prayers && isPrayed(log.prayers.fajr)) fajrOnTime += 1;
      if (log.tahajjud?.prayed) totalTahajjud += 1;

      const sunnahDay = Object.values(log.sunnah ?? {}).filter(Boolean).length;
      totalSunnah += sunnahDay;

      const label = formatSafeDate(log.date, {
        month: 'short',
        day: 'numeric',
      }, log.date);

      return {
        date: log.date,
        label,
        score,
        fard: dayFard,
        jamah: dayJamah,
        sunnah: sunnahDay,
      };
    });

    const avgScore = rawLogs.length ? Math.round(totalScore / rawLogs.length) : 0;
    const fajrPct = rawLogs.length ? Math.round((fajrOnTime / rawLogs.length) * 100) : 0;
    const fulfillmentPct = rawLogs.length
      ? Math.round((totalFardPrayed / (rawLogs.length * 5)) * 100)
      : 0;

    const prayerChartData = PRAYERS.map((p) => {
      const st = prayerFrequencies[p];
      const total = rawLogs.length || 1;
      return {
        prayer: PRAYER_LABELS[p]?.en || p,
        prayed: Math.round((st.prayed / total) * 100),
        jamah: Math.round((st.jamah / total) * 100),
        delayed: Math.round((st.delayed / total) * 100),
        missed: Math.round((st.missed / total) * 100),
      };
    });

    const insights = [];
    if (fajrPct >= 70) {
      insights.push({
        id: 'fajr-strong',
        title: 'Fajr Anchor',
        text: `Remarkable Fajr consistency! You prayed Fajr ${fajrPct}% of days in this period.`,
        type: 'positive',
        icon: Sunrise,
      });
    } else {
      insights.push({
        id: 'fajr-tip',
        title: 'Fajr Opportunity',
        text: `Fajr is at ${fajrPct}%. Try setting your alarm with morning Adhkār queued right beside your bed.`,
        type: 'tip',
        icon: Sunrise,
      });
    }

    if (totalJamah >= 5) {
      insights.push({
        id: 'jamah-champion',
        title: 'Jamā‘ah Presence',
        text: `You joined congregation ${totalJamah} times! 27 times greater reward recorded.`,
        type: 'positive',
        icon: Users,
      });
    }

    if (totalTahajjud > 0) {
      insights.push({
        id: 'tahajjud-blessing',
        title: 'Night Vigil (Qiyām)',
        text: `You stood before Allah in the night ${totalTahajjud} times. A rare treasure of tranquility.`,
        type: 'positive',
        icon: MoonStar,
      });
    }

    if (totalSunnah >= 10) {
      insights.push({
        id: 'sunnah-builder',
        title: 'Sunnah Protection',
        text: `Logged ${totalSunnah} Sunnah prayers. The Sunnah acts as a fortress guarding your Farḍ.`,
        type: 'positive',
        icon: ShieldCheck,
      });
    }

    const prayerOnTime = PRAYERS.map((p) => {
      const st = prayerFrequencies[p];
      const total = rawLogs.length || 1;
      return {
        prayer: PRAYER_LABELS[p]?.en || p,
        pct: Math.round(((st.prayed + st.jamah) / total) * 100),
      };
    });
    const minPrayer = prayerOnTime.reduce(
      (min, item) => (item.pct < min.pct ? item : min),
      prayerOnTime[0] ?? { prayer: 'Fajr', pct: 0 },
    );

    return {
      logs: rawLogs,
      trendData: trend,
      prayerStats: prayerChartData,
      overallFulfillment: fulfillmentPct,
      jamahCount: totalJamah,
      tahajjudCount: totalTahajjud,
      fajrOnTimeRate: fajrPct,
      sunnahCount: totalSunnah,
      consistencyScore: avgScore,
      longestStreak: bestRun,
      heatmap182: paddedHeatmap,
      prayerOnTimeBars: prayerOnTime,
      lowestPrayerName: minPrayer.prayer,
      insightsList: insights,
    };
  }, [daysCount, dataVersion, mounted]);

  // Compute Quran stats
  const quranStats: QuranStats = useMemo(() => {
    return computeQuranStats(quranTrackerData, daysCount);
  }, [quranTrackerData, daysCount]);

  const avgAyahsPerDay = useMemo(() => {
    if (!daysCount) return 0;
    const totalInPeriod = quranStats.dailyTrend.reduce((sum, item) => sum + item.ayahs, 0);
    return Math.round((totalInPeriod / daysCount) * 10) / 10;
  }, [quranStats.dailyTrend, daysCount]);

  // Dynamic Milestones (Combines Salah & Quran)
  const milestones = useMemo(() => {
    const totalFardPrayed = logs.reduce((acc, l) => {
      return (
        acc +
        (Object.values(l.prayers ?? {}).filter((s) => s && s !== 'missed').length || 0)
      );
    }, 0);

    return [
      {
        id: 'm1',
        title: 'First Step in Remembrance',
        desc: 'Logged prayers and dhikr in Dhikrly',
        unlocked: totalFardPrayed > 0,
        icon: HandHeart,
      },
      {
        id: 'm2',
        title: 'Fajr Steadfast',
        desc: 'Maintained over 50% Fajr on-time rate',
        unlocked: fajrOnTimeRate >= 50,
        icon: Sunrise,
      },
      {
        id: 'm3',
        title: 'Congregation Seeker',
        desc: 'Prayed in Jamā‘ah at least 5 times',
        unlocked: jamahCount >= 5,
        icon: Users,
      },
      {
        id: 'm4',
        title: 'Qur’an Reciter',
        desc: 'Logged reading in the Qur’an Tracker',
        unlocked: quranTrackerData.logs.length > 0,
        icon: BookOpen,
      },
      {
        id: 'm5',
        title: 'Offline Reciter (5 Surahs)',
        desc: 'Completed 5 or more Surahs offline or logged',
        unlocked: quranStats.completedSurahsCount >= 5,
        icon: CheckCircle2,
      },
      {
        id: 'm6',
        title: 'Devoted Student (300+ Ayahs)',
        desc: 'Logged reading of over 300 Ayahs of the Holy Qur’an',
        unlocked: quranStats.totalAyahsRead >= 300,
        icon: BookOpen,
      },
      {
        id: 'm7',
        title: 'Juz ‘Amma Explorer (30 Surahs)',
        desc: 'Completed 30 or more Surahs towards Khatm',
        unlocked: quranStats.completedSurahsCount >= 30,
        icon: Award,
      },
      {
        id: 'm8',
        title: 'Night Vigil (Tahajjud)',
        desc: 'Awakened for Tahajjud prayer',
        unlocked: tahajjudCount >= 1,
        icon: MoonStar,
      },
      {
        id: 'm9',
        title: 'Centurion of Worship',
        desc: 'Over 50 total prayers logged',
        unlocked: totalFardPrayed >= 50,
        icon: Trophy,
      },
      {
        id: 'm10',
        title: 'Complete Qur’an Khatm',
        desc: 'Completed all 114 Surahs of the Qur’an',
        unlocked: quranStats.completedSurahsCount === 114,
        icon: Trophy,
      },
      {
        id: 'm11',
        title: 'Dawn of Forgiveness (1k Istighfār)',
        desc: 'Reached 1,000 seeking-forgiveness invocations',
        unlocked: istighfarState.count >= 1000,
        icon: Heart,
      },
      {
        id: 'm12',
        title: 'Midpoint of Mercy (5k Istighfār)',
        desc: 'Completed 5,000 invocations — halfway through the sanctuary',
        unlocked: istighfarState.count >= 5000,
        icon: ShieldCheck,
      },
      {
        id: 'm13',
        title: '10,000 Sanctuary Accomplished',
        desc: 'Completed the full 10,000 Istighfār devotion',
        unlocked: istighfarState.count >= 10000 || istighfarState.completedRounds > 0,
        icon: Trophy,
      },
    ];
  }, [logs, fajrOnTimeRate, jamahCount, tahajjudCount, quranTrackerData, quranStats, istighfarState]);

  const filteredSurahsList = useMemo(() => {
    if (surahFilter === 'completed') {
      return ALL_SURAHS.filter((s) => quranStats.surahProgressMap[s.number]?.completed);
    }
    if (surahFilter === 'remaining') {
      return ALL_SURAHS.filter((s) => !quranStats.surahProgressMap[s.number]?.completed);
    }
    return ALL_SURAHS;
  }, [surahFilter, quranStats.surahProgressMap]);

  const cardClass = `z-tile`;

  const monthLabel = useMemo(
    () => new Date().toLocaleDateString('en-US', { month: 'long' }),
    [],
  );

  const openLogModal = (surahNum = 1) => {
    setQuranModalSurah(surahNum);
    setQuranModalTab('log');
    setQuranModalOpen(true);
  };

  const openChecklistModal = () => {
    setQuranModalTab('checklist');
    setQuranModalOpen(true);
  };

  const handleDeleteLog = (logId: string) => {
    if (confirm('Delete this reading log entry?')) {
      deleteReadingLog(logId);
      setQuranTrackerData(getQuranTrackerData());
    }
  };

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell
        active="insights"
        dark={dark}
        onToggleDark={() =>
          setDark((v) => {
            const next = !v;
            save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
            return next;
          })
        }
      >
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          {/* Header (Mockup 14-insights) */}
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="z-eyebrow text-cobalt block mb-1">Spiritual Insights</span>
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
                Insights
              </h1>
              <p className="mt-1.5 text-[14px] text-ink-2">
                {monthLabel}, up to today
              </p>
            </div>

            <div className="inline-flex rounded-full border border-hairline bg-tile p-1 gap-1 self-start sm:self-auto">
              {(['7', '30', '90'] as TimeRange[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setTimeRange(range)}
                  className={`rounded-full px-4 py-1.5 text-[12px] font-bold cursor-pointer ${
                    timeRange === range
                      ? 'bg-cobalt text-white'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {range === '7' ? '7 days' : range === '30' ? '30 days' : '90 days'}
                </button>
              ))}
            </div>
          </header>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`z-chip shrink-0 cursor-pointer ${
                activeTab === 'overview' ? 'bg-cobalt text-white border-cobalt' : ''
              }`}
            >
              Overview
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('quran')}
              className={`z-chip shrink-0 cursor-pointer flex items-center gap-2 ${
                activeTab === 'quran' ? 'bg-cobalt text-white border-cobalt' : ''
              }`}
            >
              <span>Qur’an &amp; Khatm</span>
              <span suppressHydrationWarning className="text-[11px] opacity-80 tabular-nums">
                {quranStats.completedSurahsCount}/114
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prayers')}
              className={`z-chip shrink-0 cursor-pointer ${
                activeTab === 'prayers' ? 'bg-cobalt text-white border-cobalt' : ''
              }`}
            >
              Ṣalāh analytics
            </button>

            <button
              type="button"
              data-testid="tab-istighfar"
              onClick={() => setActiveTab('istighfar')}
              className={`z-chip shrink-0 cursor-pointer flex items-center gap-2 ${
                activeTab === 'istighfar' ? 'bg-cobalt text-white border-cobalt' : ''
              }`}
            >
              <span>10k Istighfār</span>
              <span suppressHydrationWarning className="text-[11px] opacity-80 tabular-nums">
                {istighfarState.count.toLocaleString()}/10k
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('milestones')}
              className={`z-chip shrink-0 cursor-pointer flex items-center gap-2 ${
                activeTab === 'milestones' ? 'bg-cobalt text-white border-cobalt' : ''
              }`}
            >
              <span>Milestones</span>
              <span suppressHydrationWarning className="text-[11px] opacity-80 tabular-nums">
                {milestones.filter((m) => m.unlocked).length}/{milestones.length}
              </span>
            </button>
          </div>

          {/* -------------------- TAB 1: OVERVIEW (Mockup 14-insights) -------------------- */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Row 1: 4 Stat Tiles */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Monthly summary">
                <div className="z-tile p-5 space-y-1">
                  <div className="text-[12px] text-ink-3 font-medium">On time this period</div>
                  <div suppressHydrationWarning className="font-display text-[30px] sm:text-[34px] font-bold text-ink tabular-nums leading-tight">
                    {overallFulfillment}%
                  </div>
                  <div suppressHydrationWarning className="text-[12px] text-ink-3">
                    {consistencyScore}% overall score
                  </div>
                </div>

                <div className="z-tile p-5 space-y-1">
                  <div className="text-[12px] text-ink-3 font-medium">Longest streak</div>
                  <div suppressHydrationWarning className="font-display text-[30px] sm:text-[34px] font-bold text-ink tabular-nums leading-tight">
                    {longestStreak} days
                  </div>
                  <div className="text-[12px] text-ink-3">all five on time</div>
                </div>

                <div className="z-tile p-5 space-y-1">
                  <div className="text-[12px] text-ink-3 font-medium">Qur’an</div>
                  <div suppressHydrationWarning className="font-display text-[30px] sm:text-[34px] font-bold text-ink tabular-nums leading-tight">
                    {quranStats.completedSurahsCount}/114
                  </div>
                  <div suppressHydrationWarning className="text-[12px] text-ink-3">
                    {quranStats.totalAyahsRead.toLocaleString()} āyāt read
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('istighfar')}
                  className="z-tile p-5 space-y-1 text-left cursor-pointer hover:bg-tile-alt transition-colors"
                >
                  <div className="text-[12px] text-ink-3 font-medium">10k Istighfār</div>
                  <div suppressHydrationWarning className="font-display text-[30px] sm:text-[34px] font-bold text-ink tabular-nums leading-tight">
                    {istighfarState.count.toLocaleString()}
                  </div>
                  <div className="text-[12px] text-cobalt font-semibold">
                    Open devotion →
                  </div>
                </button>
              </section>

              {/* Row 2: 26-Week Diamond Heatmap + On-time by Prayer Bar Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <section className="lg:col-span-6 z-tile p-5 space-y-4">
                  <div>
                    <h2 className="font-display text-[19px] font-bold text-ink">
                      Prayers kept, last 26 weeks
                    </h2>
                    <p className="text-[12px] text-ink-2 mt-0.5">
                      Each diamond is a day. Darker means more prayed on time.
                    </p>
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="inline-grid grid-flow-col grid-rows-7 gap-[5px] p-1">
                      {heatmap182.map((cell) => {
                        const cls =
                          cell.count === 0
                            ? 'bg-tile-alt border border-hairline'
                            : cell.count <= 2
                              ? 'bg-cobalt-soft'
                              : cell.count <= 4
                                ? 'bg-cobalt/70'
                                : 'bg-cobalt-deep';
                        return (
                          <span
                            key={cell.date}
                            title={`${cell.date}: ${cell.count}/5 prayers on time`}
                            className={`h-[12px] w-[12px] rotate-45 rounded-[2px] block ${cls}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="lg:col-span-6 z-tile p-5 space-y-4 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-[19px] font-bold text-ink">
                      On time by prayer
                    </h2>
                    <p className="text-[12px] text-ink-2 mt-0.5">
                      {lowestPrayerName} is the one to work on.
                    </p>
                  </div>

                  <div className="grid grid-cols-5 gap-3 items-end pt-2">
                    {prayerOnTimeBars.map((bar) => {
                      const isLowest = bar.prayer === lowestPrayerName && bar.pct < 95;
                      const heightPct = Math.max(12, bar.pct);
                      return (
                        <div key={bar.prayer} className="flex flex-col items-center gap-2">
                          <div className="h-[150px] w-full flex items-end justify-center">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full max-w-[64px] rounded-[12px] transition-all ${
                                isLowest ? 'bg-saffron' : 'bg-cobalt'
                              }`}
                            />
                          </div>
                          <div className="text-center">
                            <div className="text-[12px] font-medium text-ink">{bar.prayer}</div>
                            <div className="text-[12px] font-bold text-ink tabular-nums">
                              {bar.pct}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Row 3: 3 Horizontal Progress Bar Tiles */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <section className="z-tile p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="font-bold text-ink">Qur’an Khatm</span>
                    <span suppressHydrationWarning className="text-[12px] text-ink-2 tabular-nums">
                      {quranStats.completedSurahsCount} of 114 sūrahs
                    </span>
                  </div>
                  <div className="z-bar">
                    <span suppressHydrationWarning style={{ width: `${Math.max(2, quranStats.khatmProgressPct)}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => openLogModal(1)}
                      className="font-bold text-cobalt hover:underline cursor-pointer"
                    >
                      Log reading
                    </button>
                    <button
                      type="button"
                      onClick={openChecklistModal}
                      className="text-ink-2 hover:text-ink cursor-pointer"
                    >
                      Offline checklist
                    </button>
                  </div>
                </section>

                <section className="z-tile p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="font-bold text-ink">10,000 Istighfār</span>
                    <span suppressHydrationWarning className="text-[12px] text-ink-2 tabular-nums">
                      {istighfarState.count.toLocaleString()} of 10,000
                    </span>
                  </div>
                  <div className="z-bar">
                    <span
                      suppressHydrationWarning
                      style={{
                        width: `${Math.max(
                          2,
                          Math.min(100, Math.round((istighfarState.count / istighfarState.target) * 100)),
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => setActiveTab('istighfar')}
                      className="font-bold text-cobalt hover:underline cursor-pointer"
                    >
                      Open 10k tab
                    </button>
                    <Link href="/adhkar#istighfar-10k" className="text-ink-2 hover:text-ink no-underline">
                      Adhkār card
                    </Link>
                  </div>
                </section>

                <section className="z-tile p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="font-bold text-ink">Fajr &amp; Sunnah rate</span>
                    <span suppressHydrationWarning className="text-[12px] text-ink-2 tabular-nums">
                      Fajr {fajrOnTimeRate}% · {sunnahCount} sunnah
                    </span>
                  </div>
                  <div className="z-bar">
                    <span suppressHydrationWarning style={{ width: `${Math.max(2, fajrOnTimeRate)}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => setActiveTab('prayers')}
                      className="font-bold text-cobalt hover:underline cursor-pointer"
                    >
                      Full Ṣalāh breakdown
                    </button>
                    <span className="text-ink-3 tabular-nums">{jamahCount} jamā‘ah</span>
                  </div>
                </section>
              </div>

              {/* Daily Trend Chart in Zellige Cobalt */}
              <section className="z-tile p-5 sm:p-6">
                <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[17px] font-bold text-ink">
                      Daily consistency trend
                    </h2>
                    <p className="text-[12px] text-ink-2">
                      Daily score across the past {daysCount} days
                    </p>
                  </div>
                </div>

                <div className="h-56 w-full">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(11,22,51,0.08)'}
                        />
                        <XAxis
                          dataKey="label"
                          stroke={dark ? '#94A3C2' : '#7E8BA8'}
                          fontSize={11}
                          tickLine={false}
                        />
                        <YAxis
                          stroke={dark ? '#94A3C2' : '#7E8BA8'}
                          fontSize={11}
                          domain={[0, 100]}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length || !payload[0]?.payload) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="rounded-[12px] border border-hairline bg-tile p-3 shadow-dialog">
                                <p className="text-xs font-bold text-ink">{d.label}</p>
                                <p className="text-sm font-bold text-cobalt">{d.score}% score</p>
                                <p className="text-[11px] text-ink-2 mt-0.5">
                                  {d.fard}/5 farḍ · {d.jamah} jamā‘ah · {d.sunnah} sunnah
                                </p>
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          stroke="#24468E"
                          strokeWidth={2.5}
                          fillOpacity={0.18}
                          fill="#24468E"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full rounded-[14px] bg-tile-alt" />
                  )}
                </div>
              </section>
            </div>
          )}

        {/* -------------------- TAB 2: QUR’AN TRACKER -------------------- */}
        {activeTab === 'quran' && (
          <div className="space-y-8">
            {/* Quran Hero Dashboard Card */}
            <section className={`${cardClass} p-6 relative overflow-hidden`}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>KHATM OF THE HOLY QUR’AN</span>
                  </div>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[var(--app-ink)]">
                    Qur’an Journey & Reading Tracker
                  </h2>
                  <p className="mt-1 text-xs text-[var(--app-muted)] max-w-xl">
                    Log reading sessions with exact Surahs and Ayahs range, mark offline read Surahs,
                    and watch your completion climb towards the full 114 Surahs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openLogModal(1)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-800 px-5 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition-all dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Log Reading Session</span>
                  </button>
                  <button
                    type="button"
                    onClick={openChecklistModal}
                    className="inline-flex items-center gap-2 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] px-5 py-3 text-xs font-bold text-[var(--app-ink)] shadow-xs hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                  >
                    <ListChecks className="h-4 w-4 text-emerald-600" />
                    <span>Check Offline Surahs</span>
                  </button>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[var(--app-line)] pt-6">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                    Khatm Completed
                  </span>
                  <div suppressHydrationWarning className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {quranStats.khatmProgressPct}%
                  </div>
                  <p suppressHydrationWarning className="text-[11px] text-[var(--app-muted)]">
                    {quranStats.completedSurahsCount} of 114 Surahs
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                    Total Ayahs Read
                  </span>
                  <div suppressHydrationWarning className="mt-1 text-2xl sm:text-3xl font-extrabold text-[var(--app-ink)]">
                    {quranStats.totalAyahsRead.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-[var(--app-muted)]">
                    out of 6,236 Ayahs
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                    Daily Pace
                  </span>
                  <div suppressHydrationWarning className="mt-1 text-2xl sm:text-3xl font-extrabold text-teal-600 dark:text-teal-300">
                    {avgAyahsPerDay}
                  </div>
                  <p className="text-[11px] text-[var(--app-muted)]">Ayahs / day in {daysCount}d</p>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                    Surahs Remaining
                  </span>
                  <div suppressHydrationWarning className="mt-1 text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-300">
                    {114 - quranStats.completedSurahsCount}
                  </div>
                  <p className="text-[11px] text-[var(--app-muted)]">to complete Khatm</p>
                </div>
              </div>

              {/* Progress Bar with markers */}
              <div className="mt-6">
                <div suppressHydrationWarning className="flex items-center justify-between text-xs text-[var(--app-muted)] mb-1.5 font-medium">
                  <span>Al-Fātihah (Surah 1)</span>
                  <span suppressHydrationWarning className="font-bold text-[var(--app-ink)]">
                    {quranStats.completedSurahsCount}/114 Surahs
                  </span>
                  <span>An-Nās (Surah 114)</span>
                </div>
                <div className="h-3 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden shadow-inner">
                  <div
                    suppressHydrationWarning
                    className="h-full bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 rounded-full transition-all duration-700"
                    style={{ width: `${Math.max(1, quranStats.khatmProgressPct)}%` }}
                  />
                </div>
              </div>
            </section>

            {/* Daily Ayahs Read Chart */}
            <section className={`${cardClass} p-6`}>
              <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[var(--app-ink)]">
                    Daily Ayahs Read ({daysCount} Days)
                  </h3>
                  <p className="text-xs text-[var(--app-muted)]">
                    Volume of Qur’an recitation logged per day
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>Ayahs Recited</span>
                </div>
              </div>

              <div className="h-64 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={quranStats.dailyTrend}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}
                      />
                      <XAxis
                        dataKey="date"
                        stroke={dark ? '#78716c' : '#a8a29e'}
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(val) =>
                          formatSafeDate(String(val), { month: 'short', day: 'numeric' }, String(val))
                        }
                      />
                      <YAxis
                        stroke={dark ? '#78716c' : '#a8a29e'}
                        fontSize={11}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length || !payload[0]?.payload) return null;
                          const d = payload[0].payload;
                          const dateLabel = formatSafeDate(d?.date, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          });
                          return (
                            <div className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3 shadow-lg">
                              <p className="text-xs font-bold text-[var(--app-ink)]">
                                {dateLabel}
                              </p>
                              <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
                                {d.ayahs} Ayahs Read
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="ayahs"
                        fill={dark ? '#34d399' : '#059669'}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
                )}
              </div>
            </section>

            {/* Visual 114 Surahs Grid */}
            <section className={`${cardClass} p-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-extrabold text-[var(--app-ink)]">
                    All 114 Surahs Grid
                  </h3>
                  <p className="text-xs text-[var(--app-muted)]">
                    Click any Surah to quickly log reading or toggle completion status.
                  </p>
                </div>

                {/* Filter chips */}
                <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-1">
                  <button
                    type="button"
                    onClick={() => setSurahFilter('all')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      surahFilter === 'all'
                        ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-xs'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
                    }`}
                  >
                    All (114)
                  </button>
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSurahFilter('completed')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      surahFilter === 'completed'
                        ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-xs'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
                    }`}
                  >
                    Completed ({quranStats.completedSurahsCount})
                  </button>
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSurahFilter('remaining')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      surahFilter === 'remaining'
                        ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-xs'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
                    }`}
                  >
                    Remaining ({114 - quranStats.completedSurahsCount})
                  </button>
                </div>
              </div>

              {/* Grid representation */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-[480px] overflow-y-auto p-1 pr-2">
                {filteredSurahsList.map((surah) => {
                  const status = quranStats.surahProgressMap[surah.number];
                  const isCompleted = status?.completed;

                  return (
                    <button
                      key={surah.number}
                      type="button"
                      onClick={() => openLogModal(surah.number)}
                      title={`Click to log reading for Surah ${surah.englishName}`}
                      className={`group relative flex flex-col justify-between p-3 rounded-2xl border text-left transition-all hover:scale-[1.02] ${
                        isCompleted
                          ? 'border-emerald-500/40 bg-emerald-500/10 shadow-xs'
                          : 'border-[var(--app-line)] bg-black/5 dark:bg-white/5 hover:border-emerald-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 w-full">
                        <span
                          className={`grid h-6 w-6 place-items-center rounded-lg text-[10px] font-extrabold ${
                            isCompleted
                              ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950'
                              : 'bg-black/10 dark:bg-white/10 text-[var(--app-ink)]'
                          }`}
                        >
                          {surah.number}
                        </span>
                        {isCompleted ? (
                          <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Check className="h-3 w-3 stroke-[3]" />
                            <span>Done</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-[var(--app-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
                            Log +
                          </span>
                        )}
                      </div>

                      <div className="mt-2">
                        <p className="text-xs font-bold text-[var(--app-ink)] truncate">
                          {surah.englishName}
                        </p>
                        <p className="text-[10px] text-[var(--app-muted)] truncate font-arabic">
                          {surah.name} · {surah.numberOfAyahs}a
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Reading Sessions History */}
            <section className={`${cardClass} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-extrabold text-[var(--app-ink)]">
                    Recent Reading Logs
                  </h3>
                  <p className="text-xs text-[var(--app-muted)]">
                    Detailed record of your recitation entries
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openLogModal(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-line)] px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Entry</span>
                </button>
              </div>

              {quranTrackerData.logs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--app-line)] p-8 text-center">
                  <BookOpen className="h-8 w-8 mx-auto text-[var(--app-muted)] opacity-40 mb-2" />
                  <p className="text-sm font-bold text-[var(--app-ink)]">No reading logs yet</p>
                  <p className="text-xs text-[var(--app-muted)] mt-1 max-w-sm mx-auto">
                    Start recording your daily Qur’an recitation, or mark Surahs you already read offline.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => openLogModal(1)}
                      className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white dark:bg-emerald-400 dark:text-emerald-950"
                    >
                      Log First Session
                    </button>
                    <button
                      type="button"
                      onClick={openChecklistModal}
                      className="rounded-xl border border-[var(--app-line)] px-4 py-2 text-xs font-bold text-[var(--app-ink)]"
                    >
                      Check Offline Surahs
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {quranTrackerData.logs.slice(0, 30).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--app-line)] bg-black/5 dark:bg-white/5 hover:border-emerald-500/20 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                          {log.surahNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-bold text-[var(--app-ink)] truncate">
                              {log.surahName}
                            </strong>
                            <span className="text-[11px] text-[var(--app-muted)] font-arabic">
                              {log.surahArabicName}
                            </span>
                            {log.isCompletedSurah && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">
                                Full Surah
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--app-muted)] mt-0.5">
                            Ayahs {log.fromAyah} - {log.toAyah} ({log.ayahsCount} Ayahs) ·{' '}
                            {log.date}
                            {log.notes ? ` · “${log.notes}”` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        title="Delete reading log"
                        className="p-2 text-stone-400 hover:text-red-500 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* -------------------- TAB 3: SALAH ANALYTICS -------------------- */}
        {activeTab === 'prayers' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Stacked Breakdown by Prayer */}
              <section className={`${cardClass} p-6 flex flex-col justify-between`}>
                <div>
                  <h2 className="text-base font-extrabold text-[var(--app-ink)] mb-1">
                    Prayer-by-Prayer Fulfillment
                  </h2>
                  <p className="text-xs text-[var(--app-muted)] mb-4">
                    Percentage breakdown of each Farḍ prayer over the selected period
                  </p>

                  <div className="h-60 w-full">
                    {mounted ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={prayerStats}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}
                          />
                          <XAxis
                            dataKey="prayer"
                            stroke={dark ? '#78716c' : '#a8a29e'}
                            fontSize={11}
                            tickLine={false}
                          />
                          <YAxis
                            stroke={dark ? '#78716c' : '#a8a29e'}
                            fontSize={11}
                            domain={[0, 100]}
                            tickLine={false}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length || !payload[0]?.payload) return null;
                              const d = payload[0].payload;
                              return (
                                <div className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3 shadow-lg">
                                  <p className="text-xs font-bold text-[var(--app-ink)]">
                                    {typeof d.prayer === 'object' ? d.prayer?.en : d.prayer}
                                  </p>
                                  <p className="text-xs text-emerald-600 font-semibold">
                                    Prayed: {d.prayed}%
                                  </p>
                                  <p className="text-xs text-purple-600 font-semibold">
                                    Jamā‘ah: {d.jamah}%
                                  </p>
                                  <p className="text-xs text-amber-600 font-semibold">
                                    Delayed: {d.delayed}%
                                  </p>
                                  <p className="text-xs text-red-500 font-semibold">
                                    Missed: {d.missed}%
                                  </p>
                                </div>
                              );
                            }}
                          />
                          <Legend
                            verticalAlign="top"
                            height={36}
                            formatter={(val) => (
                              <span className="text-xs font-medium capitalize">{val}</span>
                            )}
                          />
                          <Bar
                            dataKey="jamah"
                            stackId="a"
                            fill="#18336B"
                            name="Jamā‘ah"
                            radius={[0, 0, 0, 0]}
                          />
                          <Bar
                            dataKey="prayed"
                            stackId="a"
                            fill="#24468E"
                            name="Prayed"
                            radius={[0, 0, 0, 0]}
                          />
                          <Bar
                            dataKey="delayed"
                            stackId="a"
                            fill="#F2B705"
                            name="Delayed"
                            radius={[0, 0, 0, 0]}
                          />
                          <Bar
                            dataKey="missed"
                            stackId="a"
                            fill="#C83E4D"
                            name="Missed"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[var(--app-line)] flex items-center justify-between text-xs text-[var(--app-muted)]">
                  <span>Goal: 100% Farḍ fulfillment</span>
                  <Link
                    href="/salah"
                    className="font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                  >
                    Update today’s Ṣalāh →
                  </Link>
                </div>
              </section>

              {/* Actionable Spiritual Insights */}
              <section className={`${cardClass} p-6 flex flex-col justify-between`}>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    <h2 className="text-base font-extrabold text-[var(--app-ink)]">
                      Personalized Spiritual Guidance
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--app-muted)] mb-4">
                    Tailored reflections generated directly from your practice records
                  </p>

                  <div className="space-y-3">
                    {insightsList.length > 0 ? (
                      insightsList.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <div
                            key={item.id}
                            className="flex items-start gap-3.5 rounded-2xl border border-[var(--app-line)] bg-black/5 dark:bg-white/5 p-4"
                          >
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                              <ItemIcon className="h-4 w-4" />
                            </span>
                            <div>
                              <h3 className="text-xs font-bold text-[var(--app-ink)]">
                                {item.title}
                              </h3>
                              <p className="mt-0.5 text-xs text-[var(--app-muted)] leading-relaxed">
                                {item.text}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[var(--app-line)] p-6 text-center text-xs text-[var(--app-muted)]">
                        Begin logging your prayers on the Ṣalāh tracker to unlock personalized
                        insights and trend analysis.
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[var(--app-line)] flex items-center justify-between text-xs text-[var(--app-muted)]">
                  <span>“The most beloved deeds to Allah are those done regularly, even if small.”</span>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* -------------------- TAB: 10K ISTIGHFĀR SANCTUARY -------------------- */}
        {activeTab === 'istighfar' && (
          <div className="space-y-6">
            {/* Istighfar Hero Header */}
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <span className="z-eyebrow text-cobalt">Sanctuary of Repentance &amp; Rizq</span>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                    10,000 Istighfār Spiritual Insights
                  </h2>
                  <p className="mt-1 text-sm text-ink-2 max-w-2xl leading-relaxed">
                    Persistent seeking of forgiveness brings tranquility, sustenance, and relief from worldly anxiety.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 flex-wrap">
                  <Link
                    href="/adhkar#istighfar-10k"
                    className="inline-flex items-center gap-2 rounded-full bg-cobalt px-5 py-2.5 text-xs font-bold text-white hover:bg-cobalt-deep no-underline"
                  >
                    <span>Open Adhkār Sanctuary</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* KPI Metrics Grid */}
              <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-[16px] border border-hairline bg-tile-alt p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Devotion Progress
                  </span>
                  <div
                    suppressHydrationWarning
                    data-testid="insights-istighfar-progress"
                    className="mt-2 font-display text-2xl font-bold text-cobalt tabular-nums"
                  >
                    {istighfarState.count.toLocaleString()}
                    <span className="text-xs font-normal text-ink-3 ml-1">/ 10,000</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-2">
                    <span>
                      {Math.min(100, Math.round((istighfarState.count / istighfarState.target) * 100))}% Goal Reached
                    </span>
                    <span>{Math.max(0, istighfarState.target - istighfarState.count).toLocaleString()} left</span>
                  </div>
                </div>

                <div className="rounded-[16px] border border-hairline bg-tile-alt p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Completed 10k Cycles
                  </span>
                  <div
                    suppressHydrationWarning
                    className="mt-2 font-display text-2xl font-bold text-ink tabular-nums"
                  >
                    {istighfarState.completedRounds}
                    <span className="text-xs font-normal text-ink-3 ml-1">Khatms</span>
                  </div>
                  <p className="mt-2 text-[11px] text-ink-2">
                    {istighfarState.completedRounds > 0
                      ? 'Māshā’Allāh! Completed full 10,000 sets.'
                      : 'Working towards your first 10,000 milestone.'}
                  </p>
                </div>

                <div className="rounded-[16px] border border-hairline bg-tile-alt p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Active Formula
                  </span>
                  <div className="mt-1 font-quran text-xl text-ink truncate" dir="rtl" lang="ar">
                    {ISTIGHFAR_FORMULAS.find((f) => f.id === istighfarState.selectedFormulaId)?.ar ||
                      ISTIGHFAR_FORMULAS[0].ar}
                  </div>
                  <p className="mt-1 text-[11px] text-cobalt font-semibold truncate">
                    {ISTIGHFAR_FORMULAS.find((f) => f.id === istighfarState.selectedFormulaId)?.transliteration ||
                      ISTIGHFAR_FORMULAS[0].transliteration}
                  </p>
                </div>

                <div className="rounded-[16px] border border-hairline bg-tile-alt p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Current Milestone
                  </span>
                  <div className="mt-2 text-sm font-bold text-ink truncate">
                    {(() => {
                      const passed = ISTIGHFAR_MILESTONES.filter((m) => istighfarState.count >= m.count);
                      return passed.length > 0 ? passed[passed.length - 1].title : 'Starting Devotion';
                    })()}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-2 truncate">
                    {(() => {
                      const passed = ISTIGHFAR_MILESTONES.filter((m) => istighfarState.count >= m.count);
                      return passed.length > 0 ? passed[passed.length - 1].reflection : 'Begin reciting Astaghfirullāh.';
                    })()}
                  </p>
                </div>
              </div>
            </section>

            {/* Interactive Tasbeeh Counter Bead Dial inside Insights */}
            <section className={`${cardClass} p-6 sm:p-8 flex flex-col items-center justify-center`}>
              <div className="w-full flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    Interactive Tasbīḥ Counter
                  </h3>
                  <p className="text-xs text-ink-2">
                    Tap to add invocations right here or choose your multiplier
                  </p>
                </div>
                <span className="text-xs font-bold text-cobalt tabular-nums">
                  {Math.min(100, Math.round((istighfarState.count / istighfarState.target) * 100))}% of 10,000
                </span>
              </div>

              <div className="my-4 flex flex-col items-center justify-center">
                <div className="relative flex h-56 w-56 sm:h-64 sm:w-64 select-none items-center justify-center touch-manipulation">
                  <svg
                    className="absolute inset-0 h-full w-full pointer-events-none select-none overflow-visible"
                    viewBox="0 0 200 200"
                    aria-hidden="true"
                  >
                    <circle
                      cx="100"
                      cy="100"
                      r="86"
                      fill="none"
                      stroke="currentColor"
                      className="text-cobalt-soft"
                      strokeWidth="4"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="86"
                      fill="none"
                      stroke="#24468E"
                      strokeWidth="5"
                      strokeLinecap="round"
                      className="transition-all duration-300 -rotate-90 origin-center"
                      style={{
                        strokeDasharray: '540.35',
                        strokeDashoffset: `${540.35 - (540.35 * Math.min(100, Math.round((istighfarState.count / istighfarState.target) * 100))) / 100}`,
                      }}
                    />
                    {Array.from({ length: 10 }, (_, i) => {
                      const angle = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / 10;
                      const x = 100 + 86 * Math.cos(angle);
                      const y = 100 + 86 * Math.sin(angle);
                      const mark = (i + 1) * 1000;
                      const isReached = istighfarState.count >= mark;
                      return (
                        <circle
                          key={mark}
                          cx={x}
                          cy={y}
                          r={isReached ? 4.5 : 2.5}
                          fill={isReached ? '#F2B705' : '#94A3C2'}
                        />
                      );
                    })}
                  </svg>

                  <button
                    type="button"
                    data-testid="insights-istighfar-tasbeeh-btn"
                    onClick={() => {
                      incrementIstighfar10k(istighfarTapStep);
                      if (istighfarTapStep === 1) playBeadClick();
                      else playComplete();
                      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                        try {
                          navigator.vibrate(15);
                        } catch {}
                      }
                      setIstighfarState(loadIstighfar10kState());
                    }}
                    aria-label={`Tap button to seek forgiveness: ${istighfarState.count} of ${istighfarState.target}`}
                    className="relative z-10 flex h-40 w-40 sm:h-44 sm:w-44 flex-col items-center justify-center rounded-full bg-cobalt-deep text-white cursor-pointer border-2 border-saffron select-none hover:bg-cobalt transition-colors"
                  >
                    <span className="font-quran text-base text-saffron" dir="rtl" lang="ar">
                      أَسْتَغْفِرُ اللَّهَ
                    </span>
                    <span suppressHydrationWarning className="font-display text-3xl sm:text-4xl font-bold tracking-tight tabular-nums my-0.5">
                      {istighfarState.count.toLocaleString()}
                    </span>
                    <span className="text-[11px] uppercase font-semibold tracking-wider text-white/80">
                      of 10,000
                    </span>
                    <span className="mt-1 rounded-full bg-saffron px-2.5 py-0.5 text-[10px] font-bold text-on-saffron tracking-wider uppercase">
                      +{istighfarTapStep} Tap
                    </span>
                  </button>
                </div>

                {/* Step Multipliers */}
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink-2">Multiplier:</span>
                  <div className="inline-flex rounded-full border border-hairline bg-tile-alt p-1 text-xs gap-1">
                    {[1, 10, 33, 100].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setIstighfarTapStep(s)}
                        className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                          istighfarTapStep === s
                            ? 'bg-cobalt text-white'
                            : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        +{s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Milestones Progression Roadmap */}
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    10,000 Spiritual Milestone Roadmap
                  </h3>
                  <p className="text-xs text-ink-2">
                    5 sacred checkpoints marking the ascent from repentance to serenity
                  </p>
                </div>
                <span className="text-xs font-bold text-cobalt tabular-nums">
                  {ISTIGHFAR_MILESTONES.filter((m) => istighfarState.count >= m.count).length} / 5 Achieved
                </span>
              </div>

              <div className="space-y-3">
                {ISTIGHFAR_MILESTONES.map((m) => {
                  const isUnlocked = istighfarState.count >= m.count;
                  const stepPct = Math.min(100, Math.round((istighfarState.count / m.count) * 100));

                  return (
                    <div
                      key={m.count}
                      className={`rounded-[16px] border p-4 ${
                        isUnlocked
                          ? 'border-cobalt/35 bg-cobalt-soft'
                          : 'border-hairline bg-tile-alt'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <KhatamStar state={isUnlocked ? 'prayed' : 'later'} size={22} className="shrink-0" />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-ink">{m.title}</h4>
                              <span className="font-quran text-sm text-cobalt" dir="rtl" lang="ar">
                                {m.titleAr}
                              </span>
                            </div>
                            <p className="text-xs text-ink-2 mt-0.5">{m.reflection}</p>
                          </div>
                        </div>

                        <span className="font-mono text-xs font-bold text-cobalt sm:self-auto self-end tabular-nums">
                          {m.count.toLocaleString()} Invocations
                        </span>
                      </div>

                      {!isUnlocked && (
                        <div className="z-bar mt-3">
                          <span style={{ width: `${stepPct}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Daily Seeking-Forgiveness Activity History */}
            <section className={`${cardClass} p-6 sm:p-8`}>
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-ink">
                  Recent Istighfār Devotion Activity
                </h3>
                <p className="text-xs text-ink-2">
                  Invocations recorded day by day locally and synced when signed in
                </p>
              </div>

              {Object.keys(istighfarState.dailyHistory || {}).length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {Object.entries(istighfarState.dailyHistory)
                    .slice(-6)
                    .map(([date, cnt]) => (
                      <div
                        key={date}
                        className="rounded-[14px] border border-hairline bg-tile-alt p-3 text-center"
                      >
                        <span className="text-[11px] font-mono text-ink-3 block">{date}</span>
                        <strong className="text-base font-bold text-cobalt font-mono block mt-1">
                          +{cnt.toLocaleString()}
                        </strong>
                        <span className="text-[11px] text-ink-2">Invocations</span>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-xs text-ink-2">
                  No previous days recorded yet. Today&apos;s invocations will appear here.
                </p>
              )}
            </section>

            {/* Scriptural Virtues */}
            <section className={`${cardClass} p-6 sm:p-8 space-y-4`}>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  Authenticated Scriptural Virtues of Istighfār
                </h3>
                <p className="text-xs text-ink-2">
                  Citations from the Holy Qur’an and authentic Hadith literature
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ISTIGHFAR_VIRTUES.map((virtue) => (
                  <article
                    key={virtue.id}
                    className="rounded-[16px] border border-hairline bg-tile-alt p-5 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-cobalt">{virtue.source}</span>
                      <span className="rounded-full border border-hairline px-2 py-0.5 text-[10px] font-mono uppercase text-ink-3">
                        {virtue.category}
                      </span>
                    </div>

                    {virtue.arabic && (
                      <p
                        className="font-quran text-base text-ink leading-relaxed text-right"
                        dir="rtl"
                        lang="ar"
                        translate="no"
                      >
                        {virtue.arabic}
                      </p>
                    )}

                    <p className="text-ink leading-relaxed">{virtue.text}</p>

                    <div className="rounded-[12px] bg-saffron-soft border border-saffron/40 p-2.5 text-ink">
                      <strong>Benefit: </strong>
                      {virtue.benefit}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* -------------------- TAB 4: MILESTONES & BADGES -------------------- */}
        {activeTab === 'milestones' && (
          <section className={`${cardClass} p-6`}>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Spiritual Milestones &amp; Badges
                </h2>
                <p className="text-xs text-ink-2">
                  Celebrate consistency in Ṣalāh, Adhkār, and Qur’an recitation
                </p>
              </div>
              <span suppressHydrationWarning className="text-xs font-bold text-cobalt tabular-nums">
                {milestones.filter((m) => m.unlocked).length} / {milestones.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  suppressHydrationWarning
                  className={`flex flex-col items-center text-center p-4 rounded-[18px] border ${
                    m.unlocked
                      ? 'border-cobalt/35 bg-cobalt-soft'
                      : 'border-hairline bg-tile-alt opacity-70'
                  }`}
                >
                  <KhatamStar
                    state={m.unlocked ? 'prayed' : 'later'}
                    size={28}
                    className="mb-3"
                  />
                  <strong className="text-xs font-bold text-ink">{m.title}</strong>
                  <span className="mt-1 text-[11px] text-ink-2 leading-tight">{m.desc}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Quran Tracker Modal */}
        <QuranTrackerModal
          dark={dark}
          isOpen={quranModalOpen}
          onClose={() => setQuranModalOpen(false)}
          onSaved={() => setQuranTrackerData(getQuranTrackerData())}
          initialSurahNumber={quranModalSurah}
          initialTab={quranModalTab}
        />
        </main>
      </AppShell>
    </div>
  );
}

export default InsightsView;
