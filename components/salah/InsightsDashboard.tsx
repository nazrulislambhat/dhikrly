'use client';

import { useMemo, useState, useEffect } from 'react';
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
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { getRecentLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import { formatSafeDate } from '@/lib/dates';
import type { WeekBar } from '@/types/salah';

interface InsightsDashboardProps { dark: boolean; }

export default function InsightsDashboard({ dark }: InsightsDashboardProps) {
  const [mounted, setMounted] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:salah-logs-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:salah-logs-updated', onUpdate);
  }, []);

  const { weekBars, monthTrend, insights, stats } = useMemo(() => {
    const logs30 = getRecentLogs(30);
    const logs7  = getRecentLogs(7);

    // Week bars
    const weekBars: WeekBar[] = logs7.map((log) => {
      const prayers = Object.values(log.prayers ?? {});
      const fard = prayers.filter((p) => isPrayed(p)).length;
      const jamah = prayers.filter((p) => p === 'jamah').length;
      const sunnah = Object.values(log.sunnah ?? {}).filter(Boolean).length;
      const label = formatSafeDate(log.date, { weekday: 'short' }, log.date);
      return {
        label,
        date: log.date,
        fard, sunnah, jamah,
      };
    });

    const monthTrend = logs30.map((log) => ({
      label: formatSafeDate(log.date, { month: 'short', day: 'numeric' }, log.date),
      score: Math.round(computeDayScore(log) * 100),
    }));

    // Stats
    const avg30 = logs30.reduce((s, l) => s + computeDayScore(l), 0) / 30;
    const avg7  = logs7.reduce((s, l) => s + computeDayScore(l), 0) / 7;
    const perfect30 = logs30.filter((l) => computeDayScore(l) === 1).length;

    const fajrOnTime30 = logs30.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const tahajjudDays = logs30.filter((l) => l.tahajjud?.prayed).length;

    // Fajr rate this vs last week
    const fajrThisWeek = logs7.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const prevWeek = getRecentLogs(14).slice(0, 7);
    const fajrLastWeek = prevWeek.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;

    const insights = [];

    if (fajrOnTime30 > 0) {
      const pct = Math.round((fajrOnTime30 / 30) * 100);
      insights.push({
        id: 'fajr',
        text: `You prayed Fajr on time ${pct}% of the past 30 days`,
        type: pct >= 70 ? 'positive' : pct >= 40 ? 'neutral' : 'tip',
      });
    }

    if (fajrThisWeek > fajrLastWeek) {
      insights.push({
        id: 'fajr-trend',
        text: `Fajr consistency improved this week (${fajrThisWeek}/7 vs ${fajrLastWeek}/7 last week)`,
        type: 'positive',
      });
    }

    if (tahajjudDays > 0) {
      insights.push({
        id: 'tahajjud',
        text: `You prayed Tahajjud ${tahajjudDays} night${tahajjudDays > 1 ? 's' : ''} this month`,
        type: 'positive',
      });
    } else {
      insights.push({
        id: 'tahajjud-tip',
        text: "Try Tahajjud tonight — it starts in the last third of the night",
        type: 'tip',
      });
    }

    if (perfect30 > 0) {
      insights.push({
        id: 'perfect',
        text: `${perfect30} perfect day${perfect30 > 1 ? 's' : ''} this month — all 5 prayers completed`,
        type: 'positive',
      });
    }

    return {
      weekBars,
      monthTrend,
      insights,
      stats: { avg30, avg7, perfect30, fajrOnTime30 },
    };
  }, [dataVersion]);

  const axisColor = dark ? '#b8b3aa' : '#5e5b54';
  const gridColor = dark ? 'rgba(241, 239, 232, 0.12)' : 'rgba(24, 24, 22, 0.1)';
  const tooltipBg = dark ? '#262522' : '#ffffff';
  const tooltipBorder = dark ? 'rgba(241, 239, 232, 0.22)' : 'rgba(24, 24, 22, 0.22)';
  const tooltipText = dark ? '#f1efe8' : '#181816';
  const lineColor = dark ? '#4d9b73' : '#2d6f4e';

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div suppressHydrationWarning className="grid grid-cols-3 border border-line bg-bg-raised">
        {[
          { label: '30d avg', value: `${Math.round(stats.avg30 * 100)}%`, accent: 'text-lapis' },
          { label: 'This week', value: `${Math.round(stats.avg7 * 100)}%`, accent: 'text-malachite' },
          { label: 'Perfect days', value: stats.perfect30, accent: 'text-carnelian' },
        ].map((s, idx) => (
          <div
            key={s.label}
            suppressHydrationWarning
            className={`px-3 py-4 text-center ${idx < 2 ? 'border-r border-line' : ''}`}
          >
            <div suppressHydrationWarning className={`font-display text-2xl font-medium leading-none tabular-nums ${s.accent}`}>
              {s.value}
            </div>
            <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Weekly bar chart */}
      <div className="pk-frame bg-bg-raised p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-medium text-ink">This week</h2>
            <p className="mt-0.5 text-xs text-ink-3">Daily prayers completed</p>
          </div>
          <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" aria-hidden="true" />
        </div>
        <div className="h-40 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekBars} barGap={2} barCategoryGap="20%">
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} hide />
                <Tooltip
                  contentStyle={{
                    background: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 0,
                    fontSize: 11,
                    color: tooltipText,
                  }}
                  cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
                />
                <Bar dataKey="fard" name="Fard" maxBarSize={24} radius={[0, 0, 0, 0]}>
                  {weekBars.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.fard === 5
                          ? dark ? '#4d9b73' : '#2d6f4e'
                          : entry.fard >= 3
                            ? dark ? '#5b88be' : '#2c4f7a'
                            : dark ? '#36342f' : '#e0ddd4'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full border border-line bg-bg-sunken" />
          )}
        </div>
      </div>

      <div className="pk-frame bg-bg-raised p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-medium text-ink">Prayer rhythm</h2>
            <p className="mt-0.5 text-xs text-ink-3">Consistency across the last 30 days</p>
          </div>
          <InlayFlower size={20} stroke="var(--malachite)" center="var(--jasper)" aria-hidden="true" />
        </div>
        <div className="h-44 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthTrend} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="4 5" />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: axisColor }} axisLine={false} tickLine={false} interval={6} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fontSize: 9, fill: axisColor }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Prayers completed']}
                  contentStyle={{
                    background: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 0,
                    fontSize: 11,
                    color: tooltipText,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke={lineColor}
                  strokeWidth={2}
                  fill={lineColor}
                  fillOpacity={0.14}
                  activeDot={{ r: 3.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full border border-line bg-bg-sunken" />
          )}
        </div>
      </div>

      {/* Insights */}
      <div className="pk-frame bg-bg-raised p-4">
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
          Insights
        </p>
        <div className="space-y-2.5">
          {insights.map((ins) => (
            <div
              key={ins.id}
              className={`flex items-start gap-3 border px-3.5 py-2.5 ${
                ins.type === 'positive'
                  ? 'border-malachite/50 bg-malachite-wash'
                  : ins.type === 'tip'
                    ? 'border-lapis/50 bg-lapis-wash'
                    : 'border-line bg-bg'
              }`}
            >
              <InlayFlower
                size={16}
                stroke={ins.type === 'positive' ? 'var(--malachite)' : 'var(--lapis)'}
                center="var(--jasper)"
                className="mt-0.5 shrink-0"
              />
              <p className="text-xs leading-relaxed text-ink">
                {ins.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
