'use client';

import { useState } from 'react';
import type { PrayerName, PrayerStatus, LocalPrayerTiming } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import { Bell, Clock3, Landmark, Pencil, Plus } from 'lucide-react';
import SlideToFinish from '@/components/SlideToFinish';
import { KhatamStar, type StarStateVariant } from '@/components/zellige/KhatamStar';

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
  { label: string; star: StarStateVariant; toneClass: string }
> = {
  prayed:  { label: 'Prayed on time', star: 'prayed', toneClass: 'text-mint-ink' },
  jamah:   { label: "Jamā'ah",        star: 'prayed', toneClass: 'text-cobalt' },
  delayed: { label: 'Delayed',        star: 'next',   toneClass: 'text-ink-2' },
  missed:  { label: 'Missed',         star: 'missed', toneClass: 'text-garnet' },
};

const NEXT_OPTIONS: { status: PrayerStatus; label: string }[] = [
  { status: 'prayed',  label: 'Prayed' },
  { status: 'jamah',   label: "Jamā'ah" },
  { status: 'delayed', label: 'Delayed' },
  { status: 'missed',  label: 'Missed' },
  { status: null,      label: 'Clear' },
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

  const starState: StarStateVariant = cfg
    ? cfg.star
    : isCurrent || isNext
      ? 'next'
      : 'later';

  const cardHighlight =
    isCurrent && !status
      ? 'border-saffron/45 bg-saffron-soft'
      : isNext && !status
        ? 'border-cobalt/30'
        : '';

  return (
    <div className={`z-tile relative p-4 sm:p-5 min-w-0 max-w-full ${cardHighlight}`}>
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 shrink-0">
          <KhatamStar state={starState} size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base sm:text-lg font-semibold text-ink">
                {label.en}
              </h3>
              <span className="arabic-ui text-sm text-ink-3" dir="rtl" lang="ar">
                {label.ar}
              </span>
              {isCurrent && (
                <span className="rounded-[10px] bg-saffron px-2 py-0.5 text-[11px] font-semibold text-on-saffron">
                  Now
                </span>
              )}
              {isNext && (
                <span className="rounded-[10px] bg-cobalt-soft px-2 py-0.5 text-[11px] font-semibold text-cobalt">
                  Next
                </span>
              )}
            </div>

            {cfg && (
              <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium ${cfg.toneClass}`}>
                {cfg.label}
              </span>
            )}
          </div>

          <div suppressHydrationWarning className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span suppressHydrationWarning className="font-semibold tabular-nums text-ink">
              {time ? formatTime(time, timezone) : '—'}
            </span>
            {endTime && (
              <span suppressHydrationWarning className="text-ink-3 tabular-nums">
                Until {formatTime(endTime, timezone)}
                {endLabel && <span> ({endLabel})</span>}
              </span>
            )}
          </div>

          {/* Local Masjid Timings */}
          {effectiveMasjids.length > 0 ? (
            <div className="mt-3 space-y-1.5">
              {effectiveMasjids.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 pb-1">
                  <span className="text-[11px] font-medium text-ink-3 mr-1">Masjid:</span>
                  <button
                    type="button"
                    onClick={() => handleTabClick('all')}
                    className={`rounded-[10px] px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      cardTab === 'all'
                        ? 'bg-cobalt text-white'
                        : 'bg-page text-ink-2 hover:text-ink'
                    }`}
                  >
                    All ({effectiveMasjids.length})
                  </button>
                  {effectiveMasjids.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleTabClick(m.id)}
                      className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        cardTab === m.id
                          ? 'bg-cobalt text-white'
                          : 'bg-page text-ink-2 hover:text-ink'
                      }`}
                    >
                      <span className="truncate max-w-[100px]">{m.name}</span>
                      {m.label && <span className="opacity-75">({m.label})</span>}
                    </button>
                  ))}
                </div>
              )}

              {finalDisplayed.map((m) => {
                const t = m.timing;
                const hasTimes = Boolean(t?.azanTime || t?.iqamahTime);
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-hairline bg-page px-3 py-2 text-xs text-ink"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 font-medium text-cobalt min-w-0">
                        <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[130px] sm:max-w-none">{m.name}:</span>
                        {m.label && (
                          <span className="rounded-[8px] bg-cobalt-soft px-1.5 py-0.2 text-[10px] font-medium text-cobalt shrink-0">
                            {m.label}
                          </span>
                        )}
                      </span>

                      {hasTimes ? (
                        <>
                          {t?.azanTime && (
                            <span className="inline-flex items-center gap-1 tabular-nums text-ink-2">
                              <span>Adhān</span>
                              <strong className="font-semibold text-ink">{formatTimeString(t.azanTime)}</strong>
                              {t.notifyAzan && (
                                <Bell
                                  className="h-3 w-3 text-cobalt"
                                  aria-label="Adhān alert enabled"
                                />
                              )}
                            </span>
                          )}
                          {t?.iqamahTime && (
                            <span className="inline-flex items-center gap-1 tabular-nums text-ink-2">
                              <span className="text-ink-3">·</span>
                              <span>Jamā‘ah</span>
                              <strong className="font-semibold text-mint-ink">
                                {formatTimeString(t.iqamahTime)}
                              </strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-ink-3">No times added</span>
                      )}
                    </div>

                    {onEditLocalTiming && (
                      <button
                        type="button"
                        onClick={() => onEditLocalTiming(m.id)}
                        title={`Update timings for ${m.name}`}
                        className="ml-auto inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-medium text-cobalt hover:bg-cobalt-soft transition-colors cursor-pointer"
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
            <div className="mt-2">
              <button
                type="button"
                onClick={() => onEditLocalTiming()}
                className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add masjid time</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Desktop status actions */}
      <div className="mt-3.5 hidden gap-2 sm:flex">
        {NEXT_OPTIONS.map((opt) => {
          const active = status === opt.status;
          const activeStyle =
            opt.status === null
              ? 'bg-page text-ink border-hairline'
              : opt.status === 'missed'
                ? 'bg-garnet-soft text-garnet border-garnet'
                : opt.status === 'delayed'
                  ? 'bg-saffron text-on-saffron border-saffron'
                  : 'bg-cobalt text-white border-cobalt';

          return (
            <button
              key={String(opt.status)}
              type="button"
              onClick={() => onStatusChange(opt.status)}
              aria-label={`${label.en}: ${opt.label}`}
              title={opt.label}
              className={`flex-1 rounded-[12px] border py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? activeStyle
                  : 'border-hairline bg-page text-ink-2 hover:text-ink hover:border-cobalt/40'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Mobile slide-to-finish & status picker */}
      <div className="mt-3.5 space-y-2 sm:hidden">
        <SlideToFinish
          completed={status === 'prayed' || status === 'jamah' || status === 'delayed'}
          dark={dark}
          label={`Slide to log ${label.en}`}
          completedLabel={cfg?.label ?? 'Prayed'}
          onFinish={() =>
            onStatusChange(
              status === 'prayed' || status === 'jamah' || status === 'delayed'
                ? null
                : 'prayed',
            )
          }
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
            className="min-h-10 w-full rounded-[12px] border border-hairline bg-page text-ink px-3 text-xs"
          >
            <option value="">More options…</option>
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
