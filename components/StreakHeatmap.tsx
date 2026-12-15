'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { load, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey } from '@/lib/dates';
import type { HeatmapCell } from '@/types';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

interface StreakHeatmapProps {
  /** Kept for callers; the heatmap follows the theme. */
  dark?: boolean;
  total: number;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const LEVELS = [
  'bg-[var(--color-border)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_25%,transparent)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_50%,transparent)]',
  'bg-[color-mix(in_srgb,var(--color-accent)_75%,transparent)]',
  'bg-[var(--color-accent)]',
];

export default function StreakHeatmap({ total }: StreakHeatmapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [rangeMode, setRangeMode] = useState<'1y' | '16w'>('1y');
  const [dataVersion, setDataVersion] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);


  // Re-read storage whenever sync completes or check items change
  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:adhkar-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:adhkar-updated', onUpdate);
  }, []);

  const WEEKS = rangeMode === '1y' ? 52 : 16;

  // Auto-scroll to latest (rightmost) weeks when in 1-year view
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

    // Start from (WEEKS*7 - 1) days ago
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

    // Group into weeks (columns)
    const weekGroups: HeatmapCell[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      weekGroups.push(cells.slice(w * 7, w * 7 + 7));
    }

    // Month label positions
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
  }, [total, WEEKS, dataVersion]);

  const levelClass = (cell: HeatmapCell) => {
    if (cell.isFuture || cell.pct === 0) return LEVELS[0];
    if (cell.pct < 40) return LEVELS[1];
    if (cell.pct < 70) return LEVELS[2];
    if (cell.pct < 100) return LEVELS[3];
    return LEVELS[4];
  };

  const cellTitle = (cell: HeatmapCell) =>
    `${cell.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}: ${
      cell.pct === 0 ? 'nothing recorded' : `${Math.round((cell.pct / 100) * total)} of ${total}, ${cell.pct}%`
    }`;

  const activeDays = mounted ? totalActiveDays : 0;
  const average = mounted ? yearCompletionRate : 0;

  return (
    <VStack gap={3}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Text color="secondary">
          {activeDays} days with adhkār, {average}% on average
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
          aria-label={`Adhkār heatmap for the past ${WEEKS} weeks: ${activeDays} days with adhkār, ${average}% on average`}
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
              {DAY_LABELS.map((d, i) => (
                <Text key={d} type="supporting" color="secondary" className="h-3 text-[10px] leading-3">
                  {i % 2 === 1 ? d : ''}
                </Text>
              ))}
            </VStack>
            {weeks.map((week, col) => (
              <VStack key={col} gap={0.5} className="min-w-[9px] flex-1">
                {week.map((cell) => (
                  <span
                    key={cell.key}
                    title={cellTitle(cell)}
                    className={`block h-3 w-full rounded-[2px] ${levelClass(cell)} ${
                      cell.isToday ? 'outline outline-1 outline-offset-1 outline-[var(--color-text-primary)]' : ''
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
          All
        </Text>
      </HStack>
    </VStack>
  );
}
