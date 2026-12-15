'use client';

import { useEffect, useMemo, useState } from 'react';
import { load, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey } from '@/lib/dates';
import type { HistoryDay } from '@/types';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

interface WeeklyHistoryProps {
  /** Kept for callers; the card follows the theme. */
  dark?: boolean;
  total: number;
  streakBest: number;
}

export default function WeeklyHistory({
  total,
  streakBest,
}: WeeklyHistoryProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const today = getTodayKey();

  const [dataVersion, setDataVersion] = useState(0);
  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:adhkar-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:adhkar-updated', onUpdate);
  }, []);

  const history: HistoryDay[] = useMemo(() => {
    const allData = mounted
      ? load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {})
      : {};
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(Date.now() - (6 - i) * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const cnt = Object.values(allData[key] ?? {}).filter(Boolean).length;
      return {
        key,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        pct: total > 0 ? Math.round((cnt / total) * 100) : 0,
        isToday: key === today,
      };
    });
  }, [mounted, today, total, dataVersion]);

  return (
    <Card>
      <VStack gap={3}>
        <HStack gap={2} hAlign="between" vAlign="center">
          <Heading level={3} className="text-base">
            This week
          </Heading>
          <Text type="supporting" color="secondary">
            Best streak {mounted ? streakBest : 0} days
          </Text>
        </HStack>
        <VStack gap={2}>
          {history.map((h: HistoryDay) => (
            <HStack key={h.key} gap={3} vAlign="center">
              <Text
                type="supporting"
                color={h.isToday ? undefined : 'secondary'}
                weight={h.isToday ? 'semibold' : undefined}
                className="w-12 shrink-0"
              >
                {h.isToday ? 'Today' : h.label}
              </Text>
              <VStack className="min-w-0 flex-1">
                <ProgressBar label={`${h.label}, ${h.pct}% of adhkār`} isLabelHidden value={h.pct} max={100} />
              </VStack>
              <Text type="supporting" color="secondary" hasTabularNumbers className="w-10 shrink-0 text-right">
                {h.pct}%
              </Text>
            </HStack>
          ))}
        </VStack>
      </VStack>
    </Card>
  );
}
