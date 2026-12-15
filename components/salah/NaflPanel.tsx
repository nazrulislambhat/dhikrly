'use client';

import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import type { DayLog } from '@/types/salah';

interface NaflPanelProps {
  nafl: DayLog['nafl'];
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
  onToggle: (key: keyof DayLog['nafl']) => void;
}

const NAFL = [
  { key: 'ishraq' as const, label: 'Ishrāq', desc: 'About 15 to 20 minutes after sunrise, 2 to 4 rakʿāt' },
  { key: 'duha' as const, label: 'Ḍuḥā', desc: 'Mid-morning, 2 to 12 rakʿāt' },
  { key: 'awwabin' as const, label: 'Awwābīn', desc: 'After Maghrib, 6 rakʿāt' },
];

export default function NaflPanel({ nafl, onToggle }: NaflPanelProps) {
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2} className="text-base">
          Nafl prayers
        </Heading>
        {NAFL.map((n) => (
          <CheckboxInput
            key={n.key}
            label={n.label}
            description={n.desc}
            value={Boolean(nafl[n.key])}
            onChange={() => onToggle(n.key)}
          />
        ))}
      </VStack>
    </Card>
  );
}
