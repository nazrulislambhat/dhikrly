'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import {
  JUMUAH_SUNNAH_ITEMS,
  getJumuahState,
  isJumuahTimeWindow,
  saveJumuahState,
  type JumuahState,
} from '@/lib/jumuah';

interface JumuahBannerProps {
  /** Kept for existing callers; the card follows the theme on its own. */
  dark?: boolean;
  dhuhrTime?: string | Date;
  maghribTime?: string | Date;
  asrTime?: string | Date;
}

const SALAWAT_GOAL = 100;
const UPDATED_EVENT = 'dhikrly:jumuah-updated';

function formatTime(val?: string | Date): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return String(val);
}

function subscribe(onChange: () => void) {
  window.addEventListener(UPDATED_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(UPDATED_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** This Friday's saved progress, read straight from storage and kept in step with other tabs. */
function useJumuahState(fridayKey: string): JumuahState | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(getJumuahState(fridayKey)),
    () => null,
  );
  return useMemo(() => (raw ? (JSON.parse(raw) as JumuahState) : null), [raw]);
}

/**
 * Shown from Thursday's Maghrib until Friday ends: the Friday prayer, the last
 * hour before Maghrib, a ṣalawāt count and the day's sunan.
 */
export default function JumuahBanner({ dhuhrTime, maghribTime, asrTime }: JumuahBannerProps) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const windowInfo = useMemo(() => isJumuahTimeWindow(now), [now]);
  const fridayKey = windowInfo.fridayDateStr;
  const state = useJumuahState(fridayKey);

  // Nothing on the server or outside Thursday night and Friday.
  if (!state || !windowInfo.isJumuah) return null;

  const save = (next: JumuahState) => saveJumuahState(fridayKey, next);

  const toggleSunnah = (id: string, done: boolean) => {
    const next: JumuahState = {
      ...state,
      completedSunnahs: { ...state.completedSunnahs, [id]: done },
    };
    if (id === 'surah_kahf') next.kahfRead = done;
    save(next);
  };

  const addSalawat = (amount: number) =>
    save({ ...state, salawatCount: Math.max(0, state.salawatCount + amount) });

  const completed = JUMUAH_SUNNAH_ITEMS.filter((item) => state.completedSunnahs[item.id]).length;
  const total = JUMUAH_SUNNAH_ITEMS.length;

  const dhuhr = formatTime(dhuhrTime);
  const asr = formatTime(asrTime);
  const maghrib = formatTime(maghribTime);

  return (
    <Card padding={5} className="mb-8">
      <VStack gap={5}>
        <HStack gap={4} wrap="wrap" hAlign="between" vAlign="start">
          <VStack gap={1} className="max-w-xl">
            <Heading level={2}>{windowInfo.isEve ? 'The night of Jumuʿah' : 'Jumuʿah'}</Heading>
            <Text color="secondary">
              Read Sūrat al-Kahf, send ṣalawāt on the Prophet ﷺ and spend the last hour before Maghrib
              in duʿā.
            </Text>
          </VStack>
          <Button
            label="Read al-Kahf"
            variant="primary"
            href="/quran"
            icon={<SanctuaryIcon glyph="quran" size={16} />}
          />
        </HStack>

        <HStack gap={8} wrap="wrap">
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">
              Jumuʿah prayer
            </Text>
            <Text weight="semibold" className="tabular-nums">
              {dhuhr ? `Around ${dhuhr}` : 'At Ẓuhr time'}
            </Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">
              Last hour before Maghrib
            </Text>
            <Text weight="semibold" className="tabular-nums">
              {asr && maghrib ? `${asr} to ${maghrib}` : 'After ʿAṣr until sunset'}
            </Text>
          </VStack>
        </HStack>

        <HStack gap={3} wrap="wrap" vAlign="center" hAlign="between">
          <VStack gap={0.5}>
            <Text>Ṣalawāt on the Prophet ﷺ</Text>
            <Text type="supporting" color="secondary" className="tabular-nums">
              {state.salawatCount} of {SALAWAT_GOAL}
            </Text>
          </VStack>
          <HStack gap={2} vAlign="center">
            <Button label="Add 1" variant="secondary" size="sm" onClick={() => addSalawat(1)} />
            <Button label="Add 10" variant="secondary" size="sm" onClick={() => addSalawat(10)} />
            <IconButton
              label="Reset ṣalawāt count"
              variant="ghost"
              size="sm"
              icon={<SanctuaryIcon glyph="reset" size={16} />}
              isDisabled={state.salawatCount === 0}
              onClick={() => save({ ...state, salawatCount: 0 })}
            />
          </HStack>
        </HStack>

        <Collapsible
          defaultIsOpen={false}
          trigger={
            <VStack gap={2} className="w-full">
              <Text>
                Friday sunan, <span className="tabular-nums">{completed} of {total}</span> done
              </Text>
              <ProgressBar label="Friday sunan done" isLabelHidden value={completed} max={total} />
            </VStack>
          }
        >
          <VStack gap={4} className="pt-4">
            {JUMUAH_SUNNAH_ITEMS.map((item) => (
              <VStack key={item.id} gap={1}>
                <CheckboxInput
                  label={item.title}
                  description={item.desc}
                  value={!!state.completedSunnahs[item.id]}
                  onChange={(checked) => toggleSunnah(item.id, checked)}
                />
                <Text type="supporting" color="secondary" className="ps-7">
                  {item.hadith}
                </Text>
              </VStack>
            ))}
          </VStack>
        </Collapsible>
      </VStack>
    </Card>
  );
}
