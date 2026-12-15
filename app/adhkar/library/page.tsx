'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  CheckOutlineIcon,
  SearchOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { DhikrCard } from '@/components/parchinkari/DhikrCard';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  ADHKAR_CATEGORIES,
  ALL_ADHKAR,
  type AdhkarCategoryKey,
  type AdhkarItem,
} from '@/lib/adhkarData';
import { playCheck, playComplete } from '@/lib/sounds';

const COMPLETED_ADHKAR_STORAGE_KEY = 'dhikrly_adhkar_completed_v1';

export default function AdhkarPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  const [activeCategory, setActiveCategory] = useState<AdhkarCategoryKey>('morning');
  const [searchQuery, setSearchQuery] = useState('');

  // Per-item counts for session: { [id]: count }
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});

  // Display preferences
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showPreferences, setShowPreferences] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [readerItemIndex, setReaderItemIndex] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    queueMicrotask(() => {
      try {
        const today = new Date().toISOString().slice(0, 10);
        const raw = window.localStorage.getItem(`${COMPLETED_ADHKAR_STORAGE_KEY}_${today}`);
        if (raw) setItemCounts(JSON.parse(raw));
      } catch {
        // Ignore
      }
    });
  }, [dark]);

  const saveCounts = (updated: Record<string, number>) => {
    setItemCounts(updated);
    try {
      const today = new Date().toISOString().slice(0, 10);
      window.localStorage.setItem(`${COMPLETED_ADHKAR_STORAGE_KEY}_${today}`, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const handleIncrement = (item: AdhkarItem) => {
    const current = itemCounts[item.id] ?? 0;
    if (current >= item.targetCount) {
      // Reset this item
      const next = { ...itemCounts, [item.id]: 0 };
      saveCounts(next);
      return;
    }

    const nextCount = current + 1;
    const next = { ...itemCounts, [item.id]: nextCount };
    saveCounts(next);

    if (nextCount >= item.targetCount) {
      playComplete();
    } else {
      playCheck();
    }
  };

  const handleResetCategory = () => {
    const categoryItemIds = ALL_ADHKAR.filter((i) => i.category === activeCategory).map((i) => i.id);
    const updated = { ...itemCounts };
    categoryItemIds.forEach((id) => {
      delete updated[id];
    });
    saveCounts(updated);
  };

  const handleCopyText = (item: AdhkarItem) => {
    const text = `${item.titleAr}\n${item.ar}\n\n${item.transliteration}\n\n${item.en}\n\nSource: ${item.source}`;
    navigator.clipboard.writeText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered adhkar items
  const filteredItems = useMemo(() => {
    return ALL_ADHKAR.filter((item) => {
      if (item.category !== activeCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.ar.includes(searchQuery)
      );
    });
  }, [activeCategory, searchQuery]);

  // Category completion progress
  const categoryTotal = ALL_ADHKAR.filter((i) => i.category === activeCategory).length;
  const categoryCompleted = ALL_ADHKAR.filter(
    (i) => i.category === activeCategory && (itemCounts[i.id] ?? 0) >= i.targetCount,
  ).length;
  const progressPct = categoryTotal ? Math.round((categoryCompleted / categoryTotal) * 100) : 0;

  const currentMeta = ADHKAR_CATEGORIES.find((c) => c.key === activeCategory);
  const activeReaderItem =
    readerItemIndex !== null ? filteredItems[readerItemIndex] ?? null : null;

  return (
    <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),1200px)] px-2 py-6 sm:py-8 lg:px-4">
        {/* Header */}
        <header className="mb-6 flex flex-col justify-between gap-4 border-b border-line pb-5 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                Fortress of the Muslim · حِصْنُ الْمُسْلِمِ
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Authentic Adhkār Library
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-ink-3">
              Prophetic remembrance with complete vocalization, transliteration, meanings, virtues, and session counters.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start md:self-auto">
            <Link href="/adhkar" className="pk-btn min-h-[44px] px-3.5 text-xs no-underline">
              Back to Daily
            </Link>
            {filteredItems.length > 0 && (
              <button
                type="button"
                onClick={() => setReaderItemIndex(readerItemIndex === null ? 0 : null)}
                className={`pk-btn min-h-[44px] px-3.5 text-xs ${
                  readerItemIndex !== null ? 'pk-btn--primary' : ''
                }`}
              >
                {readerItemIndex !== null ? 'Exit Card Reader' : 'Card Reader'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPreferences(!showPreferences)}
              className="pk-btn min-h-[44px] px-3.5 text-xs"
            >
              Preferences
            </button>
          </div>
        </header>

        {/* Preferences Drawer Panel */}
        {showPreferences && (
          <div className="pk-frame mb-6 bg-bg-raised p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Arabic Size
                </span>
                <div className="mt-2 flex items-center gap-1.5">
                  {(['normal', 'large', 'xlarge'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFontSize(s)}
                      className={`min-h-[40px] border px-3 text-xs font-medium capitalize transition-colors ${
                        fontSize === s
                          ? 'border-lapis bg-lapis text-on-accent'
                          : 'border-line bg-bg text-ink-2 hover:border-line-strong'
                      }`}
                    >
                      {s === 'xlarge' ? 'Extra Large' : s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={showTransliteration}
                    onChange={(e) => setShowTransliteration(e.target.checked)}
                    className="h-4 w-4 accent-[var(--lapis)]"
                  />
                  <span>Show Transliteration</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={showTranslation}
                    onChange={(e) => setShowTranslation(e.target.checked)}
                    className="h-4 w-4 accent-[var(--lapis)]"
                  />
                  <span>Show Translation</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Single-Card DhikrCard Reading Sanctuary */}
        {activeReaderItem && (
          <section className="mb-8 space-y-2" aria-label="Focused Dhikr Card">
            <p className="text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
              {activeReaderItem.title} · {activeReaderItem.source}
            </p>
            <DhikrCard
              arabic={activeReaderItem.ar}
              transliteration={showTransliteration ? activeReaderItem.transliteration : undefined}
              meaning={activeReaderItem.en}
              countCurrent={itemCounts[activeReaderItem.id] ?? 0}
              countTarget={activeReaderItem.targetCount}
              onBack={
                readerItemIndex !== null && readerItemIndex > 0
                  ? () => setReaderItemIndex((idx) => (idx && idx > 0 ? idx - 1 : 0))
                  : undefined
              }
              nextLabel="Read, next"
              onNext={() => {
                handleIncrement(activeReaderItem);
                const nextCount = (itemCounts[activeReaderItem.id] ?? 0) + 1;
                if (
                  nextCount >= activeReaderItem.targetCount &&
                  readerItemIndex !== null &&
                  readerItemIndex < filteredItems.length - 1
                ) {
                  setReaderItemIndex(readerItemIndex + 1);
                }
              }}
            />
          </section>
        )}

        {/* Category Tabs Row */}
        <section className="mb-6 overflow-x-auto pb-1">
          <div className="flex min-w-max items-center gap-1.5">
            {ADHKAR_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.key;
              const count = ALL_ADHKAR.filter((i) => i.category === cat.key).length;

              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.key);
                    setReaderItemIndex(null);
                  }}
                  className={`flex min-h-[44px] items-center gap-2 border px-4 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-carnelian bg-carnelian-wash text-carnelian'
                      : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="font-mono text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Category Progress & Search Bar */}
        <section className="pk-frame mb-8 bg-bg-raised p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-xl font-medium text-ink">
                  {currentMeta?.label}
                </h2>
                <span className="font-arabic text-base text-lapis" dir="rtl" lang="ar">
                  {currentMeta?.labelAr}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-3">
                {currentMeta?.description}
              </p>
            </div>

            {/* Progress status */}
            <div className="flex items-center gap-3 self-start md:self-auto">
              <div className="text-right">
                <span className="text-xs font-medium text-ink">
                  {categoryCompleted} of {categoryTotal} completed
                </span>
                <span className="block font-mono text-[10px] text-ink-3">
                  {progressPct}% of session
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetCategory}
                className="pk-btn min-h-[40px] px-3 text-xs"
                title="Reset session counter for this category"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden border border-line bg-bg-sunken">
            <div
              className={`h-full transition-all duration-300 ${
                progressPct === 100 ? 'bg-malachite' : 'bg-lapis'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Search input */}
          <div className="relative mt-4">
            <SearchOutlineIcon
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keywords, transliteration, or translation…"
              className="pk-field__input h-11 w-full pl-10 pr-4 text-xs"
            />
          </div>
        </section>

        {/* Adhkar Cards List */}
        <section className="mb-8 space-y-4">
          {filteredItems.length === 0 && (
            <div className="border border-dashed border-line-strong bg-bg-raised p-12 text-center">
              <InlayFlower
                size={26}
                stroke="var(--ink-3)"
                center="var(--jasper)"
                className="mx-auto"
              />
              <p className="mt-3 font-display text-lg text-ink">No matching adhkār</p>
              <p className="mt-1 text-xs text-ink-3">
                Clear the search query to browse all prophetic remembrances in this category.
              </p>
            </div>
          )}

          {filteredItems.map((item, idx) => {
            const currentCount = itemCounts[item.id] ?? 0;
            const isCompleted = currentCount >= item.targetCount;
            const isCopied = copiedId === item.id;

            const arabicSizeClass =
              fontSize === 'xlarge'
                ? 'text-2xl sm:text-3xl leading-[2.2]'
                : fontSize === 'large'
                  ? 'text-xl sm:text-2xl leading-[2.1]'
                  : 'text-lg sm:text-xl leading-[2]';

            return (
              <div
                key={item.id}
                className={`pk-frame p-6 transition-colors ${
                  isCompleted
                    ? 'border-malachite/50 bg-malachite-wash/35'
                    : 'bg-bg-raised'
                }`}
              >
                {/* Card Header: Title & Action Buttons */}
                <div className="mb-4 flex items-start justify-between gap-4 border-b border-line pb-3">
                  <div>
                    <h3 className="font-display text-lg font-medium text-ink">
                      {item.title}
                    </h3>
                    <p
                      className="mt-0.5 font-arabic text-sm text-lapis"
                      dir="rtl"
                      lang="ar"
                    >
                      {item.titleAr}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReaderItemIndex(idx)}
                      className="pk-btn min-h-[36px] px-3 text-[11px]"
                    >
                      Focus
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(item)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-line bg-bg px-3 text-[11px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                      title="Copy text"
                      aria-label="Copy text"
                    >
                      {isCopied && (
                        <CheckOutlineIcon className="h-3.5 w-3.5 text-malachite" aria-hidden="true" />
                      )}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Arabic Vocalized Text */}
                <div className="my-4 bg-bg p-5 text-right">
                  <VineDivider variant="card" className="mb-4" />
                  <p
                    className={`font-arabic text-ink select-text ${arabicSizeClass}`}
                    dir="rtl"
                    lang="ar"
                    translate="no"
                  >
                    {item.ar}
                  </p>
                  <VineDivider variant="card" className="mt-4" />
                </div>

                {/* Transliteration */}
                {showTransliteration && (
                  <p className="mb-2.5 text-xs italic leading-relaxed text-lapis">
                    {item.transliteration}
                  </p>
                )}

                {/* English Meaning */}
                {showTranslation && (
                  <p className="mb-4 font-display text-base italic leading-relaxed text-ink-2">
                    “{item.en}”
                  </p>
                )}

                {/* Virtue & Hadith Reference */}
                <div className="mb-4 border border-line bg-bg p-3.5 text-xs leading-relaxed text-ink-3">
                  <strong className="mb-0.5 block font-medium text-ink">
                    Virtue &amp; Benefit
                  </strong>
                  <span>{item.virtue}</span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    — {item.source}
                  </span>
                </div>

                {/* Card Footer: Interactive Tap Counter */}
                <div className="flex items-center justify-between border-t border-line pt-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
                    Target: {item.countLabel}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleIncrement(item)}
                    className={`min-h-[44px] border px-5 text-xs font-medium transition-colors ${
                      isCompleted
                        ? 'border-malachite bg-malachite text-on-accent'
                        : 'pk-btn pk-btn--primary'
                    }`}
                  >
                    {isCompleted ? (
                      <span>Completed ({item.targetCount}×)</span>
                    ) : (
                      <span>
                        Count: {currentCount} / {item.targetCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
