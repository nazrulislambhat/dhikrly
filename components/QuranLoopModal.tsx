'use client';

import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

interface QuranLoopModalProps {
  /** Kept for callers; the dialog follows the theme. */
  dark?: boolean;
  isOpen: boolean;
  onClose: () => void;
  surahNumber: number;
  surahName: string;
  totalVerses: number;
  activeAyah: number | null;
  repeatCountTarget: number;
  onSetRepeatCountTarget: (count: number) => void;
  rangeLoopActive: boolean;
  rangeStartAyah: number;
  rangeEndAyah: number;
  rangeLoopTarget: number;
  onStartRangeLoop: (start: number, end: number, loopTarget: number) => void;
  onStopRangeLoop: () => void;
}

const REPEAT_OPTIONS = [
  { label: 'Once', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '10×', value: 10 },
  { label: 'Until stopped', value: -1 },
];

type Mode = 'single' | 'range';

export default function QuranLoopModal({
  isOpen,
  onClose,
  surahNumber,
  surahName,
  totalVerses,
  activeAyah,
  repeatCountTarget,
  onSetRepeatCountTarget,
  rangeLoopActive,
  rangeStartAyah,
  rangeEndAyah,
  rangeLoopTarget,
  onStartRangeLoop,
  onStopRangeLoop,
}: QuranLoopModalProps) {
  const [mode, setMode] = useState<Mode>(rangeLoopActive ? 'range' : 'single');
  const [startInput, setStartInput] = useState<number>(rangeStartAyah || activeAyah || 1);
  const [endInput, setEndInput] = useState<number>(
    rangeEndAyah || Math.min(totalVerses, (activeAyah || 1) + 4),
  );
  const [selectedRangeTarget, setSelectedRangeTarget] = useState<number>(rangeLoopTarget || 3);

  const clamp = (n: number) => Math.max(1, Math.min(totalVerses, n));
  const start = clamp(startInput);
  const end = Math.max(start, clamp(endInput));

  const presets: { label: string; from: number; to: number }[] = [
    { label: `Āyāt 1 to ${Math.min(5, totalVerses)}`, from: 1, to: Math.min(5, totalVerses) },
    ...(totalVerses >= 10 ? [{ label: 'Āyāt 1 to 10', from: 1, to: 10 }] : []),
    ...(activeAyah
      ? [{ label: `From āyah ${activeAyah}, five āyāt`, from: activeAyah, to: Math.min(totalVerses, activeAyah + 4) }]
      : []),
  ];

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={480}>
      <Layout
        header={
          <DialogHeader
            title="Repeat and loop"
            subtitle={`${surahName}, surah ${surahNumber}, ${totalVerses} āyāt`}
            onOpenChange={() => onClose()}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={5}>
              <SegmentedControl
                label="Repeat"
                layout="fill"
                value={mode}
                onChange={(v: string) => setMode(v as Mode)}
              >
                <SegmentedControlItem value="single" label="Each āyah" />
                <SegmentedControlItem value="range" label="A range" />
              </SegmentedControl>

              {mode === 'single' ? (
                <VStack gap={3}>
                  <Text color="secondary">
                    Each āyah plays this many times before the next. Three or five repeats while you follow
                    the Arabic helps a new passage settle.
                  </Text>
                  <Text weight="medium">Play each āyah</Text>
                  <SegmentedControl
                    label="Play each āyah"
                    layout="fill"
                    size="sm"
                    value={String(repeatCountTarget)}
                    onChange={(v: string) => {
                      onSetRepeatCountTarget(Number(v));
                      if (rangeLoopActive) onStopRangeLoop();
                    }}
                  >
                    {REPEAT_OPTIONS.map((opt) => (
                      <SegmentedControlItem key={opt.value} value={String(opt.value)} label={opt.label} />
                    ))}
                  </SegmentedControl>
                </VStack>
              ) : (
                <VStack gap={4}>
                  <Text color="secondary">Choose a run of āyāt and how many times to play it through.</Text>
                  <HStack gap={3}>
                    <VStack className="min-w-0 flex-1">
                      <NumberInput
                        label="From āyah"
                        min={1}
                        max={totalVerses}
                        isIntegerOnly
                        value={startInput}
                        onChange={(v) => v !== null && setStartInput(clamp(v))}
                      />
                    </VStack>
                    <VStack className="min-w-0 flex-1">
                      <NumberInput
                        label="To āyah"
                        min={1}
                        max={totalVerses}
                        isIntegerOnly
                        value={endInput}
                        onChange={(v) => v !== null && setEndInput(clamp(v))}
                      />
                    </VStack>
                  </HStack>
                  <HStack gap={2} wrap="wrap">
                    {presets.map((preset) => (
                      <Button
                        key={preset.label}
                        label={preset.label}
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setStartInput(preset.from);
                          setEndInput(preset.to);
                        }}
                      />
                    ))}
                  </HStack>
                  <Text weight="medium">Play the range</Text>
                  <SegmentedControl
                    label="Play the range"
                    layout="fill"
                    size="sm"
                    value={String(selectedRangeTarget)}
                    onChange={(v: string) => setSelectedRangeTarget(Number(v))}
                  >
                    {REPEAT_OPTIONS.map((opt) => (
                      <SegmentedControlItem key={opt.value} value={String(opt.value)} label={opt.label} />
                    ))}
                  </SegmentedControl>
                </VStack>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="end" wrap="wrap">
              {mode === 'range' && rangeLoopActive && (
                <Button
                  label="Stop loop"
                  variant="secondary"
                  onClick={() => {
                    onStopRangeLoop();
                    onClose();
                  }}
                />
              )}
              {mode === 'range' ? (
                <Button
                  label={`Loop āyāt ${start} to ${end}`}
                  variant="primary"
                  onClick={() => {
                    onStartRangeLoop(start, end, selectedRangeTarget);
                    onClose();
                  }}
                />
              ) : (
                <Button label="Done" variant="primary" onClick={onClose} />
              )}
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
