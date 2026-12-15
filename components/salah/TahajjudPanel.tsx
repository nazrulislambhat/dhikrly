'use client';

import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { DayLog, PrayerTimesResult } from '@/types/salah';
import { formatTime } from '@/lib/prayerTimes';

interface TahajjudPanelProps {
  tahajjud: DayLog['tahajjud'];
  times: PrayerTimesResult | null;
  timezone: string;
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
  onUpdate: (patch: Partial<DayLog['tahajjud']>) => void;
}

export default function TahajjudPanel({ tahajjud, times, timezone, onUpdate }: TahajjudPanelProps) {
  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2} className="text-base">
            Tahajjud
          </Heading>
          {times && (
            <Text type="supporting" color="secondary">
              <span suppressHydrationWarning>
                The last third of the night begins at {formatTime(times.lastThirdOfNight, timezone)}
              </span>
            </Text>
          )}
        </VStack>
        <Switch
          label="Prayed tonight"
          labelPosition="start"
          labelSpacing="spread"
          value={Boolean(tahajjud.prayed)}
          onChange={(checked) => onUpdate({ prayed: checked })}
        />
        {tahajjud.prayed && (
          <Grid columns={2} gap={3}>
            <NumberInput
              label="Rakʿāt"
              value={tahajjud.rakats || null}
              min={2}
              max={20}
              step={2}
              isIntegerOnly
              placeholder="8"
              onChange={(value) => onUpdate({ rakats: value })}
            />
            <NumberInput
              label="Duration"
              units="min"
              value={tahajjud.durationMinutes || null}
              min={5}
              max={180}
              step={5}
              isIntegerOnly
              placeholder="30"
              onChange={(value) => onUpdate({ durationMinutes: value })}
            />
          </Grid>
        )}
      </VStack>
    </Card>
  );
}
