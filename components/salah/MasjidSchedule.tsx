'use client';

import { Bell } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Table, proportional, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import { formatTimeString } from '@/lib/prayerTimes';
import type { LocalMasjidItem, LocalPrayerTiming, PrayerName } from '@/types/salah';
import { MAX_LOCAL_MASJIDS, PRAYERS, PRAYER_LABELS } from '@/types/salah';

interface MasjidScheduleProps {
  masjids: LocalMasjidItem[];
  primaryId: string;
  onEdit: (id: string) => void;
  /** Absent once the list is full. */
  onAdd?: () => void;
  onMakePrimary: (id: string) => void;
}

type Row = { id: string; name: string; label?: string; isPrimary: boolean } & Record<
  PrayerName,
  LocalPrayerTiming | undefined
>;

function TimingCell({ timing }: { timing?: LocalPrayerTiming }) {
  if (!timing?.azanTime && !timing?.iqamahTime) {
    return (
      <Text color="secondary" aria-label="Not set">
        –
      </Text>
    );
  }
  return (
    <VStack gap={0}>
      <Text weight="semibold" hasTabularNumbers className="whitespace-nowrap">
        {timing.iqamahTime ? formatTimeString(timing.iqamahTime) : '–'}
      </Text>
      {timing.azanTime && (
        <HStack gap={1} vAlign="center">
          <Text type="supporting" color="secondary" hasTabularNumbers className="whitespace-nowrap">
            Adhān {formatTimeString(timing.azanTime)}
          </Text>
          {timing.notifyAzan && <Icon icon={Bell} size="xsm" color="secondary" label="Reminder on" />}
        </HStack>
      )}
    </VStack>
  );
}

/**
 * The person's masjids and their iqāmah times for the five prayers, one row
 * each. The primary masjid drives adhān reminders.
 */
export default function MasjidSchedule({ masjids, primaryId, onEdit, onAdd, onMakePrimary }: MasjidScheduleProps) {
  const rows: Row[] = masjids.map((m) => ({
    id: m.id,
    name: m.name,
    label: m.label,
    isPrimary: m.id === primaryId,
    fajr: m.timings?.fajr,
    dhuhr: m.timings?.dhuhr,
    asr: m.timings?.asr,
    maghrib: m.timings?.maghrib,
    isha: m.timings?.isha,
  }));

  const columns: TableColumn<Row>[] = [
    {
      key: 'name',
      header: 'Masjid',
      width: proportional(1.6, { minWidth: 160 }),
      renderCell: (row) => (
        <VStack gap={1} hAlign="start">
          <Text weight="semibold">{row.name}</Text>
          {row.isPrimary ? (
            <Text type="supporting" color="secondary">
              Primary{row.label ? `, ${row.label}` : ''}
            </Text>
          ) : (
            <Button
              label={`Make ${row.name} primary`}
              variant="ghost"
              size="sm"
              className="-ms-2"
              onClick={() => onMakePrimary(row.id)}
            >
              Make primary
            </Button>
          )}
        </VStack>
      ),
    },
    ...PRAYERS.map<TableColumn<Row>>((p) => ({
      key: p,
      header: PRAYER_LABELS[p].en,
      width: proportional(1, { minWidth: 96 }),
      renderCell: (row) => <TimingCell timing={row[p]} />,
    })),
  ];

  return (
    <Card>
      <VStack gap={4}>
        <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={2} className="text-base">
              Your masjids
            </Heading>
            <Text type="supporting" color="secondary">
              Iqāmah times, with adhān below. {masjids.length} of {MAX_LOCAL_MASJIDS}
            </Text>
          </VStack>
          <HStack gap={2}>
            {onAdd && (
              <Button
                label="Add"
                variant="ghost"
                icon={<SanctuaryIcon glyph="plus" size={16} />}
                onClick={onAdd}
              />
            )}
            <Button label="Manage" variant="secondary" onClick={() => onEdit(primaryId)} />
          </HStack>
        </HStack>
        <Table data={rows} columns={columns} idKey="id" density="compact" verticalAlign="top" />
      </VStack>
    </Card>
  );
}
