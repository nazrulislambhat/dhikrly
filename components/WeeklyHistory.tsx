'use client';

import { useEffect, useMemo, useState } from 'react';
import { load, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey } from '@/lib/dates';
import type { HistoryDay } from '@/types';

interface WeeklyHistoryProps {
  dark: boolean;
  total: number;
  streakBest: number;
}

export default function WeeklyHistory({
  total,
  streakBest,
}: WeeklyHistoryProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setMounted(true));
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
    <div
      className="pk-frame bg-bg-raised p-4.5"
      suppressHydrationWarning
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
          <span>Weekly Consistency</span>
        </div>
        <div
          suppressHydrationWarning
          className="pk-badge pk-badge--carnelian"
        >
          <span>Best: {mounted ? streakBest : 0}d</span>
        </div>
      </div>

      <div className="flex h-16 items-end gap-2 pt-2">
        {history.map((h: HistoryDay) => (
          <div
            key={h.key}
            className="group relative flex flex-1 flex-col items-center gap-1.5"
            title={`${h.label}: ${h.pct}% completed`}
          >
            {/* Tooltip on hover */}
            <div className="absolute -top-7 z-10 hidden whitespace-nowrap border border-line-strong bg-bg-raised px-1.5 py-0.5 font-mono text-[10px] text-ink shadow-overlay group-hover:flex">
              {h.pct}%
            </div>

            {/* Bar track and fill */}
            <div
              className="relative w-full overflow-hidden border border-line bg-bg-sunken"
              style={{ height: '42px' }}
            >
              <div
                className={`absolute bottom-0 w-full transition-all duration-500 ${
                  h.pct === 100
                    ? 'bg-malachite'
                    : h.pct > 0
                      ? 'bg-carnelian'
                      : 'bg-transparent'
                }`}
                style={{ height: `${Math.max(h.pct > 0 ? 4 : 0, (h.pct / 100) * 42)}px` }}
              />
            </div>

            {/* Day Label */}
            <span
              className={`font-mono text-[10px] tracking-tight transition-colors ${
                h.isToday
                  ? 'font-medium text-carnelian'
                  : 'text-ink-3'
              }`}
            >
              {h.isToday ? 'Today' : h.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
