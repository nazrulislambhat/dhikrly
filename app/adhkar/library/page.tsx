'use client';

import { useEffect, useMemo, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Button, Row, Sheet, Toggle, TopBar } from '@/components/ui';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  ADHKAR_CATEGORIES,
  ALL_ADHKAR,
  type AdhkarCategoryKey,
  type AdhkarItem,
} from '@/lib/adhkarData';
import { playCheck, playComplete } from '@/lib/sounds';
import { getDateKey } from '@/lib/dates';

const COMPLETED_ADHKAR_STORAGE_KEY = 'dhikrly_adhkar_completed_v1';

export default function AdhkarLibraryPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

  const [activeCategory, setActiveCategory] = useState<AdhkarCategoryKey>('morning');
  const [searchQuery, setSearchQuery] = useState('');

  const [itemCounts, setItemCounts] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const today = getDateKey(new Date());
      const raw = window.localStorage.getItem(`${COMPLETED_ADHKAR_STORAGE_KEY}_${today}`);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showPreferences, setShowPreferences] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const saveCounts = (updated: Record<string, number>) => {
    setItemCounts(updated);
    try {
      const today = getDateKey(new Date());
      window.localStorage.setItem(`${COMPLETED_ADHKAR_STORAGE_KEY}_${today}`, JSON.stringify(updated));
    } catch {}
  };

  const handleIncrement = (item: AdhkarItem) => {
    const current = itemCounts[item.id] ?? 0;
    if (current >= item.targetCount) {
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

  const categoryTotal = ALL_ADHKAR.filter((i) => i.category === activeCategory).length;
  const categoryCompleted = ALL_ADHKAR.filter(
    (i) => i.category === activeCategory && (itemCounts[i.id] ?? 0) >= i.targetCount,
  ).length;
  const progressPct = categoryTotal ? Math.round((categoryCompleted / categoryTotal) * 100) : 0;

  const currentMeta = ADHKAR_CATEGORIES.find((c) => c.key === activeCategory);

  return (
    <AppShell active="adhkar-library" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <TopBar
        title="Duʿāʾ library"
        subtitle={`${ALL_ADHKAR.length} adhkār and duʿāʾ, each with its meaning and source`}
        backHref="/adhkar"
        backLabel="Adhkār"
        action={
          <Button variant="quiet" onClick={() => setShowPreferences(true)}>
            Display
          </Button>
        }
      />

      <div className="px-[var(--gutter)] pb-8">
        <div className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] pb-1 no-scrollbar">
          <div className="flex min-w-max gap-2" role="group" aria-label="Categories">
            {ADHKAR_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                aria-pressed={activeCategory === cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className="z-chip cursor-pointer"
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <section className="mt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[19px] font-bold text-ink">
              {currentMeta?.label}{' '}
              <span className="font-quran text-[19px] font-normal text-ink-3" dir="rtl" lang="ar">
                {currentMeta?.labelAr}
              </span>
            </h2>
            <button
              type="button"
              onClick={handleResetCategory}
              className="shrink-0 text-[15px] font-semibold text-tint cursor-pointer"
            >
              Reset
            </button>
          </div>
          {currentMeta?.description && (
            <p className="mt-1 text-[15px] text-ink-2">{currentMeta.description}</p>
          )}
          <div className="mt-4 z-bar">
            <span style={{ width: `${progressPct}%` }} />
          </div>
          <p className="mt-2 text-[14px] text-ink-2 tabular-nums">
            {categoryCompleted} of {categoryTotal} done
          </p>

          <label className="mt-4 block">
            <span className="sr-only">Search the library</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by need or words"
              className="h-12 w-full rounded-[14px] bg-fill px-4 text-[16px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-tint"
            />
          </label>
        </section>

        <section className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-10">
          {filteredItems.length === 0 && (
            <p className="py-8 text-[15px] text-ink-2">
              Nothing matches “{searchQuery}”. Try a shorter word, or clear the search.
            </p>
          )}
          {filteredItems.map((item) => {
            const currentCount = itemCounts[item.id] ?? 0;
            const isCompleted = currentCount >= item.targetCount;
            const isCopied = copiedId === item.id;

            const arabicSizeClass =
              fontSize === 'xlarge'
                ? 'text-[30px] leading-[2.2]'
                : fontSize === 'large'
                  ? 'text-[26px] leading-[2.1]'
                  : 'text-[22px] leading-[2.0]';

            return (
              <article key={item.id} className="border-b border-line py-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[17px] font-semibold text-ink">{item.title}</h3>
                  <button
                    type="button"
                    onClick={() => handleCopyText(item)}
                    className="shrink-0 text-[14px] font-semibold text-tint cursor-pointer"
                  >
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <p
                  className={`mt-3 text-right font-quran text-ink select-text ${arabicSizeClass}`}
                  dir="rtl"
                  lang="ar"
                  translate="no"
                >
                  {item.ar}
                </p>

                {showTransliteration && (
                  <p className="mt-3 text-[15px] italic text-ink-2 leading-relaxed">
                    {item.transliteration}
                  </p>
                )}
                {showTranslation && (
                  <p className="mt-2 text-[16px] text-ink leading-relaxed">{item.en}</p>
                )}
                <p className="mt-3 text-[14px] text-ink-2 leading-relaxed">
                  {item.virtue} <span className="text-ink-3">{item.source}</span>
                </p>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[14px] text-ink-3">{item.countLabel}</span>
                  <Button
                    variant={isCompleted ? 'soft' : 'primary'}
                    onClick={() => handleIncrement(item)}
                  >
                    {isCompleted
                      ? `Done, ${item.targetCount} times`
                      : `Count ${currentCount} of ${item.targetCount}`}
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      </div>

      <Sheet open={showPreferences} onClose={() => setShowPreferences(false)} label="Display">
        <h2 className="text-[19px] font-bold text-ink">Display</h2>
        <p className="mt-4 text-[13px] font-semibold text-ink-2">Arabic text size</p>
        <div className="mt-2 flex gap-2" role="group" aria-label="Arabic text size">
          {(['normal', 'large', 'xlarge'] as const).map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={fontSize === size}
              onClick={() => setFontSize(size)}
              className="z-chip cursor-pointer"
            >
              {size === 'xlarge' ? 'Extra large' : size === 'large' ? 'Large' : 'Normal'}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Row
            title="Transliteration"
            trailing={<Toggle checked={showTransliteration} onChange={setShowTransliteration} label="Transliteration" />}
          />
          <Row
            title="Meaning"
            trailing={<Toggle checked={showTranslation} onChange={setShowTranslation} label="Meaning" />}
          />
        </div>
      </Sheet>
    </AppShell>
  );
}
