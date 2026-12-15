'use client';

import { useState, useEffect } from 'react';
import type { PrayerName, PrayerStatus, LocalPrayerTiming } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import { Bell, Check, Circle, Clock3, Landmark, Pencil, Plus, Star, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import SlideToFinish from '@/components/SlideToFinish';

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
  dark: boolean;
  // Multi-masjid support
  allMasjids?: MasjidPrayerItem[];
  activeMasjidTab?: string; // 'all' or specific masjid id
  onSelectMasjidTab?: (tabId: string) => void;
  // Legacy single props fallback
  localTiming?: LocalPrayerTiming | null;
  masjidName?: string;
  onEditLocalTiming?: (masjidId?: string) => void;
  onStatusChange: (status: PrayerStatus) => void;
}

const STATUS_CONFIG: Record<
  NonNullable<PrayerStatus>,
  { label: string; Icon: LucideIcon; badgeClass: string }
> = {
  prayed:  { label: 'Prayed',   Icon: Check,    badgeClass: 'pk-badge pk-badge--prayed' },
  jamah:   { label: 'Jamāʿah',  Icon: Landmark, badgeClass: 'pk-badge pk-badge--prayed font-semibold' },
  delayed: { label: 'Delayed',  Icon: Clock3,   badgeClass: 'pk-badge border border-rule bg-bg-panel text-ink font-semibold' },
  missed:  { label: 'Missed',   Icon: X,        badgeClass: 'pk-badge border border-carnelian bg-bg-panel text-carnelian font-semibold' },
};

const NEXT_OPTIONS: { status: PrayerStatus; label: string; Icon: LucideIcon }[] = [
  { status: 'prayed',  label: 'Prayed',   Icon: Check },
  { status: 'jamah',   label: 'Jamāʿah',  Icon: Landmark },
  { status: 'delayed', label: 'Delayed',  Icon: Clock3 },
  { status: 'missed',  label: 'Missed',   Icon: X },
  { status: null,      label: 'Clear',    Icon: Circle },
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
  dark,
  allMasjids,
  activeMasjidTab = 'all',
  onSelectMasjidTab,
  localTiming,
  masjidName,
  onEditLocalTiming,
  onStatusChange,
}: PrayerCardProps) {
  const cfg = status ? STATUS_CONFIG[status] : null;
  const label = PRAYER_LABELS[prayer];

  const [cardTab, setCardTab] = useState<string>(activeMasjidTab);

  useEffect(() => {
    if (activeMasjidTab) {
      queueMicrotask(() => setCardTab(activeMasjidTab));
    }
  }, [activeMasjidTab]);

  const handleTabClick = (tabId: string) => {
    setCardTab(tabId);
    if (onSelectMasjidTab) {
      onSelectMasjidTab(tabId);
    }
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

  const cardClass = isCurrent
    ? 'border-carnelian bg-bg-raised'
    : isNext
      ? 'border-lapis bg-lapis-tint'
      : 'border-frame bg-bg-raised';

  // Filter which masjids to display based on active card tab
  const displayedMasjids =
    cardTab === 'all'
      ? effectiveMasjids
      : effectiveMasjids.filter((m) => m.id === cardTab);

  const finalDisplayed =
    displayedMasjids.length > 0 ? displayedMasjids : effectiveMasjids;

  return (
    <div className={`border-[1.5px] relative max-w-full min-w-0 overflow-hidden p-4 transition-colors sm:p-5 ${cardClass}`}>
      <div className="flex items-center gap-4">
        {/* Prayer info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-base sm:text-lg font-bold text-ink">
              {label.en}
            </h3>
            <span className="pk-ar text-sm text-ink-subtle" dir="rtl" lang="ar">
              {label.ar}
            </span>
            {isCurrent && (
              <span className="pk-badge pk-badge--prayed text-[11px]">
                Now
              </span>
            )}
            {isNext && (
              <span className="pk-badge pk-badge--next text-[11px]">
                Next
              </span>
            )}
          </div>

          {/* Automatic calculation window */}
          <div suppressHydrationWarning className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span suppressHydrationWarning className="font-semibold text-lapis">
              Start: {time ? formatTime(time, timezone) : '—'}
            </span>
            {endTime && (
              <span suppressHydrationWarning className="font-medium text-ink-subtle">
                End: {formatTime(endTime, timezone)}
                {endLabel && <span className="opacity-85"> ({endLabel})</span>}
              </span>
            )}
          </div>

          {/* Local Masjid Timings Area (Shows all mosques or respective tab) */}
          {effectiveMasjids.length > 0 ? (
            <div className="mt-2.5 space-y-1.5">
              {/* Mini Tab Switcher when multiple mosques exist */}
              {effectiveMasjids.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider mr-1 text-ink-subtle">
                    Mosque:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTabClick('all')}
                    className={`border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      cardTab === 'all'
                        ? 'border-lapis bg-lapis text-on-lapis'
                        : 'border-rule bg-bg-panel text-ink-muted hover:text-ink'
                    }`}
                  >
                    All ({effectiveMasjids.length})
                  </button>
                  {effectiveMasjids.map((m) => {
                    const isTabActive = cardTab === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleTabClick(m.id)}
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          isTabActive
                            ? 'border-lapis bg-lapis text-on-lapis'
                            : 'border-rule bg-bg-panel text-ink-muted hover:text-ink'
                        }`}
                      >
                        {m.isPrimary && <Star className="h-2.5 w-2.5 fill-jasper text-jasper" />}
                        <span className="truncate max-w-[100px]">{m.name}</span>
                        {m.label && <span className="opacity-80 text-[10px]">({m.label})</span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Timing rows for displayed mosques */}
              {finalDisplayed.map((m) => {
                const t = m.timing;
                const hasTimes = Boolean(t?.azanTime || t?.iqamahTime);
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 text-xs border border-rule bg-bg-panel text-ink transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-lapis min-w-0">
                        <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[120px] sm:max-w-none">{m.name}:</span>
                        {m.label && (
                          <span className="border border-rule bg-bg-raised px-1.5 py-0.2 text-[10px] font-medium text-ink-muted shrink-0">
                            {m.label}
                          </span>
                        )}
                      </span>

                      {hasTimes ? (
                        <>
                          {t?.azanTime && (
                            <span className="inline-flex items-center gap-1 text-ink-muted">
                              <span>Azān</span>
                              <strong className="font-semibold text-ink">{formatTimeString(t.azanTime)}</strong>
                              {t.notifyAzan && (
                                <span
                                  title={`Azan notification planned${
                                    t.notifyOffsetMinutes ? ` (${t.notifyOffsetMinutes}m before)` : ''
                                  }`}
                                  className="inline-flex items-center text-lapis"
                                >
                                  <Bell className="h-3 w-3" aria-hidden="true" />
                                </span>
                              )}
                            </span>
                          )}
                          {t?.iqamahTime && (
                            <span className="inline-flex items-center gap-1 text-ink-muted">
                              <span>·</span>
                              <span>Iqāmah</span>
                              <strong className="font-semibold text-lapis">
                                {formatTimeString(t.iqamahTime)}
                              </strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-ink-subtle italic">No timings configured</span>
                      )}
                    </div>

                    {onEditLocalTiming && (
                      <button
                        type="button"
                        onClick={() => onEditLocalTiming(m.id)}
                        title={`Update timings for ${m.name}`}
                        className="ml-auto inline-flex items-center gap-1 border border-transparent hover:border-rule px-2 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>{hasTimes ? 'Edit' : 'Set'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : onEditLocalTiming ? (
            <div className="mt-1.5">
              <button
                type="button"
                onClick={() => onEditLocalTiming()}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-subtle hover:text-lapis transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add local masjid time</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Status badge */}
        {cfg && (
          <span className={`shrink-0 text-[11px] ${cfg.badgeClass}`}>
            <cfg.Icon className="h-3.5 w-3.5" aria-hidden="true" /> {cfg.label}
          </span>
        )}
      </div>

      {/* Desktop status actions */}
      <div className="mt-3 hidden gap-2 sm:flex">
        {NEXT_OPTIONS.map(opt => (
          <button
            key={String(opt.status)}
            type="button"
            onClick={() => onStatusChange(opt.status)}
            aria-label={`${label.en}: ${opt.label}`}
            title={opt.label}
            className={`flex-1 min-h-[44px] border py-2 text-xs font-semibold transition-colors cursor-pointer ${
              status === opt.status
                ? opt.status === null
                  ? 'border-frame bg-bg-panel text-ink'
                  : opt.status === 'prayed' || opt.status === 'jamah'
                    ? 'border-carnelian bg-carnelian text-on-lapis'
                    : opt.status === 'delayed'
                      ? 'border-lapis bg-lapis text-on-lapis'
                      : 'border-carnelian bg-bg-panel text-carnelian'
                : 'border-rule bg-bg-panel text-ink-muted hover:border-frame hover:text-ink'
            }`}
          >
            <opt.Icon className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2 sm:hidden">
        <SlideToFinish
          completed={status === 'prayed' || status === 'jamah' || status === 'delayed'}
          dark={dark}
          label={`Slide to finish ${label.en}`}
          completedLabel={cfg?.label ?? 'Prayed'}
          onFinish={() => onStatusChange(
            status === 'prayed' || status === 'jamah' || status === 'delayed'
              ? null
              : 'prayed',
          )}
        />
        <label className="block">
          <span className="sr-only">{label.en} prayer status</span>
          <select
            value={status ?? ''}
            onChange={(event) => {
              const selected = NEXT_OPTIONS.find(
                (option) => String(option.status ?? '') === event.target.value,
              );
              if (selected) onStatusChange(selected.status);
            }}
            className="min-h-[44px] w-full border-[1.5px] border-frame bg-bg-raised text-ink px-3 text-xs"
          >
            <option value="">More status options…</option>
            {NEXT_OPTIONS.filter((option) => option.status !== null).map((option) => (
              <option key={option.label} value={String(option.status)}>
                {option.label}
              </option>
            ))}
            {status !== null && <option value="">Clear status</option>}
          </select>
        </label>
      </div>
    </div>
  );
}
