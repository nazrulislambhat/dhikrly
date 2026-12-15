'use client';

import { useState } from 'react';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';
import { PRAYERS, PRAYER_LABELS } from '@/types/salah';
import type { LocalPrayerTiming, PrayerName, PrayerStatus } from '@/types/salah';
import type { MasjidPrayerItem } from '@/components/salah/PrayerCard';

export interface PrayerListProps {
  times: {
    fajr: Date;
    sunrise: Date;
    dhuhr: Date;
    asr: Date;
    maghrib: Date;
    isha: Date;
  } | null;
  log: Record<PrayerName, PrayerStatus>;
  timezone: string;
  current: PrayerName | null;
  next: PrayerName;
  minutesUntilNext: number;
  isToday: boolean;
  masjids?: MasjidPrayerItem[];
  onStatusChange: (prayer: PrayerName, status: PrayerStatus) => void;
  onEditLocalTiming?: (prayer: PrayerName, masjidId?: string) => void;
}

function formatCountdownPhrase(mins: number): string {
  if (mins <= 0) return 'now';
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `in ${h} hr ${m} min` : `in ${h} hr`;
}

const STATUS_OPTIONS: { status: PrayerStatus; label: string }[] = [
  { status: 'prayed', label: 'Prayed' },
  { status: 'jamah', label: 'Jamāʿah' },
  { status: 'delayed', label: 'Delayed' },
  { status: 'missed', label: 'Missed' },
  { status: null, label: 'Clear' },
];

export function PrayerList({
  times,
  log,
  timezone,
  current,
  next,
  minutesUntilNext,
  isToday,
  masjids = [],
  onStatusChange,
  onEditLocalTiming,
}: PrayerListProps) {
  const [expandedPrayer, setExpandedPrayer] = useState<PrayerName | null>(null);

  const timeMap: Record<PrayerName, Date | null> = {
    fajr: times?.fajr ?? null,
    dhuhr: times?.dhuhr ?? null,
    asr: times?.asr ?? null,
    maghrib: times?.maghrib ?? null,
    isha: times?.isha ?? null,
  };

  const renderPrayerRow = (prayer: PrayerName) => {
    const status = log[prayer] ?? null;
    const isPrayed = status === 'prayed' || status === 'jamah' || status === 'delayed';
    const isNext = isToday && !isPrayed && next === prayer && current !== prayer;
    const isCurrent = isToday && current === prayer && !isPrayed;
    const prayerDate = timeMap[prayer];
    const formattedClock = prayerDate ? formatTime(prayerDate, timezone) : '—';

    let metaText = formattedClock;
    if (status === 'jamah') {
      metaText = `Jamāʿah, ${formattedClock}`;
    } else if (status === 'delayed') {
      metaText = `Delayed, ${formattedClock}`;
    } else if (status === 'prayed') {
      metaText = `Prayed, ${formattedClock}`;
    } else if (status === 'missed') {
      metaText = `Missed, ${formattedClock}`;
    } else if (isNext) {
      metaText = `${formatCountdownPhrase(minutesUntilNext)}, ${formattedClock}`;
    } else if (isCurrent) {
      metaText = `Current, ${formattedClock}`;
    }

    const dotClass = isPrayed
      ? 'pk-dot pk-dot--prayed'
      : isNext || isCurrent
        ? 'pk-dot pk-dot--next'
        : 'pk-dot';

    const primaryMasjid = masjids.find((m) => m.isPrimary) ?? masjids[0];
    const masjidTiming: LocalPrayerTiming | null = primaryMasjid?.timing ?? null;
    const isExpanded = expandedPrayer === prayer;

    return (
      <div key={prayer} className="border-b border-vein">
        <div
          className={`pk-row !border-b-0 ${isNext || isCurrent ? 'pk-row--next' : ''}`}
        >
          <button
            type="button"
            onClick={() => onStatusChange(prayer, isPrayed ? null : 'prayed')}
            aria-pressed={isPrayed}
            className="flex flex-1 items-center gap-[var(--space-4)] min-h-[var(--tap-min)] bg-transparent border-0 p-0 text-left text-inherit cursor-pointer"
          >
            <span className={dotClass} aria-hidden="true" />
            <span className="pk-row__main pk-display text-[22px] font-bold">
              {PRAYER_LABELS[prayer].en}
            </span>
            <span suppressHydrationWarning className="pk-row__meta whitespace-nowrap">
              {metaText}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setExpandedPrayer(isExpanded ? null : prayer)}
            aria-expanded={isExpanded}
            aria-label={`Options for ${PRAYER_LABELS[prayer].en}`}
            className="min-h-[var(--tap-min)] px-2 bg-transparent border-0 text-[13px] font-medium text-ink-subtle hover:text-lapis cursor-pointer shrink-0"
          >
            {isExpanded ? 'Close' : 'Log'}
          </button>
        </div>

        {isExpanded && (
          <div className="pb-[var(--space-4)] pt-1 pl-[30px] space-y-3">
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const selected = status === opt.status;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onStatusChange(prayer, opt.status)}
                    className={`min-h-[var(--tap-min)] border-[1.5px] px-3 py-1.5 text-[14px] font-medium cursor-pointer ${
                      selected
                        ? opt.status === 'prayed' || opt.status === 'jamah' || opt.status === 'delayed'
                          ? 'border-carnelian bg-bg-panel text-carnelian font-semibold'
                          : opt.status === 'missed'
                            ? 'border-carnelian text-carnelian font-semibold'
                            : 'border-frame bg-bg-panel text-ink font-semibold'
                        : 'border-vein bg-bg-raised text-ink-muted hover:border-frame'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {primaryMasjid && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-subtle pt-1">
                <span>
                  {primaryMasjid.name}:{' '}
                  {masjidTiming?.iqamahTime
                    ? `Iqāmah ${formatTimeString(masjidTiming.iqamahTime)}`
                    : masjidTiming?.azanTime
                      ? `Adhān ${formatTimeString(masjidTiming.azanTime)}`
                      : 'No local timing set'}
                </span>
                {onEditLocalTiming && (
                  <button
                    type="button"
                    onClick={() => onEditLocalTiming(prayer, primaryMasjid.id)}
                    className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)] !py-0 text-[13px]"
                  >
                    Edit mosque time
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {PRAYERS.map((prayer) => (
        <div key={prayer}>
          {renderPrayerRow(prayer)}
          {/* Sunrise sits between Fajr and Dhuhr with no dot per Parchinkari PrayerList spec */}
          {prayer === 'fajr' && times?.sunrise && (
            <div className="pk-row text-ink-muted">
              <span className="w-[14px] shrink-0" aria-hidden="true" />
              <span className="pk-row__main pk-display text-[20px] font-semibold text-ink-muted">
                Sunrise
              </span>
              <span suppressHydrationWarning className="pk-row__meta whitespace-nowrap">
                {formatTime(times.sunrise, timezone)}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
