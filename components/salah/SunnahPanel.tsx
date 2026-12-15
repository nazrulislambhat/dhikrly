'use client';

import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { DayLog } from '@/types/salah';
import { SUNNAH_DEF } from '@/types/salah';

interface SunnahPanelProps {
  sunnah: DayLog['sunnah'];
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
  onToggle: (key: keyof DayLog['sunnah']) => void;
}

export default function SunnahPanel({ sunnah, onToggle }: SunnahPanelProps) {
  const done = SUNNAH_DEF.filter((s) => sunnah[s.key]).length;

  return (
    <Card>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center">
          <Heading level={2} className="text-base">
            Sunnah prayers
          </Heading>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {done} of {SUNNAH_DEF.length}
          </Text>
        </HStack>
        {SUNNAH_DEF.map((s) => (
          <CheckboxInput
            key={s.key}
            label={`${s.rakats} rakʿāt ${s.when} ${s.label.split(' ').slice(2).join(' ')}`}
            value={Boolean(sunnah[s.key])}
            onChange={() => onToggle(s.key)}
          />
        ))}
      </VStack>
    </Card>
  );
}
