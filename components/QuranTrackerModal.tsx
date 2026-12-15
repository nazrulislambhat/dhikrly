'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  CheckOutlineIcon,
  CloseOutlineIcon,
  PlusOutlineIcon,
  SearchOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import {
  ALL_SURAHS,
  addReadingLog,
  batchSetSurahsCompleted,
  getQuranTrackerData,
  toggleSurahCompleted,
} from '@/lib/quranTracker';

interface QuranTrackerModalProps {
  dark: boolean;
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
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [checklistSearch, setChecklistSearch] = useState<string>('');

  const [trackerData, setTrackerData] = useState(() => getQuranTrackerData());

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setTrackerData(getQuranTrackerData());
        if (initialTab) setActiveTab(initialTab);
        if (initialSurahNumber) {
          setSelectedSurahNum(initialSurahNumber);
          const s = ALL_SURAHS.find((surah) => surah.number === initialSurahNumber);
          setFromAyah(1);
          setToAyah(s ? s.numberOfAyahs : 7);
        }
      });
    }
  }, [isOpen, initialTab, initialSurahNumber]);

  const selectedSurah = useMemo(
    () => ALL_SURAHS.find((s) => s.number === selectedSurahNum) || ALL_SURAHS[0],
    [selectedSurahNum],
  );

  const filteredSurahs = useMemo(() => ALL_SURAHS, []);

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

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/55 p-3 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Qur’an Reading Tracker"
        className="pk-frame pk-frame--raised flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden bg-bg-raised text-ink shadow-overlay"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line bg-bg px-5 py-4">
          <div className="flex items-center gap-3">
            <InlayFlower size={22} stroke="var(--lapis)" center="var(--jasper)" />
            <div>
              <h2 className="font-display text-lg font-medium tracking-tight text-ink">
                Qur’an Reading Tracker
              </h2>
              <p className="text-xs text-ink-3">
                Track your Khatm progress &amp; record reading sessions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
            aria-label="Close modal"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex shrink-0 gap-2 border-b border-line px-5 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={`min-h-[40px] border-b-2 px-3 text-xs font-medium transition-colors ${
              activeTab === 'log'
                ? 'border-carnelian text-carnelian'
                : 'border-transparent text-ink-3 hover:text-ink'
            }`}
          >
            Log Reading Session
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`flex min-h-[40px] items-center gap-2 border-b-2 px-3 text-xs font-medium transition-colors ${
              activeTab === 'checklist'
                ? 'border-carnelian text-carnelian'
                : 'border-transparent text-ink-3 hover:text-ink'
            }`}
          >
            <span>Offline Surahs Checklist</span>
            <span className="pk-badge pk-badge--malachite font-mono">
              {trackerData.completedSurahs.length}/114
            </span>
          </button>
        </div>

        {/* Tab 1: Log Specific Reading (From Ayah to To Ayah) */}
        {activeTab === 'log' ? (
          <form onSubmit={handleSaveLog} className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Surah Selector */}
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Select Surah
              </label>
              <select
                value={selectedSurahNum}
                onChange={(e) => handleSurahChange(parseInt(e.target.value, 10))}
                className="pk-field__input w-full text-sm font-medium"
              >
                {filteredSurahs.map((s) => (
                  <option key={s.number} value={s.number} className="bg-bg-raised text-ink">
                    {s.number}. {s.englishName} ({s.name}) — {s.numberOfAyahs} Ayahs
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Surah Preview Banner */}
            <div className="flex items-center justify-between border border-line bg-bg p-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  Surah #{selectedSurah.number} · {selectedSurah.revelationType}
                </span>
                <h3 className="mt-0.5 font-display text-base font-medium text-ink">
                  {selectedSurah.englishName} ({selectedSurah.englishNameTranslation})
                </h3>
              </div>
              <div className="text-right">
                <span className="block font-arabic text-xl text-lapis" dir="rtl" lang="ar">
                  {selectedSurah.name}
                </span>
                <span className="font-mono text-[10px] text-ink-3">
                  {selectedSurah.numberOfAyahs} Total Ayahs
                </span>
              </div>
            </div>

            {/* Ayah Range (From & To) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  From Ayah
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedSurah.numberOfAyahs}
                  value={fromAyah}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10) || 1;
                    setFromAyah(Math.max(1, Math.min(v, selectedSurah.numberOfAyahs)));
                  }}
                  className="pk-field__input w-full font-mono text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  To Ayah
                </label>
                <input
                  type="number"
                  min={fromAyah}
                  max={selectedSurah.numberOfAyahs}
                  value={toAyah}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10) || fromAyah;
                    setToAyah(Math.max(fromAyah, Math.min(v, selectedSurah.numberOfAyahs)));
                  }}
                  className="pk-field__input w-full font-mono text-sm"
                  required
                />
              </div>
            </div>

            {/* Quick Ayah Jump Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Quick
              </span>
              <button
                type="button"
                onClick={() => {
                  setFromAyah(1);
                  setToAyah(selectedSurah.numberOfAyahs);
                  setIsCompletedSurah(true);
                }}
                className="min-h-[36px] border border-line bg-bg px-3 text-xs text-ink-2 hover:border-line-strong hover:text-ink"
              >
                Full Surah (1–{selectedSurah.numberOfAyahs})
              </button>
              <button
                type="button"
                onClick={() => setToAyah(Math.min(selectedSurah.numberOfAyahs, fromAyah + 9))}
                className="min-h-[36px] border border-line bg-bg px-3 text-xs text-ink-2 hover:border-line-strong hover:text-ink"
              >
                +10 Ayahs
              </button>
              <button
                type="button"
                onClick={() => setToAyah(Math.min(selectedSurah.numberOfAyahs, fromAyah + 19))}
                className="min-h-[36px] border border-line bg-bg px-3 text-xs text-ink-2 hover:border-line-strong hover:text-ink"
              >
                +20 Ayahs
              </button>
            </div>

            {/* Date & Completion Checkbox */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Reading Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="pk-field__input w-full text-xs"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  id="markCompleteSurah"
                  checked={isCompletedSurah}
                  onChange={(e) => setIsCompletedSurah(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--lapis)]"
                />
                <label
                  htmlFor="markCompleteSurah"
                  className="cursor-pointer select-none text-xs font-medium text-ink"
                >
                  Mark entire Surah as completed
                </label>
              </div>
            </div>

            {/* Notes (Optional) */}
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Reflection / Session Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Read after Fajr, completed with translation"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="pk-field__input w-full text-xs"
              />
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                className="pk-btn pk-btn--primary min-h-[44px] w-full gap-1.5 text-xs"
              >
                <PlusOutlineIcon className="h-4 w-4" aria-hidden="true" />
                <span>Save Reading ({toAyah - fromAyah + 1} Ayahs)</span>
              </button>
            </div>
          </form>
        ) : (
          /* Tab 2: Offline Surahs Checklist */
          <div className="flex flex-1 flex-col overflow-hidden p-5">
            {/* Explainer & Batch Presets */}
            <div className="mb-3 flex shrink-0 flex-col items-start justify-between gap-2 border border-line bg-bg p-3.5 sm:flex-row sm:items-center">
              <div className="text-xs">
                <strong className="font-medium text-lapis">
                  Read Surahs offline?
                </strong>
                <p className="mt-0.5 text-[11px] text-ink-3">
                  Check off completed Surahs below to update your Khatm progress.
                </p>
              </div>

              {/* Quick Batch Add */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBatchCheckFirst5}
                  className="min-h-[36px] border border-line bg-bg-raised px-2.5 text-[11px] font-medium text-lapis hover:border-line-strong"
                >
                  + First 5 Surahs
                </button>
                <button
                  type="button"
                  onClick={handleBatchCheckJuz30}
                  className="min-h-[36px] border border-line bg-bg-raised px-2.5 text-[11px] font-medium text-lapis hover:border-line-strong"
                >
                  + Juz 30 (Amma)
                </button>
              </div>
            </div>

            {/* Search Input for Checklist */}
            <div className="relative mb-3 shrink-0">
              <SearchOutlineIcon
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search Surah by name or number (e.g. Baqarah, Yasin, 18)…"
                value={checklistSearch}
                onChange={(e) => setChecklistSearch(e.target.value)}
                className="pk-field__input h-10 w-full pl-9 pr-3 text-xs"
              />
            </div>

            {/* 114 Surahs Checklist Grid */}
            <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {checklistSurahs.map((surah) => {
                const isCompleted = trackerData.completedSurahs.includes(surah.number);
                return (
                  <button
                    key={surah.number}
                    type="button"
                    onClick={() => handleToggleSurah(surah.number)}
                    className={`flex min-h-[52px] items-center justify-between border px-3 py-2.5 text-left transition-colors ${
                      isCompleted
                        ? 'border-malachite/60 bg-malachite-wash text-ink'
                        : 'border-line bg-bg text-ink hover:border-line-strong'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`grid h-6 w-6 shrink-0 place-items-center font-mono text-[10px] ${
                          isCompleted
                            ? 'bg-malachite text-on-accent'
                            : 'border border-line bg-bg-raised text-ink-3'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckOutlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          surah.number
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-medium">
                          {surah.englishName}
                        </span>
                        <span className="block font-mono text-[10px] text-ink-3">
                          {surah.numberOfAyahs} Ayahs · {surah.revelationType}
                        </span>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 font-arabic text-sm text-lapis" dir="rtl" lang="ar">
                      {surah.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-line pt-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
                Completed: {trackerData.completedSurahs.length} of 114 Surahs
              </span>
              <button
                type="button"
                onClick={onClose}
                className="pk-btn pk-btn--primary min-h-[40px] px-4 text-xs"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
