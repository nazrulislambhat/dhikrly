'use client';

import { useState } from 'react';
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
  { label: string; Icon: LucideIcon; darkBg: string; lightBg: string; darkText: string; lightText: string }
> = {
  prayed:  { label: 'Prayed',      Icon: Check,   darkBg: 'bg-[#08A045]/20', lightBg: 'bg-[#08A045]/10',  darkText: 'text-[#08A045]', lightText: 'text-[#08A045]' },
  jamah:   { label: "Jamā'ah",    Icon: Landmark, darkBg: 'bg-[#0B6E4F]/25', lightBg: 'bg-[#0B6E4F]/10',  darkText: 'text-[#0B6E4F]', lightText: 'text-[#0B6E4F]' },
  delayed: { label: 'Delayed',     Icon: Clock3,  darkBg: 'bg-[#DDB771]/20', lightBg: 'bg-[#DDB771]/10',  darkText: 'text-[#DDB771]', lightText: 'text-[#073B3A]' },
  missed:  { label: 'Missed',      Icon: X,       darkBg: 'bg-red-500/15',    lightBg: 'bg-red-50',       darkText: 'text-red-400',   lightText: 'text-red-600'    },
};

const NEXT_OPTIONS: { status: PrayerStatus; label: string; Icon: LucideIcon }[] = [
  { status: 'prayed',  label: 'Prayed',   Icon: Check },
  { status: 'jamah',   label: "Jamā'ah", Icon: Landmark },
  { status: 'delayed', label: 'Delayed', Icon: Clock3 },
  { status: 'missed',  label: 'Missed',  Icon: X },
  { status: null,      label: 'Clear',   Icon: Circle },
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

  // Controlled by the page when it tracks the masjid tab; otherwise local.
  const [localTab, setCardTab] = useState<string>(activeMasjidTab);
  const cardTab = onSelectMasjidTab ? activeMasjidTab : localTab;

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

  // Filter which masjids to display based on active card tab
  const displayedMasjids =
    cardTab === 'all'
      ? effectiveMasjids
      : effectiveMasjids.filter((m) => m.id === cardTab);

  const finalDisplayed =
    displayedMasjids.length > 0 ? displayedMasjids : effectiveMasjids;

  const done = status === 'prayed' || status === 'jamah' || status === 'delayed';

  return (
    <div
      className={`relative min-w-0 max-w-full overflow-hidden rounded-3xl border p-4 sm:p-5 ${
        isCurrent
          ? 'border-primary bg-surface shadow-sm ring-1 ring-primary/30'
          : isNext
            ? 'border-gold bg-surface shadow-sm'
            : 'border-border bg-surface shadow-xs'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-lg font-bold text-ink">{label.en}</h3>
            <span lang="ar" dir="rtl" className="font-arabic text-base leading-none text-muted">
              {label.ar}
            </span>
            {isCurrent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-bold text-mint-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> Now
              </span>
            )}
            {isNext && (
              <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[11px] font-bold text-gold-ink">Next</span>
            )}
          </div>
          {endTime && (
            <p suppressHydrationWarning className="mt-0.5 text-[13px] text-muted">
              Until {formatTime(endTime, timezone)}
              {endLabel ? ` · ${endLabel}` : ''}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p suppressHydrationWarning className="font-display text-xl font-bold tabular-nums text-ink">
            {time ? formatTime(time, timezone) : '—'}
          </p>
          {cfg && (
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                dark ? `${cfg.darkBg} ${cfg.darkText}` : `${cfg.lightBg} ${cfg.lightText}`
              }`}
            >
              <cfg.Icon className="h-3.5 w-3.5" aria-hidden="true" /> {cfg.label}
            </span>
          )}
        </div>
      </div>

      {/* Local masjid times */}
      {effectiveMasjids.length > 0 ? (
        <div className="mt-3 space-y-1.5">
          {effectiveMasjids.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Masjid">
              <button
                type="button"
                onClick={() => handleTabClick('all')}
                aria-pressed={cardTab === 'all'}
                className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                  cardTab === 'all' ? 'bg-primary text-primary-fg' : 'border border-border bg-surface text-ink hover:bg-surface-hover'
                }`}
              >
                All ({effectiveMasjids.length})
              </button>
              {effectiveMasjids.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleTabClick(m.id)}
                  aria-pressed={cardTab === m.id}
                  className={`inline-flex min-h-8 max-w-[11rem] items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                    cardTab === m.id ? 'bg-primary text-primary-fg' : 'border border-border bg-surface text-ink hover:bg-surface-hover'
                  }`}
                >
                  {m.isPrimary && <Star className="h-3 w-3 shrink-0 fill-current text-gold" aria-hidden="true" />}
                  <span className="truncate">{m.name}</span>
                </button>
              ))}
            </div>
          )}
          {finalDisplayed.map((m) => {
            const t = m.timing;
            const hasTimes = Boolean(t?.azanTime || t?.iqamahTime);
            return (
              <div key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-mint px-3 py-2 text-[13px] text-mint-ink">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
                  <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{m.name}</span>
                </span>
                {hasTimes ? (
                  <span className="inline-flex flex-wrap items-center gap-x-2">
                    {t?.azanTime && (
                      <span className="inline-flex items-center gap-1">
                        Adhān <strong>{formatTimeString(t.azanTime)}</strong>
                        {t.notifyAzan && <Bell className="h-3.5 w-3.5" aria-label="Adhān reminder on" />}
                      </span>
                    )}
                    {t?.iqamahTime && (
                      <span>
                        Iqāmah <strong>{formatTimeString(t.iqamahTime)}</strong>
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="opacity-75">No times yet</span>
                )}
                {onEditLocalTiming && (
                  <button
                    type="button"
                    onClick={() => onEditLocalTiming(m.id)}
                    className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold hover:bg-surface/60"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    {hasTimes ? 'Edit' : 'Set'}
                    <span className="sr-only"> times for {m.name}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : onEditLocalTiming ? (
        <button
          type="button"
          onClick={() => onEditLocalTiming()}
          className="mt-2 inline-flex min-h-8 items-center gap-1 text-[13px] font-medium text-icon hover:underline"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add your masjid&rsquo;s times
        </button>
      ) : null}

      {/* Phones: slide to log, so a stray tap never marks a prayer */}
      <div className="mt-3 sm:hidden">
        <SlideToFinish
          completed={done}
          dark={dark}
          label={`Slide to finish ${label.en}`}
          completedLabel={cfg?.label ?? 'Prayed'}
          onFinish={() => onStatusChange(done ? null : 'prayed')}
        />
      </div>

      {/* Every status, one tap; tapping the active one clears it */}
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:mt-4 sm:grid-cols-4" role="group" aria-label={`${label.en} status`}>
        {NEXT_OPTIONS.filter((opt) => opt.status !== null).map((opt) => {
          const active = status === opt.status;
          return (
            <button
              key={String(opt.status)}
              type="button"
              onClick={() => onStatusChange(active ? null : opt.status)}
              aria-pressed={active}
              aria-label={`${label.en}: ${opt.label}`}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl px-1 text-xs font-semibold transition-colors ${
                active
                  ? opt.status === 'missed'
                    ? 'bg-red-600 text-white'
                    : opt.status === 'delayed'
                      ? 'bg-gold text-deep'
                      : 'bg-primary text-primary-fg'
                  : 'border border-border bg-canvas text-ink hover:bg-surface-hover'
              }`}
            >
              <opt.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
