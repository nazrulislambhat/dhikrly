'use client';

import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { PrayerTimesResult } from '@/types/salah';
import { getMakroohIntervals, checkMakroohStatus } from '@/lib/makroohTimes';
import { formatTime } from '@/lib/prayerTimes';

interface MakroohTimesCardProps {
  times: PrayerTimesResult;
  timezone: string;
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
  now?: Date;
  asrMethod?: 'Standard' | 'Hanafi';
}

/**
 * Whether a voluntary prayer is fine right now, with the day's three
 * prohibited windows behind a disclosure.
 */
export default function MakroohTimesCard({
  times,
  timezone,
  now = new Date(),
  asrMethod = 'Standard',
}: MakroohTimesCardProps) {
  const { isMakrooh, activeInterval, minutesRemaining } = checkMakroohStatus(times, now, asrMethod);
  const intervals = getMakroohIntervals(times, asrMethod);

  return (
    <Card>
      <Collapsible
        defaultIsOpen={false}
        trigger={
          <HStack gap={2} vAlign="center">
            <StatusDot
              variant={isMakrooh ? 'error' : 'success'}
              label={isMakrooh ? 'Prohibited time' : 'Voluntary prayer allowed'}
            />
            <Text weight="semibold">
              {isMakrooh && activeInterval
                ? `${activeInterval.name}, ${minutesRemaining} min left`
                : 'Voluntary prayer is fine now'}
            </Text>
          </HStack>
        }
      >
        <VStack gap={3} className="pt-2">
          <List hasDividers density="compact" edge="flush">
            {intervals.map((int) => (
              <ListItem
                key={int.id}
                label={
                  <HStack gap={2} vAlign="center">
                    <Text weight={activeInterval?.id === int.id ? 'semibold' : 'normal'}>{int.name}</Text>
                    <Text color="secondary" className="font-[family-name:var(--dhikrly-font-arabic)]">
                      <span lang="ar" dir="rtl">
                        {int.nameAr}
                      </span>
                    </Text>
                  </HStack>
                }
                description={<Text type="supporting" color="secondary">{int.description}</Text>}
                endContent={
                  <Text hasTabularNumbers className="whitespace-nowrap">
                    <span suppressHydrationWarning>
                      {formatTime(int.start, timezone)} to {formatTime(int.end, timezone)}
                    </span>
                  </Text>
                }
                align="first-line"
              />
            ))}
          </List>
          <Text as="p" type="supporting" color="secondary">
            The Prophet ﷺ forbade voluntary prayer while the sun rises, at its zenith until it passes the
            meridian, and while it sets (Ṣaḥīḥ Muslim 831). In the Ḥanafī school the sunset window starts
            about 10 minutes before Maghrib; the standard calculation uses about 20.
            {asrMethod === 'Hanafi' ? ' Times shown use the Ḥanafī timing.' : ''}
          </Text>
        </VStack>
      </Collapsible>
    </Card>
  );
}
