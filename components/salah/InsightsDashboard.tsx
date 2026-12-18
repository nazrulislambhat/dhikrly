'use client';

import { useMemo, useState, useEffect, useSyncExternalStore } from 'react';
import {
  Area,
  AreaChart,
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getRecentLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import { formatSafeDate } from '@/lib/dates';
import type { WeekBar } from '@/types/salah';
import { Mark, type MarkState } from '@/components/ui/Mark';

interface InsightsDashboardProps { dark: boolean; }

const subscribeNoop = () => () => {};

export default function InsightsDashboard({ dark }: InsightsDashboardProps) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:salah-logs-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:salah-logs-updated', onUpdate);
  }, []);

  const { weekBars, monthTrend, insights, stats } = useMemo(() => {
    const logs30 = getRecentLogs(30);
    const logs7  = getRecentLogs(7);

    const weekBars: WeekBar[] = logs7.map((log) => {
      const prayers = Object.values(log.prayers ?? {});
      const fard = prayers.filter((p) => isPrayed(p)).length;
      const jamah = prayers.filter((p) => p === 'jamah').length;
      const sunnah = Object.values(log.sunnah ?? {}).filter(Boolean).length;
      const label = formatSafeDate(log.date, { weekday: 'short' }, log.date);
      return { label, date: log.date, fard, sunnah, jamah };
    });

    const monthTrend = logs30.map((log) => ({
      label: formatSafeDate(log.date, { month: 'short', day: 'numeric' }, log.date),
      score: Math.round(computeDayScore(log) * 100),
    }));

    const avg30 = logs30.reduce((s, l) => s + computeDayScore(l), 0) / 30;
    const avg7  = logs7.reduce((s, l) => s + computeDayScore(l), 0) / 7;
    const perfect30 = logs30.filter((l) => computeDayScore(l) === 1).length;

    const fajrOnTime30 = logs30.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const tahajjudDays = logs30.filter((l) => l.tahajjud?.prayed).length;

    const fajrThisWeek = logs7.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const prevWeek = getRecentLogs(14).slice(0, 7);
    const fajrLastWeek = prevWeek.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;

    const list: { id: string; text: string; star: MarkState }[] = [];

    if (fajrOnTime30 > 0) {
      const pct = Math.round((fajrOnTime30 / 30) * 100);
      list.push({
        id: 'fajr',
        star: pct >= 70 ? 'prayed' : pct >= 40 ? 'next' : 'later',
        text: `You prayed Fajr on time ${pct}% of the past 30 days.`,
      });
    }

    if (fajrThisWeek > fajrLastWeek) {
      list.push({
        id: 'fajr-trend',
        star: 'qibla',
        text: `Fajr improved this week (${fajrThisWeek}/7 vs ${fajrLastWeek}/7 last week).`,
      });
    }

    if (tahajjudDays > 0) {
      list.push({
        id: 'tahajjud',
        star: 'prayed',
        text: `You prayed Tahajjud ${tahajjudDays} night${tahajjudDays > 1 ? 's' : ''} this month.`,
      });
    } else {
      list.push({
        id: 'tahajjud-tip',
        star: 'next',
        text: 'Try Tahajjud tonight — the last third begins before Fajr.',
      });
    }

    if (perfect30 > 0) {
      list.push({
        id: 'perfect',
        star: 'qibla',
        text: `${perfect30} full day${perfect30 > 1 ? 's' : ''} this month with all five prayers.`,
      });
    }

    return {
      weekBars,
      monthTrend,
      insights: list,
      stats: { avg30, avg7, perfect30, fajrOnTime30 },
    };
  // dataVersion re-reads storage after a sync event.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion]);

  const axisColor = dark ? '#7E95CE' : '#7382A6';
  const gridColor = dark ? 'rgba(255,255,255,0.08)' : 'rgba(14,31,77,0.08)';
  const cobaltFill = dark ? '#84A4FF' : '#204BB3';
  const saffronFill = dark ? '#FEC83D' : '#F5B400';

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div suppressHydrationWarning className="grid grid-cols-3 gap-3">
        {[
          { label: '30d avg', value: `${Math.round(stats.avg30 * 100)}%` },
          { label: 'This week', value: `${Math.round(stats.avg7 * 100)}%` },
          { label: 'All-five days', value: stats.perfect30 },
        ].map((s) => (
          <div key={s.label} suppressHydrationWarning className="z-tile p-4 text-center">
            <div suppressHydrationWarning className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-ink">
              {s.value}
            </div>
            <div className="mt-1 text-xs text-ink-3">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Weekly bar chart */}
      <div className="z-tile p-5">
        <div className="mb-4">
          <h2 className="font-sans text-base font-semibold text-ink">This week</h2>
          <p className="mt-0.5 text-xs text-ink-3">Daily prayers recorded</p>
        </div>
        <div className="h-40 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekBars} barGap={2} barCategoryGap="22%">
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} hide />
                <Tooltip
                  contentStyle={{
                    background: dark ? '#112047' : '#FFFFFF',
                    border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(14,31,77,0.12)'}`,
                    borderRadius: 14,
                    fontSize: 12,
                    color: dark ? '#EDF2FF' : '#0E1F4D',
                  }}
                  cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(32,75,179,0.05)' }}
                />
                <Bar dataKey="fard" name="Farḍ" maxBarSize={28} radius={[8, 8, 8, 8]}>
                  {weekBars.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.fard === 5
                          ? cobaltFill
                          : entry.fard >= 3
                            ? saffronFill
                            : dark ? '#203775' : '#D5E0FB'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-[14px] bg-bg animate-pulse" />
          )}
        </div>
      </div>

      {/* 30-day area chart */}
      <div className="z-tile p-5">
        <div className="mb-3">
          <h2 className="font-sans text-base font-semibold text-ink">Prayer rhythm</h2>
          <p className="mt-0.5 text-xs text-ink-3">Consistency across the last 30 days</p>
        </div>
        <div className="h-44 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthTrend} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="4 5" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} interval={6} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Prayers kept']}
                  contentStyle={{
                    background: dark ? '#112047' : '#FFFFFF',
                    border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(14,31,77,0.12)'}`,
                    borderRadius: 14,
                    fontSize: 12,
                    color: dark ? '#EDF2FF' : '#0E1F4D',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke={cobaltFill}
                  strokeWidth={2.5}
                  fill={cobaltFill}
                  fillOpacity={0.14}
                  activeDot={{ r: 4, fill: saffronFill }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-[14px] bg-bg animate-pulse" />
          )}
        </div>
      </div>

      {/* Insights list */}
      <div className="z-tile p-5">
        <h3 className="font-sans text-base font-semibold text-ink mb-3">Notes</h3>
        <div className="divide-y divide-line">
          {insights.map((ins) => (
            <div key={ins.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
              <Mark state={ins.star} size={18} className="mt-0.5 shrink-0" />
              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                {ins.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
