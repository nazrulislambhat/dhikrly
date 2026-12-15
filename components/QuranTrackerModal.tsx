'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@astryxdesign/core/Button';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import {
  ALL_SURAHS,
  addReadingLog,
  batchSetSurahsCompleted,
  getQuranTrackerData,
  toggleSurahCompleted,
} from '@/lib/quranTracker';

interface QuranTrackerModalProps {
  /** Kept for callers; the dialog follows the theme. */
  dark?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  initialSurahNumber?: number;
  initialTab?: 'log' | 'checklist';
}

export default function QuranTrackerModal({
  isOpen,
  onClose,
  onSaved,
  initialSurahNumber = 1,
  initialTab = 'log',
}: QuranTrackerModalProps) {
  const [activeTab, setActiveTab] = useState<'log' | 'checklist'>(initialTab);
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(initialSurahNumber);
  const [fromAyah, setFromAyah] = useState<number>(1);
  const [toAyah, setToAyah] = useState<number>(() => {
    const s = ALL_SURAHS.find((surah) => surah.number === initialSurahNumber);
    return s ? s.numberOfAyahs : 7;
  });
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [isCompletedSurah, setIsCompletedSurah] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [checklistSearch, setChecklistSearch] = useState<string>('');

  const [trackerData, setTrackerData] = useState(() => getQuranTrackerData());

  useEffect(() => {
    if (isOpen) {
      setTrackerData(getQuranTrackerData());
      if (initialTab) setActiveTab(initialTab);
      if (initialSurahNumber) {
        setSelectedSurahNum(initialSurahNumber);
        const s = ALL_SURAHS.find((surah) => surah.number === initialSurahNumber);
        setFromAyah(1);
        setToAyah(s ? s.numberOfAyahs : 7);
      }
    }
  }, [isOpen, initialTab, initialSurahNumber]);

  const selectedSurah = useMemo(
    () => ALL_SURAHS.find((s) => s.number === selectedSurahNum) || ALL_SURAHS[0],
    [selectedSurahNum],
  );

  const checklistSurahs = useMemo(() => {
    const q = checklistSearch.trim().toLowerCase();
    if (!q) return ALL_SURAHS;
    return ALL_SURAHS.filter(
      (s) =>
        s.number.toString() === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q),
    );
  }, [checklistSearch]);

  if (!isOpen) return null;

  const handleSurahChange = (num: number) => {
    setSelectedSurahNum(num);
    const s = ALL_SURAHS.find((surah) => surah.number === num);
    if (s) {
      setFromAyah(1);
      setToAyah(s.numberOfAyahs);
      setIsCompletedSurah(true);
    }
  };

  const handleSaveLog = () => {
    addReadingLog({
      surahNumber: selectedSurah.number,
      fromAyah,
      toAyah,
      date,
      isCompletedSurah,
      notes: notes.trim() || undefined,
    });
    setTrackerData(getQuranTrackerData());
    if (onSaved) onSaved();
    onClose();
  };

  const handleToggleSurah = (num: number) => {
    toggleSurahCompleted(num);
    setTrackerData(getQuranTrackerData());
    if (onSaved) onSaved();
  };

  const handleBatchCheckFirst5 = () => {
    batchSetSurahsCompleted([1, 2, 3, 4, 5], true);
    setTrackerData(getQuranTrackerData());
    if (onSaved) onSaved();
  };

  const handleBatchCheckJuz30 = () => {
    // Surahs 78 to 114
    const juz30 = Array.from({ length: 114 - 78 + 1 }, (_, i) => 78 + i);
    batchSetSurahsCompleted(juz30, true);
    setTrackerData(getQuranTrackerData());
    if (onSaved) onSaved();
  };

  const ayahCount = toAyah - fromAyah + 1;
  const completedCount = trackerData.completedSurahs.length;

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} purpose="form" width={600} maxHeight="92dvh">
      <Layout
        header={
          <DialogHeader
            title="Log Qurʾān reading"
            subtitle="Record what you read, and mark the surahs you have finished"
            onOpenChange={() => onClose()}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={5}>
              <TabList role="tablist" value={activeTab} onChange={(v: string) => setActiveTab(v as 'log' | 'checklist')} hasDivider>
                <Tab value="log" label="Log a reading" />
                <Tab value="checklist" label={`Finished surahs, ${completedCount} of 114`} />
              </TabList>

              {activeTab === 'log' ? (
                <VStack gap={4}>
                  <Selector
                    label="Surah"
                    hasSearch
                    searchPlaceholder="Name or number"
                    value={String(selectedSurahNum)}
                    options={ALL_SURAHS.map((s) => ({
                      value: String(s.number),
                      label: `${s.number}. ${s.englishName}`,
                      description: `${s.englishNameTranslation}, ${s.numberOfAyahs} āyāt`,
                    }))}
                    onChange={(v) => handleSurahChange(Number(v))}
                  />
                  <HStack gap={3}>
                    <VStack className="min-w-0 flex-1">
                      <NumberInput
                        label="From āyah"
                        min={1}
                        max={selectedSurah.numberOfAyahs}
                        isIntegerOnly
                        value={fromAyah}
                        onChange={(v) => {
                          const next = Math.max(1, Math.min(v ?? 1, selectedSurah.numberOfAyahs));
                          setFromAyah(next);
                          if (toAyah < next) setToAyah(next);
                        }}
                      />
                    </VStack>
                    <VStack className="min-w-0 flex-1">
                      <NumberInput
                        label="To āyah"
                        min={fromAyah}
                        max={selectedSurah.numberOfAyahs}
                        isIntegerOnly
                        value={toAyah}
                        onChange={(v) =>
                          setToAyah(Math.max(fromAyah, Math.min(v ?? fromAyah, selectedSurah.numberOfAyahs)))
                        }
                      />
                    </VStack>
                  </HStack>
                  <HStack gap={2} wrap="wrap">
                    <Button
                      label={`Whole surah, ${selectedSurah.numberOfAyahs} āyāt`}
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setFromAyah(1);
                        setToAyah(selectedSurah.numberOfAyahs);
                        setIsCompletedSurah(true);
                      }}
                    />
                    <Button
                      label="10 āyāt"
                      variant="secondary"
                      size="sm"
                      onClick={() => setToAyah(Math.min(selectedSurah.numberOfAyahs, fromAyah + 9))}
                    />
                    <Button
                      label="20 āyāt"
                      variant="secondary"
                      size="sm"
                      onClick={() => setToAyah(Math.min(selectedSurah.numberOfAyahs, fromAyah + 19))}
                    />
                  </HStack>
                  <DateInput
                    label="Date"
                    value={date as ISODateString}
                    onChange={(v) => v && setDate(v)}
                  />
                  <CheckboxInput
                    label="I finished this surah"
                    value={isCompletedSurah}
                    onChange={setIsCompletedSurah}
                  />
                  <TextInput
                    label="Note"
                    placeholder="Optional, such as read after Fajr"
                    value={notes}
                    onChange={setNotes}
                  />
                </VStack>
              ) : (
                <VStack gap={4}>
                  <Text color="secondary">Read on paper or elsewhere? Tick the surahs you finished.</Text>
                  <HStack gap={2} wrap="wrap">
                    <Button label="Mark the first five" variant="secondary" size="sm" onClick={handleBatchCheckFirst5} />
                    <Button label="Mark Juzʾ ʿAmma" variant="secondary" size="sm" onClick={handleBatchCheckJuz30} />
                  </HStack>
                  <TextInput
                    label="Find a surah"
                    isLabelHidden
                    placeholder="Find a surah"
                    value={checklistSearch}
                    onChange={setChecklistSearch}
                  />
                  <Grid columns={{ minWidth: 220, max: 2 }} gap={2}>
                    {checklistSurahs.map((surah) => (
                      <CheckboxInput
                        key={surah.number}
                        label={`${surah.number}. ${surah.englishName}`}
                        description={`${surah.numberOfAyahs} āyāt, ${surah.revelationType}`}
                        value={trackerData.completedSurahs.includes(surah.number)}
                        onChange={() => handleToggleSurah(surah.number)}
                      />
                    ))}
                  </Grid>
                </VStack>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            {activeTab === 'log' ? (
              <HStack gap={2} hAlign="end">
                <Button label="Cancel" variant="secondary" onClick={onClose} />
                <Button
                  label={`Save ${ayahCount} ${ayahCount === 1 ? 'āyah' : 'āyāt'}`}
                  variant="primary"
                  onClick={handleSaveLog}
                />
              </HStack>
            ) : (
              <HStack gap={2} hAlign="between" vAlign="center">
                <Text color="secondary" hasTabularNumbers>
                  {completedCount} of 114 finished
                </Text>
                <Button label="Done" variant="primary" onClick={onClose} />
              </HStack>
            )}
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
