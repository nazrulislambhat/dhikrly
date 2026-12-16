'use client';

import { useState, useMemo } from 'react';
import { load, save, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey, formatDateLabel } from '@/lib/dates';

interface MissedDay {
  key: string;
  label: string;
  pct: number;
  cnt: number;
}

interface MissedDayRecoveryProps {
  dark: boolean;
  total: number;
  duaIds: string[];
  onClose: () => void;
  onRecover: (dayKey: string) => void;
}

export default function MissedDayRecovery({
  dark: _dark,
  total,
  duaIds,
  onClose,
  onRecover,
}: MissedDayRecoveryProps) {
  const today = getTodayKey();
  const [recovering, setRecovering] = useState<string | null>(null);
  const [recovered, setRecovered] = useState<Set<string>>(new Set());

  const missedDays: MissedDay[] = useMemo(() => {
    const allData = load<Record<string, Record<string, boolean>>>(
      STORAGE_KEY,
      {}
    );
    const baseMs = new Date(`${today}T12:00:00Z`).getTime();
    const missed: MissedDay[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(baseMs - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const dayData = allData[key] ?? {};
      const cnt = Object.values(dayData).filter(Boolean).length;
      const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
      if (pct < 100) {
        missed.push({ key, label: formatDateLabel(key), pct, cnt });
      }
    }
    return missed;
  }, [total, today]);

  const handleRecover = (dayKey: string) => {
    setRecovering(dayKey);
    setTimeout(() => {
      const allData = load<Record<string, Record<string, boolean>>>(
        STORAGE_KEY,
        {}
      );
      const complete: Record<string, boolean> = {};
      duaIds.forEach((id) => {
        complete[id] = true;
      });
      allData[dayKey] = complete;
      save(STORAGE_KEY, allData);
      onRecover(dayKey);
      setRecovered((prev) => new Set([...prev, dayKey]));
      setRecovering(null);
    }, 600);
  };

  if (missedDays.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Missed Days"
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center bg-[var(--cobalt-deep)]/45"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-[22px] border border-hairline bg-tile p-6 text-ink shadow-dialog">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Missed Days
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-2">
              You can mark previous days as complete
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {missedDays.map((day) => {
            const isRecovered = recovered.has(day.key);
            const isRecovering = recovering === day.key;

            return (
              <div
                key={day.key}
                className={`flex items-center justify-between rounded-[16px] border px-4 py-3 transition-colors ${
                  isRecovered
                    ? 'border-cobalt/35 bg-cobalt-soft'
                    : 'border-hairline bg-page'
                }`}
              >
                <div>
                  <p className="text-[13px] font-semibold text-ink">
                    {day.label}
                  </p>
                  <p className="text-[11px] text-ink-2">
                    {isRecovered
                      ? 'Marked complete'
                      : day.pct === 0
                        ? 'No du‘ā’s recorded'
                        : `${day.cnt} / ${total} du‘ā’s · ${day.pct}%`}
                  </p>
                </div>

                {!isRecovered && (
                  <button
                    type="button"
                    onClick={() => handleRecover(day.key)}
                    disabled={isRecovering}
                    className="rounded-full bg-cobalt px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-cobalt-deep cursor-pointer disabled:opacity-50"
                  >
                    {isRecovering ? 'Saving…' : 'Mark Done'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-[11px] text-ink-3">
          Marking a day complete will count it toward your consistency record.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-full border border-hairline bg-page py-2 text-sm font-medium text-ink-2 hover:text-ink cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
