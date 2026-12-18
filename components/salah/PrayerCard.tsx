'use client';

import { useState } from 'react';
import type { PrayerName, PrayerStatus, LocalPrayerTiming } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import { PRAYER_ICON, StateIcon, type IconState } from '@/components/icons/DhikrlyIcon';

export interface MasjidPrayerItem {
  id: string;
  name: string;
  label?: string;
  timing?: LocalPrayerTiming | null;
  isPrimary?: boolean;
}

interface PrayerCardProps {
  prayer: PrayerName;
  status: PrayerStatus;
  time: Date | null;
  endTime?: Date | null;
  endLabel?: string;
  timezone: string;
  isCurrent: boolean;
  isNext: boolean;
  allMasjids?: MasjidPrayerItem[];
  activeMasjidTab?: string;
  onSelectMasjidTab?: (tabId: string) => void;
  localTiming?: LocalPrayerTiming | null;
  masjidName?: string;
  onEditLocalTiming?: (masjidId?: string) => void;
  onStatusChange: (status: PrayerStatus) => void;
}

const STATUS_META: Record<
  NonNullable<PrayerStatus>,
  { label: string; state: IconState }
> = {
  prayed:  { label: 'Prayed on time', state: 'done' },
  jamah:   { label: 'Prayed in jamāʿah', state: 'done' },
  delayed: { label: 'Prayed late', state: 'done' },
  missed:  { label: 'Missed', state: 'missed' },
};

const NEXT_OPTIONS: { status: PrayerStatus; label: string }[] = [
  { status: 'prayed',  label: 'On time' },
  { status: 'jamah',   label: 'Jamāʿah' },
  { status: 'delayed', label: 'Late' },
  { status: 'missed',  label: 'Missed' },
];

export default function PrayerCard({
  prayer,
  status,
  time,
  endTime,
  endLabel,
  timezone,
  isCurrent,
  isNext,
  allMasjids,
  activeMasjidTab = 'all',
  onSelectMasjidTab,
  localTiming,
  masjidName,
  onEditLocalTiming,
  onStatusChange,
}: PrayerCardProps) {
  const cfg = status ? STATUS_META[status] : null;
  const label = PRAYER_LABELS[prayer];
  const [localTab, setLocalTab] = useState<string | null>(null);
  const cardTab = onSelectMasjidTab ? activeMasjidTab : (localTab ?? activeMasjidTab);

  const handleTabClick = (tabId: string) => {
    setLocalTab(tabId);
    onSelectMasjidTab?.(tabId);
  };

  const effectiveMasjids: MasjidPrayerItem[] =
    allMasjids && allMasjids.length > 0
      ? allMasjids
      : localTiming
        ? [
            {
              id: 'masjid_default',
              name: masjidName || 'Local Masjid',
              timing: localTiming,
              isPrimary: true,
            },
          ]
        : [];

  const displayedMasjids =
    cardTab === 'all'
      ? effectiveMasjids
      : effectiveMasjids.filter((m) => m.id === cardTab);
  const finalDisplayed = displayedMasjids.length > 0 ? displayedMasjids : effectiveMasjids;

  const iconState: IconState = cfg
    ? cfg.state
    : isCurrent || isNext
      ? 'next'
      : 'later';

  return (
    <div className="border-b border-line py-4 min-w-0 max-w-full">
      <div className="flex items-start gap-3.5">
        <StateIcon name={PRAYER_ICON[prayer]} state={iconState} label={cfg?.label ?? label.en} />

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[17px] font-semibold text-ink">
              {label.en}{' '}
              <span className="font-quran text-[17px] font-normal text-ink-3" dir="rtl" lang="ar">
                {label.ar}
              </span>
            </h3>
            <span suppressHydrationWarning className={`shrink-0 text-[17px] tabular-nums ${isCurrent || isNext ? 'font-semibold text-tint' : 'text-ink'}`}>
              {time ? formatTime(time, timezone) : '—'}
            </span>
          </div>
          <p suppressHydrationWarning className="mt-0.5 text-[14px] text-ink-2">
            {cfg ? cfg.label : isCurrent ? 'Time now' : isNext ? 'Next' : 'Not marked'}
            {endTime && (
              <>
                {'. '}Until {formatTime(endTime, timezone)}
                {endLabel && <> ({endLabel})</>}
              </>
            )}
          </p>

          {effectiveMasjids.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Masjid">
              <button type="button" aria-pressed={cardTab === 'all'} onClick={() => handleTabClick('all')} className="z-chip cursor-pointer">
                All masjids
              </button>
              {effectiveMasjids.map((m) => (
                <button key={m.id} type="button" aria-pressed={cardTab === m.id} onClick={() => handleTabClick(m.id)} className="z-chip cursor-pointer">
                  <span className="truncate max-w-[140px]">{m.name}</span>
                </button>
              ))}
            </div>
          )}

          {finalDisplayed.map((m) => {
            const t = m.timing;
            const hasTimes = Boolean(t?.azanTime || t?.iqamahTime);
            return (
              <div key={m.id} className="mt-2 flex items-baseline justify-between gap-3 text-[14px]">
                <span className="min-w-0 truncate text-ink-2">
                  {m.name}
                  {hasTimes ? (
                    <>
                      {t?.azanTime && <>, adhān <span className="tabular-nums text-ink">{formatTimeString(t.azanTime)}</span></>}
                      {t?.iqamahTime && <>, jamāʿah <span className="tabular-nums text-ink">{formatTimeString(t.iqamahTime)}</span></>}
                    </>
                  ) : (
                    <>, no times added</>
                  )}
                </span>
                {onEditLocalTiming && (
                  <button type="button" onClick={() => onEditLocalTiming(m.id)} className="shrink-0 font-semibold text-tint cursor-pointer">
                    {hasTimes ? 'Edit' : 'Add'}
                  </button>
                )}
              </div>
            );
          })}
          {effectiveMasjids.length === 0 && onEditLocalTiming && (
            <button type="button" onClick={() => onEditLocalTiming()} className="mt-2 text-[14px] font-semibold text-tint cursor-pointer">
              Add masjid times
            </button>
          )}

          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:flex" role="group" aria-label={`${label.en} status`}>
            {NEXT_OPTIONS.map((opt) => {
              const active = status === opt.status;
              return (
                <button
                  key={String(opt.status)}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${label.en}: ${opt.label}`}
                  onClick={() => onStatusChange(active ? null : opt.status)}
                  className="z-chip cursor-pointer justify-center !px-2 sm:!px-3.5"
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
