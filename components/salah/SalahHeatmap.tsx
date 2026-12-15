'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getAllLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import { formatSafeDate } from '@/lib/dates';
import type { HeatmapCell } from '@/types/salah';

interface SalahHeatmapProps {
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
}

/** One hue, the accent, from nothing logged to all five. */
const LEVELS = [
  'bg-[var(--color-border)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_25%,transparent)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_50%,transparent)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_75%,transparent)]',
  'bg-[var(--color-accent)]',
];

export default function SalahHeatmap(_props: SalahHeatmapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [rangeMode, setRangeMode] = useState<'1y' | '16w'>('1y');
  const [dataVersion, setDataVersion] = useState(0);
  const scrollContainerRef = useRef<HTMLElement>(null);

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
  }, [WEEKS, dataVersion]);

  const levelClass = (cell: HeatmapCell) => {
    if (cell.isFuture || cell.score === 0) return LEVELS[0];
    if (cell.score < 0.4) return LEVELS[1];
    if (cell.score < 0.8) return LEVELS[2];
    if (cell.score < 1) return LEVELS[3];
    return LEVELS[4];
  };

  const cellTitle = (cell: HeatmapCell) =>
    `${formatSafeDate(cell.date, { weekday: 'short', day: 'numeric', month: 'short' }, cell.date)}: ${
      cell.fard === 0 ? 'nothing logged' : `${cell.fard} of 5 prayers`
    }`;

  return (
    <VStack gap={3}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Text color="secondary">
          {totalFardCount} farḍ prayers logged on {activeDays} days
        </Text>
        <SegmentedControl
          label="Heatmap range"
          size="sm"
          value={rangeMode}
          onChange={(v) => setRangeMode(v as '1y' | '16w')}
        >
          <SegmentedControlItem value="16w" label="16 weeks" />
          <SegmentedControlItem value="1y" label="1 year" />
        </SegmentedControl>
      </HStack>

      <VStack ref={scrollContainerRef} isScrollable className="pb-1">
        <VStack
          gap={1}
          role="img"
          aria-label={`Prayer heatmap for the past ${WEEKS} weeks: ${totalFardCount} farḍ prayers logged on ${activeDays} days`}
          className={rangeMode === '1y' ? 'min-w-[720px]' : 'min-w-[340px]'}
        >
          <HStack className="ps-8">
            {weeks.map((_, col) => (
              <Text key={col} type="supporting" color="secondary" className="flex-1 overflow-visible whitespace-nowrap text-xs">
                {monthLabels.find((m) => m.col === col)?.label ?? ''}
              </Text>
            ))}
          </HStack>
          <HStack gap={0.5}>
            <VStack gap={0.5} className="w-8 shrink-0">
              {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => (
                <Text key={i} type="supporting" color="secondary" className="h-3 text-[10px] leading-3">
                  {d}
                </Text>
              ))}
            </VStack>
            {weeks.map((week, col) => (
              <VStack key={col} gap={0.5} className="min-w-[9px] flex-1">
                {week.map((cell) => (
                  <span
                    key={cell.date}
                    title={cellTitle(cell)}
                    className={`block h-3 w-full rounded-[2px] ${levelClass(cell)} ${
                      cell.isToday ? 'outline outline-1 outline-offset-1 outline-[var(--dhikrly-color-prayer-now)]' : ''
                    }`}
                  />
                ))}
              </VStack>
            ))}
          </HStack>
        </VStack>
      </VStack>

      <HStack gap={1.5} vAlign="center" hAlign="end">
        <Text type="supporting" color="secondary">
          None
        </Text>
        {LEVELS.map((c) => (
          <span key={c} className={`block h-3 w-3 rounded-[2px] ${c}`} aria-hidden="true" />
        ))}
        <Text type="supporting" color="secondary">
          All five
        </Text>
      </HStack>
    </VStack>
  );
}
