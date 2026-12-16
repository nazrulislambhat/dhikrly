'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { DayLog, PrayerName } from '@/types/salah';
import { PRAYERS } from '@/types/salah';
import { getAllLogs, isPrayed } from '@/lib/salahStorage';
import { KhatamStar, type StarStateVariant } from '@/components/zellige/KhatamStar';

interface WeekStarGridTileProps {
  currentNextPrayer?: PrayerName | null;
}

interface DayColumn {
  dateKey: string;
  label: string;
  isToday: boolean;
  log?: DayLog;
}

function buildLastSevenDays(): DayColumn[] {
  const all = typeof window !== 'undefined' ? getAllLogs() : {};
  const days: DayColumn[] = [];
  const today = new Date();
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;
    days.push({
      dateKey,
      label: fmt.format(d),
      isToday: i === 0,
      log: all[dateKey],
    });
  }

  return days;
}

export function WeekStarGridTile({ currentNextPrayer = null }: WeekStarGridTileProps) {
  const [columns, setColumns] = useState<DayColumn[]>(() => buildLastSevenDays());

  useEffect(() => {
    const refresh = () => setColumns(buildLastSevenDays());
    refresh();
    window.addEventListener('dhikrly:salah-logs-updated', refresh);
    return () => window.removeEventListener('dhikrly:salah-logs-updated', refresh);
  }, []);

  let prayedCount = 0;
  let missedCount = 0;

  columns.forEach((col) => {
    PRAYERS.forEach((prayer) => {
      const status = col.log?.prayers?.[prayer] ?? null;
      if (isPrayed(status)) {
        prayedCount += 1;
      } else if (status === 'missed') {
        missedCount += 1;
      }
    });
  });

  const summaryText =
    missedCount > 0
      ? `prayers so far, ${missedCount} missed`
      : 'prayers recorded across 7 days';

  return (
    <section className="z-tile flex flex-col justify-between" aria-label="This week prayer record">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="z-label block">This week</span>
            <div suppressHydrationWarning className="font-display text-[32px] leading-[1.1] font-semibold text-ink mt-1 z-num">
              {prayedCount} of 35
            </div>
            <p suppressHydrationWarning className="z-sub mt-0.5 mb-0">
              {summaryText}
            </p>
          </div>
          <Link href="/salah" className="z-btn z-btn--ghost !min-h-[36px] !px-2 text-[13px] no-underline">
            Details
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-2 justify-items-center">
          {columns.map((col) => (
            <div key={col.dateKey} className="flex flex-col items-center gap-2">
              <span
                className={`text-[11px] font-medium ${
                  col.isToday ? 'text-cobalt font-semibold' : 'text-ink-subtle'
                }`}
              >
                {col.label}
              </span>
              <div className="flex flex-col gap-1.5">
                {PRAYERS.map((prayer) => {
                  const status = col.log?.prayers?.[prayer] ?? null;
                  let state: StarStateVariant = 'later';
                  if (isPrayed(status)) {
                    state = 'prayed';
                  } else if (status === 'missed') {
                    state = 'missed';
                  } else if (col.isToday && currentNextPrayer === prayer) {
                    state = 'next';
                  }
                  return <KhatamStar key={prayer} state={state} size={16} />;
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
