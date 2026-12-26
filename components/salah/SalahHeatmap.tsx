'use client';

import { useMemo, useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { getAllLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import type { HeatmapCell } from '@/types/salah';
import { getDateKey } from '@/lib/dates';

interface SalahHeatmapProps { dark: boolean; }

const subscribeNoop = () => () => {};

export default function SalahHeatmap({ dark }: SalahHeatmapProps) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const [rangeMode, setRangeMode] = useState<'1y' | '16w'>('1y');
  const [dataVersion, setDataVersion] = useState(0);
  const [tooltip, setTooltip] = useState<HeatmapCell | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:salah-logs-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:salah-logs-updated', onUpdate);
  }, []);

  const WEEKS = rangeMode === '1y' ? 52 : 16;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [rangeMode, dataVersion]);

  const { weeks, monthLabels, totalFardCount, activeDays } = useMemo(() => {
    const all = mounted ? getAllLogs() : {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = getDateKey(today);

    const cells: HeatmapCell[] = [];
    let fardSum = 0;
    let daysWithPrayers = 0;

    for (let i = WEEKS * 7 - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const date = getDateKey(d);
      const log = all[date];
      const score = log ? computeDayScore(log) : 0;
      const prayers = log ? Object.values(log.prayers ?? {}) : [];
      const fard = prayers.filter((p) => isPrayed(p)).length;
      if (fard > 0) {
        daysWithPrayers += 1;
        fardSum += fard;
      }
      cells.push({ date, score, fard, isToday: date === todayStr, isFuture: d > today });
    }

    const weekGroups: HeatmapCell[][] = [];
    for (let w = 0; w < WEEKS; w++) weekGroups.push(cells.slice(w * 7, w * 7 + 7));

    const labels: { label: string; col: number }[] = [];
    let lastMonth = -1;
    weekGroups.forEach((week, col) => {
      try {
        const m = new Date(week[0].date + 'T12:00:00').getMonth();
        if (m !== lastMonth) {
          labels.push({
            label: new Date(week[0].date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' }),
            col,
          });
          lastMonth = m;
        }
      } catch {}
    });

    return {
      weeks: weekGroups,
      monthLabels: labels,
      totalFardCount: fardSum,
      activeDays: daysWithPrayers,
    };
  // dataVersion re-reads storage after a sync event.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [WEEKS, dataVersion, mounted]);

  const color = (cell: HeatmapCell) => {
    if (cell.isFuture || cell.score === 0) return dark ? 'bg-[#172959]' : 'bg-tint-soft';
    if (cell.score < 0.4) return dark ? 'bg-[#29448C]' : 'bg-[#BDD0FA]';
    if (cell.score < 0.8) return dark ? 'bg-[#466DF2]' : 'bg-[#7498ED]';
    if (cell.score < 1) return dark ? 'bg-[#6F93FF]' : 'bg-[#3A64CA]';
    return 'bg-tint';
  };

  return (
    <div suppressHydrationWarning className="z-tile p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-sans text-sm font-semibold text-ink">
            Prayers kept, {rangeMode === '1y' ? 'Last 52 weeks' : 'Last 16 weeks'}
          </h3>
          <p suppressHydrationWarning className="text-xs text-ink-3 mt-0.5">
            {mounted ? totalFardCount : 0} prayers recorded across {mounted ? activeDays : 0} days
          </p>
        </div>

        <div className="inline-flex rounded-[12px] p-1 border border-line bg-bg text-xs font-medium">
          <button
            type="button"
            onClick={() => setRangeMode('16w')}
            className={`px-2.5 py-1 rounded-[8px] transition-colors cursor-pointer ${
              rangeMode === '16w' ? 'bg-alt text-tint font-semibold' : 'text-ink-2 hover:text-ink'
            }`}
          >
            16 weeks
          </button>
          <button
            type="button"
            onClick={() => setRangeMode('1y')}
            className={`px-2.5 py-1 rounded-[8px] transition-colors cursor-pointer ${
              rangeMode === '1y' ? 'bg-alt text-tint font-semibold' : 'text-ink-2 hover:text-ink'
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
              const lbl = monthLabels.find((m) => m.col === col);
              return (
                <div key={col} className="flex-1 text-[9px] font-medium text-ink-3 truncate">
                  {lbl?.label ?? ''}
                </div>
              );
            })}
          </div>
          <div className="flex gap-1">
            <div className="mr-1.5 flex w-6 flex-col gap-1 shrink-0">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div
                  key={i}
                  className={`flex h-3 items-center justify-end text-[8px] font-medium text-ink-3 ${
                    i % 2 === 0 ? 'opacity-0' : ''
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>
            {weeks.map((week, col) => (
              <div key={col} className="flex flex-1 flex-col gap-1 min-w-[9px]">
                {week.map((cell) => (
                  <div
                    key={cell.date}
                    className={`h-3 w-full cursor-pointer rounded-[3px] transition-transform hover:scale-125 ${color(cell)} ${
                      cell.isToday ? 'ring-2 ring-tint' : ''
                    }`}
                    onMouseEnter={() => setTooltip(cell)}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>

          {tooltip && (
            <div className="mt-2.5 rounded-[12px] border border-line bg-bg px-3 py-2 text-xs text-ink">
              <span className="font-semibold">{tooltip.date}</span>
              {', '}
              {tooltip.fard === 0
                ? 'No prayers recorded'
                : `${tooltip.fard}/5 prayers, ${Math.round(tooltip.score * 100)}%`}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-[11px] text-ink-3">
            <span>Less</span>
            <div className="flex items-center gap-1.5">
              <span>0/5</span>
              <span className={`h-3 w-3 rounded-[3px] ${dark ? 'bg-[#172959]' : 'bg-tint-soft'}`} />
              <span className={`h-3 w-3 rounded-[3px] ${dark ? 'bg-[#29448C]' : 'bg-[#BDD0FA]'}`} />
              <span className={`h-3 w-3 rounded-[3px] ${dark ? 'bg-[#466DF2]' : 'bg-[#7498ED]'}`} />
              <span className={`h-3 w-3 rounded-[3px] ${dark ? 'bg-[#6F93FF]' : 'bg-[#3A64CA]'}`} />
              <span className="h-3 w-3 rounded-[3px] bg-tint" />
              <span>5/5</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
