'use client';

import { Bell } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { VStack } from '@astryxdesign/core/VStack';
import type { PrayerName, PrayerStatus, LocalPrayerTiming } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { formatTime, formatTimeString } from '@/lib/prayerTimes';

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
  /** The person's masjids; the card shows the primary one's times. */
  allMasjids?: MasjidPrayerItem[];
  onEditLocalTiming?: (masjidId?: string) => void;
  onStatusChange: (status: PrayerStatus) => void;
}

const NOT_LOGGED = 'none';

/** Every state in one row, so changing a log is one tap. */
const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'prayed', label: 'Prayed' },
  { value: 'jamah', label: 'Jamāʿah' },
  { value: 'delayed', label: 'Late' },
  { value: 'missed', label: 'Missed' },
];

const ARABIC = 'font-[family-name:var(--dhikrly-font-arabic)]';

export default function PrayerCard({
  prayer,
  status,
  time,
  endTime,
  endLabel,
  timezone,
  isCurrent,
  isNext,
  allMasjids = [],
  onEditLocalTiming,
  onStatusChange,
}: PrayerCardProps) {
  const label = PRAYER_LABELS[prayer];
  const masjid = allMasjids.find((m) => m.isPrimary) ?? allMasjids[0];
  const timing = masjid?.timing;
  const hasTimes = Boolean(timing?.azanTime || timing?.iqamahTime);

  return (
    <Card
      className={
        isCurrent
          ? 'ring-2 ring-[var(--dhikrly-color-prayer-now)]'
          : undefined
      }
    >
      <VStack gap={4}>
        <HStack gap={3} hAlign="between" vAlign="start">
          <VStack gap={0.5} className="min-w-0">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Heading level={3} className="text-lg">
                {label.en}
              </Heading>
              <Text color="secondary" className={`${ARABIC} text-lg leading-none`}>
                <span lang="ar" dir="rtl">
                  {label.ar}
                </span>
              </Text>
              {isCurrent && (
                <Text weight="semibold" className="text-[var(--dhikrly-color-prayer-now)]">
                  Now
                </Text>
              )}
              {isNext && (
                <Text weight="semibold" color="secondary">
                  Next
                </Text>
              )}
            </HStack>
            {endTime && (
              <Text type="supporting" color="secondary">
                <span suppressHydrationWarning>
                  Until {endLabel ? `${endLabel} at ` : ''}
                  {formatTime(endTime, timezone)}
                </span>
              </Text>
            )}
          </VStack>
          <Text type="large" weight="semibold" hasTabularNumbers className="shrink-0">
            <span suppressHydrationWarning>{time ? formatTime(time, timezone) : '–'}</span>
          </Text>
        </HStack>

        {masjid ? (
          <HStack gap={3} vAlign="center" wrap="wrap" className="border-t border-[var(--color-border)] pt-3">
            <Text weight="medium" className="min-w-0 truncate">
              {masjid.name}
            </Text>
            {hasTimes ? (
              <HStack gap={3} vAlign="center" wrap="wrap">
                {timing?.azanTime && (
                  <HStack gap={1} vAlign="center">
                    <Text color="secondary" hasTabularNumbers>
                      Adhān {formatTimeString(timing.azanTime)}
                    </Text>
                    {timing.notifyAzan && <Icon icon={Bell} size="xsm" color="secondary" label="Reminder on" />}
                  </HStack>
                )}
                {timing?.iqamahTime && (
                  <Text color="secondary" hasTabularNumbers>
                    Iqāmah {formatTimeString(timing.iqamahTime)}
                  </Text>
                )}
              </HStack>
            ) : (
              <Text color="secondary">No times yet</Text>
            )}
            {onEditLocalTiming && (
              <Button
                label={hasTimes ? `Edit ${masjid.name} times` : `Set ${masjid.name} times`}
                variant="ghost"
                size="sm"
                className="ms-auto"
                onClick={() => onEditLocalTiming(masjid.id)}
              >
                {hasTimes ? 'Edit' : 'Set times'}
              </Button>
            )}
          </HStack>
        ) : null}

        <HStack gap={2} vAlign="center">
          <VStack className="min-w-0 flex-1">
            <SegmentedControl
              label={`${label.en} status`}
              layout="fill"
              size="sm"
              value={status ?? NOT_LOGGED}
              onChange={(value) => onStatusChange(value === NOT_LOGGED ? null : (value as PrayerStatus))}
            >
              {STATUS_OPTIONS.map((opt) => (
                <SegmentedControlItem key={opt.value} value={opt.value} label={opt.label} />
              ))}
            </SegmentedControl>
          </VStack>
          {status && (
            <Button
              label={`Clear ${label.en}`}
              variant="ghost"
              size="sm"
              onClick={() => onStatusChange(null)}
            >
              Clear
            </Button>
          )}
        </HStack>
      </VStack>
    </Card>
  );
}
