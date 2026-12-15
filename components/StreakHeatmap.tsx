'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { load, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey } from '@/lib/dates';
import type { HeatmapCell } from '@/types';

interface StreakHeatmapProps {
  dark: boolean;
  total: number;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StreakHeatmap({ dark, total }: StreakHeatmapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const [rangeMode, setRangeMode] = useState<'1y' | '16w'>('1y');
  const [dataVersion, setDataVersion] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [tooltip, setTooltip] = useState<{
    key: string;
    pct: number;
    cnt: number;
  } | null>(null);

  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:adhkar-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:adhkar-updated', onUpdate);
  }, []);

  const WEEKS = rangeMode === '1y' ? 52 : 16;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [rangeMode, dataVersion]);

  const { weeks, monthLabels, totalActiveDays, yearCompletionRate } = useMemo(() => {
    const allData = mounted
      ? load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {})
      : {};
    const todayKey = getTodayKey();
    const todayDate = new Date();

    const startDate = new Date(todayDate);
    startDate.setDate(startDate.getDate() - WEEKS * 7 + 1);

    const cells: HeatmapCell[] = [];
    let activeDaysCount = 0;
    let totalPctSum = 0;

    for (let i = 0; i < WEEKS * 7; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const dayData = allData[key] ?? {};
      const cnt = Object.values(dayData).filter(Boolean).length;
      const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
      if (pct > 0) {
        activeDaysCount += 1;
        totalPctSum += pct;
      }

      cells.push({
        key,
        date: d,
        pct,
        isToday: key === todayKey,
        isFuture: d > todayDate,
      });
    }

    const weekGroups: HeatmapCell[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      weekGroups.push(cells.slice(w * 7, w * 7 + 7));
    }

    const labels: { label: string; col: number }[] = [];
    let lastMonth = -1;
    weekGroups.forEach((week, col) => {
      const month = week[0].date.getMonth();
      if (month !== lastMonth) {
        labels.push({
          label: week[0].date.toLocaleDateString('en-US', { month: 'short' }),
          col,
        });
        lastMonth = month;
      }
    });

    const completionRate =
      activeDaysCount > 0 ? Math.round(totalPctSum / activeDaysCount) : 0;

    return {
      weeks: weekGroups,
      monthLabels: labels,
      totalActiveDays: activeDaysCount,
      yearCompletionRate: completionRate,
    };
  }, [mounted, total, WEEKS]);

  const getCellColor = (cell: HeatmapCell) => {
    if (cell.isFuture) return 'bg-bg-panel opacity-40';
    if (cell.pct === 0) return 'bg-vein';
    if (cell.pct < 40) return 'bg-lapis-tint border border-lapis';
    if (cell.pct < 80) return 'bg-lapis';
    return 'bg-carnelian';
  };

  return (
    <div
      suppressHydrationWarning
      data-theme={dark ? 'onyx' : 'marble'}
      className="border-[1.5px] border-vein bg-bg-raised p-[var(--space-5)] text-ink"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-vein">
        <div>
          <p className="pk-display text-[22px] font-bold text-ink m-0">
            Practice record · {rangeMode === '1y' ? '52 weeks' : '16 weeks'}
          </p>
          <p suppressHydrationWarning className="text-[13px] text-ink-subtle m-0 mt-0.5">
            {mounted ? totalActiveDays : 0} active days logged · avg {mounted ? yearCompletionRate : 0}%
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRangeMode('16w')}
            className={`min-h-[var(--tap-min)] border-[1.5px] px-3 py-1.5 text-[13px] font-medium cursor-pointer ${
              rangeMode === '16w'
                ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                : 'border-vein bg-bg-raised text-ink-muted hover:border-frame'
            }`}
          >
            16 weeks
          </button>
          <button
            type="button"
            onClick={() => setRangeMode('1y')}
            className={`min-h-[var(--tap-min)] border-[1.5px] px-3 py-1.5 text-[13px] font-medium cursor-pointer ${
              rangeMode === '1y'
                ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                : 'border-vein bg-bg-raised text-ink-muted hover:border-frame'
            }`}
          >
            Full year
          </button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="overflow-x-auto pb-1">
        <div className={rangeMode === '1y' ? 'min-w-[720px]' : 'min-w-[340px]'}>
          <div className="mb-1 flex pl-8">
            {weeks.map((_, col) => {
              const label = monthLabels.find((m) => m.col === col);
              return (
                <div
                  key={col}
                  className="flex-1 text-[11px] font-medium text-ink-subtle truncate"
                >
                  {label?.label ?? ''}
                </div>
              );
            })}
          </div>

          <div className="flex gap-0.5">
            <div className="mr-1.5 flex w-6 flex-col gap-0.5 shrink-0">
              {DAY_LABELS.map((d, i) => (
                <div
                  key={d}
                  className={`flex h-3 items-center justify-end text-[9px] text-ink-subtle ${
                    i % 2 === 0 ? 'opacity-0' : ''
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>

            {weeks.map((week, col) => (
              <div key={col} className="flex flex-1 flex-col gap-0.5 min-w-[9px]">
                {week.map((cell) => (
                  <div
                    key={cell.key}
                    className={`relative h-3 w-full cursor-pointer ${getCellColor(cell)} ${
                      cell.isToday ? 'outline outline-2 outline-frame' : ''
                    }`}
                    onMouseEnter={() =>
                      setTooltip({
                        key: cell.key,
                        pct: cell.pct,
                        cnt: Math.round((cell.pct / 100) * total),
                      })
                    }
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>

          {tooltip && (
            <div className="mt-3 border border-vein bg-bg-panel px-3 py-2 text-[13px] text-ink">
              <span className="font-semibold">{tooltip.key}</span>
              {' · '}
              {tooltip.pct === 0
                ? 'No adhkār logged'
                : `${tooltip.cnt} of ${total} readings`}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-[12px] text-ink-subtle">
            <span>Scroll to inspect earlier months</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="h-3 w-3 bg-vein inline-block" />
              <span className="h-3 w-3 bg-lapis-tint border border-lapis inline-block" />
              <span className="h-3 w-3 bg-lapis inline-block" />
              <span className="h-3 w-3 bg-carnelian inline-block" />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
