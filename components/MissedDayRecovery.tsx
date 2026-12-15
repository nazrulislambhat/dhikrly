'use client';

import { useState, useMemo } from 'react';
import { load, save, STORAGE_KEY } from '@/lib/storage';
import { getTodayKey, formatDateLabel } from '@/lib/dates';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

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
  dark,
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
      {},
    );
    const missed: MissedDay[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(Date.now() - i * 86_400_000);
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
        {},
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
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center bg-[rgba(29,28,26,0.56)]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Missed days"
      data-theme={dark ? 'onyx' : 'marble'}
    >
      <div
        className="pk-frame pk-frame--raised w-full max-w-sm text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <div className="mb-3 flex items-start justify-between gap-2 pb-3 border-b border-vein">
          <div>
            <h2 className="pk-display text-[24px] font-bold text-ink m-0">
              Missed days
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-subtle m-0">
              Record earlier days you completed offline
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] -mt-2 -mr-2 place-items-center text-frame hover:text-lapis cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        <div className="divide-y divide-vein">
          {missedDays.map((day) => {
            const isRecovered = recovered.has(day.key);
            const isRecovering = recovering === day.key;

            return (
              <div
                key={day.key}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-[15px] font-medium text-ink m-0">
                    {day.label}
                  </p>
                  <p
                    className={`text-[13px] m-0 ${
                      isRecovered ? 'text-carnelian font-semibold' : 'text-ink-subtle'
                    }`}
                  >
                    {isRecovered
                      ? 'Marked complete'
                      : day.pct === 0
                        ? 'Not logged'
                        : `${day.cnt} of ${total} readings`}
                  </p>
                </div>

                {!isRecovered && (
                  <button
                    type="button"
                    onClick={() => handleRecover(day.key)}
                    disabled={isRecovering}
                    className="pk-btn pk-btn--outline !py-2 !px-3.5 text-[13px]"
                  >
                    {isRecovering ? 'Saving…' : 'Mark complete'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-[13px] text-ink-subtle m-0">
          Marking a day complete adds it to your log.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="pk-btn pk-btn--outline pk-btn--block mt-4"
        >
          Close
        </button>
      </div>
    </div>
  );
}
