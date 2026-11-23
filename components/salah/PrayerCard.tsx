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

  const [cardTab, setCardTab] = useState<string>(activeMasjidTab);

  useEffect(() => {
    if (activeMasjidTab) {
      setCardTab(activeMasjidTab);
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

  const baseCard = dark
    ? 'bg-white/[0.04] border-white/[0.07]'
    : 'bg-white border-stone-200 shadow-sm';
  const currentCard = dark
    ? 'bg-emerald-400/[0.08] border-emerald-400/30'
    : 'bg-emerald-50/80 border-emerald-300/60 shadow-sm';
  const nextCard = dark
    ? 'bg-white/[0.06] border-white/[0.12]'
    : 'bg-white border-stone-300 shadow-sm';

  const cardClass = isCurrent ? currentCard : isNext ? nextCard : baseCard;

  // Filter which masjids to display based on active card tab
  const displayedMasjids =
    cardTab === 'all'
      ? effectiveMasjids
      : effectiveMasjids.filter((m) => m.id === cardTab);

  const finalDisplayed =
    displayedMasjids.length > 0 ? displayedMasjids : effectiveMasjids;

  return (
    <div className={`relative rounded-2xl border p-4 sm:p-5 hover-lift transition-all shadow-sm min-w-0 max-w-full overflow-hidden ${cardClass}`}>
      <div className="flex items-center gap-4">
        {/* Prayer info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className={`font-serif text-base sm:text-lg font-bold scroll-reveal-text ${dark ? 'text-stone-100' : 'text-stone-900'}`}>
              {label.en}
            </h3>
            <span className={`font-arabic text-sm ${dark ? 'text-stone-400' : 'text-stone-500'}`} dir="rtl">
              {label.ar}
            </span>
            {isCurrent && (
              <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                dark
                  ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs'
              }`}>
                ● Now
              </span>
            )}
            {isNext && (
              <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                dark
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                  : 'bg-amber-100 text-amber-800 border border-amber-200 shadow-2xs'
              }`}>
                Next
              </span>
            )}
          </div>

          {/* Automatic calculation window */}
          <div suppressHydrationWarning className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span suppressHydrationWarning className={`font-bold ${dark ? 'text-emerald-300' : 'text-emerald-800'}`}>
              Start: {time ? formatTime(time, timezone) : '—'}
            </span>
            {endTime && (
              <span suppressHydrationWarning className={`font-medium ${dark ? 'text-stone-400' : 'text-stone-500'}`}>
                End: {formatTime(endTime, timezone)}
                {endLabel && <span className="opacity-75"> ({endLabel})</span>}
              </span>
            )}
          </div>

          {/* Local Masjid Timings Area (Shows all mosques or respective tab) */}
          {effectiveMasjids.length > 0 ? (
            <div className="mt-2.5 space-y-1.5">
              {/* Mini Tab Switcher when multiple mosques exist */}
              {effectiveMasjids.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 pb-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wider mr-1 ${dark ? 'text-stone-500' : 'text-stone-400'}`}>
                    Mosque:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTabClick('all')}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ${
                      cardTab === 'all'
                        ? dark
                          ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-emerald-600 text-white shadow-xs'
                        : dark
                          ? 'bg-white/5 text-stone-400 hover:text-stone-200'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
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
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ${
                          isTabActive
                            ? dark
                              ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-emerald-600 text-white shadow-xs'
                            : dark
                              ? 'bg-white/5 text-stone-400 hover:text-stone-200'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {m.isPrimary && <Star className="h-2.5 w-2.5 fill-current text-amber-400" />}
                        <span className="truncate max-w-[100px]">{m.name}</span>
                        {m.label && <span className="opacity-75 text-[9px]">({m.label})</span>}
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
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs border transition-all ${
                      dark
                        ? 'bg-white/[0.03] border-white/[0.08] text-stone-200'
                        : 'bg-emerald-50/70 border-emerald-100 text-emerald-950'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300 min-w-0">
                        <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[120px] sm:max-w-none">{m.name}:</span>
                        {m.label && (
                          <span
                            className={`rounded px-1.5 py-0.2 text-[9px] font-medium shrink-0 ${
                              dark ? 'bg-white/10 text-stone-300' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {m.label}
                          </span>
                        )}
                      </span>

                      {hasTimes ? (
                        <>
                          {t?.azanTime && (
                            <span className="inline-flex items-center gap-1">
                              <span className="opacity-70">Azan</span>
                              <strong className="font-semibold">{formatTimeString(t.azanTime)}</strong>
                              {t.notifyAzan && (
                                <span
                                  title={`Azan notification planned${
                                    t.notifyOffsetMinutes ? ` (${t.notifyOffsetMinutes}m before)` : ''
                                  }`}
                                  className="inline-flex items-center text-amber-600 dark:text-amber-400"
                                >
                                  <Bell className="h-3 w-3" aria-hidden="true" />
                                </span>
                              )}
                            </span>
                          )}
                          {t?.iqamahTime && (
                            <span className="inline-flex items-center gap-1">
                              <span className="opacity-40">·</span>
                              <span className="opacity-70">Iqāmah</span>
                              <strong className="font-semibold text-emerald-800 dark:text-emerald-300">
                                {formatTimeString(t.iqamahTime)}
                              </strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] opacity-60 italic">No timings configured</span>
                      )}
                    </div>

                    {onEditLocalTiming && (
                      <button
                        type="button"
                        onClick={() => onEditLocalTiming(m.id)}
                        title={`Update timings for ${m.name}`}
                        className={`ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${
                          dark
                            ? 'text-stone-400 hover:text-stone-100 hover:bg-white/5'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-emerald-100/60'
                        }`}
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
                className={`inline-flex items-center gap-1 text-[11px] font-medium transition ${
                  dark ? 'text-stone-500 hover:text-stone-300' : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add local masjid time</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Status badge */}
        {cfg && (
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${dark ? `${cfg.darkBg} ${cfg.darkText}` : `${cfg.lightBg} ${cfg.lightText}`}`}>
              <cfg.Icon className="h-3.5 w-3.5" aria-hidden="true" /> {cfg.label}
          </span>
        )}
      </div>

      {/* Desktop status actions */}
      <div className="mt-3 hidden gap-2 sm:flex">
        {NEXT_OPTIONS.map(opt => (
          <button
            key={String(opt.status)}
            onClick={() => onStatusChange(opt.status)}
            aria-label={`${label.en}: ${opt.label}`}
            title={opt.label}
            className={`flex-1 rounded-full py-2 text-[11px] font-semibold transition-all active:scale-95 cursor-pointer ${
              status === opt.status
                ? opt.status === null
                  ? dark ? 'bg-white/10 text-stone-200 border border-white/20' : 'bg-stone-200 text-stone-800 border border-stone-300'
                  : opt.status === 'prayed'
                    ? 'bg-[#08A045] text-white shadow-xs'
                    : opt.status === 'jamah'
                      ? 'bg-[#0B6E4F] text-white shadow-xs'
                      : opt.status === 'delayed'
                        ? 'bg-[#DDB771] text-[#073B3A] shadow-xs'
                        : 'bg-red-500 text-white shadow-xs'
                : dark
                  ? 'bg-white/[0.04] text-stone-400 hover:bg-white/[0.08] hover:text-stone-200 border border-white/[0.06]'
                  : 'bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-stone-200/80 shadow-2xs'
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
            className="min-h-10 w-full rounded-lg border border-border bg-surface text-ink px-3 text-xs"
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
