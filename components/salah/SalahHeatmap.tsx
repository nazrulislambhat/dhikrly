'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { getAllLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import type { HeatmapCell } from '@/types/salah';

interface SalahHeatmapProps { dark: boolean; }

export default function SalahHeatmap({ dark }: SalahHeatmapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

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
    const todayStr = today.toISOString().slice(0, 10);

    const cells: HeatmapCell[] = [];
    let fardSum = 0;
    let daysWithPrayers = 0;

    for (let i = WEEKS * 7 - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const date = d.toISOString().slice(0, 10);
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
  }, [WEEKS, dataVersion, mounted]);

  const color = (cell: HeatmapCell) => {
    if (cell.isFuture || cell.score === 0) return 'bg-bg-sunken border border-line';
    if (cell.score < 0.4) return 'bg-carnelian/35';
    if (cell.score < 0.8) return 'bg-lapis/55';
    if (cell.score < 1) return 'bg-malachite/70';
    return 'bg-malachite';
  };

  void dark;

  return (
    <div suppressHydrationWarning className="pk-frame bg-bg-raised p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
            Prayer Heatmap · {rangeMode === '1y' ? 'Past 52 Weeks' : 'Past 16 Weeks'}
          </p>
          <p suppressHydrationWarning className="mt-0.5 font-mono text-[11px] text-ink-3">
            {mounted ? totalFardCount : 0} Farḍ prayers logged across {mounted ? activeDays : 0} days
          </p>
        </div>

        {/* Range Selector */}
        <div className="inline-flex border border-line bg-bg text-xs">
          <button
            type="button"
            onClick={() => setRangeMode('16w')}
            className={`min-h-[36px] border-r border-line px-3 text-[11px] font-medium transition-colors ${
              rangeMode === '16w'
                ? 'bg-carnelian-wash text-carnelian'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            16 Wks
          </button>
          <button
            type="button"
            onClick={() => setRangeMode('1y')}
            className={`min-h-[36px] px-3 text-[11px] font-medium transition-colors ${
              rangeMode === '1y'
                ? 'bg-carnelian-wash text-carnelian'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            Full Year (365d)
          </button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="overflow-x-auto pb-1">
        <div className={rangeMode === '1y' ? 'min-w-[720px]' : 'min-w-[340px]'}>
          <div className="mb-1 flex pl-8">
            {weeks.map((_, col) => {
              const lbl = monthLabels.find((m) => m.col === col);
              return (
                <div
                  key={col}
                  className="flex-1 truncate font-mono text-[8px] text-ink-3"
                >
                  {lbl?.label ?? ''}
                </div>
              );
            })}
          </div>
          <div className="flex gap-0.5">
            <div className="mr-1.5 flex w-6 shrink-0 flex-col gap-0.5">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div
                  key={i}
                  className={`flex h-3 items-center justify-end font-mono text-[7px] text-ink-3 ${
                    i % 2 === 0 ? 'opacity-0' : ''
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>
            {weeks.map((week, col) => (
              <div key={col} className="flex min-w-[9px] flex-1 flex-col gap-0.5">
                {week.map((cell) => (
                  <div
                    key={cell.date}
                    className={`h-3 w-full cursor-pointer transition-opacity hover:opacity-80 ${color(
                      cell,
                    )} ${
                      cell.isToday
                        ? 'outline-1 outline-carnelian outline-offset-1'
                        : ''
                    }`}
                    onMouseEnter={() => setTooltip(cell)}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>

          {tooltip && (
            <div className="mt-2 border border-line bg-bg px-3 py-2 font-mono text-[10px] text-ink">
              <span className="font-medium">{tooltip.date}</span>
              {' · '}
              {tooltip.fard === 0
                ? 'No prayers logged'
                : `${tooltip.fard}/5 prayers · ${Math.round(tooltip.score * 100)}%`}
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-ink-3">
            <span>Scroll horizontally to view past months</span>
            <div className="flex items-center gap-1.5">
              <span>0/5</span>
              {[
                'bg-bg-sunken border border-line',
                'bg-carnelian/35',
                'bg-lapis/55',
                'bg-malachite/70',
                'bg-malachite',
              ].map((c, i) => (
                <div key={i} className={`h-3 w-3 ${c}`} />
              ))}
              <span>5/5</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
