'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, RotateCcw, Search, Settings2 } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  ADHKAR_CATEGORIES,
  ALL_ADHKAR,
  type AdhkarCategoryKey,
  type AdhkarItem,
} from '@/lib/adhkarData';
import { playCheck, playComplete } from '@/lib/sounds';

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
      const today = new Date().toISOString().slice(0, 10);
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
      const today = new Date().toISOString().slice(0, 10);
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
    <AppShell active="adhkar" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Link href="/adhkar" className="text-xs font-medium text-cobalt hover:underline mb-2 inline-block">
              ← Back to Adhkār
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Du‘ā’ library
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              {ALL_ADHKAR.length} authentic adhkār &amp; du‘ā’ with Arabic text, meanings, and sources
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setShowPreferences(!showPreferences)}
              className="z-pill z-pill-ghost h-10 text-xs"
            >
              <Settings2 className="h-4 w-4 text-cobalt" aria-hidden="true" />
              <span>Display</span>
            </button>
          </div>
        </header>

        {/* Display Preferences */}
        {showPreferences && (
          <div className="z-tile mb-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-ink">Arabic text size</span>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {(['normal', 'large', 'xlarge'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFontSize(s)}
                      className={`z-chip capitalize ${fontSize === s ? 'is-active' : ''}`}
                    >
                      {s === 'xlarge' ? 'Extra large' : s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={showTransliteration}
                    onChange={(e) => setShowTransliteration(e.target.checked)}
                    className="h-4 w-4 accent-cobalt rounded"
                  />
                  <span>Transliteration</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={showTranslation}
                    onChange={(e) => setShowTranslation(e.target.checked)}
                    className="h-4 w-4 accent-cobalt rounded"
                  />
                  <span>Meaning</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Category Chips (matching 05-library mockup) */}
        <section className="mb-6 overflow-x-auto pb-1">
          <div className="flex items-center gap-2 min-w-max">
            {ADHKAR_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.key;
              const count = ALL_ADHKAR.filter((i) => i.category === cat.key).length;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  className={`z-chip ${isSelected ? 'is-active' : ''}`}
                >
                  <span>{cat.label}</span>
                  <span className="opacity-70 text-[11px]">({count})</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Category Summary & Search */}
        <section className="z-tile mb-6 p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-lg font-semibold text-ink">
                  {currentMeta?.label}
                </h2>
                <span className="arabic-ui text-base text-cobalt" dir="rtl" lang="ar">
                  {currentMeta?.labelAr}
                </span>
              </div>
              <p className="text-xs text-ink-2 mt-0.5">{currentMeta?.description}</p>
            </div>

            <div className="flex items-center gap-3 self-start md:self-auto">
              <div className="text-right">
                <span className="text-xs font-semibold text-ink tabular-nums">
                  {categoryCompleted} of {categoryTotal} done
                </span>
                <span className="block text-xs text-ink-3 tabular-nums">{progressPct}%</span>
              </div>
              <button
                type="button"
                onClick={handleResetCategory}
                className="grid h-9 w-9 place-items-center rounded-[12px] border border-hairline bg-page text-ink-2 hover:text-ink cursor-pointer"
                title="Reset session count"
                aria-label="Reset session count"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 z-bar h-2">
            <span style={{ width: `${progressPct}%` }} />
          </div>

          <div className="mt-4 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by need or words…"
              className="w-full rounded-[14px] border border-hairline bg-page pl-10 pr-4 py-2.5 text-xs sm:text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
            />
          </div>
        </section>

        {/* Adhkar Cards Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          {filteredItems.map((item) => {
            const currentCount = itemCounts[item.id] ?? 0;
            const isCompleted = currentCount >= item.targetCount;
            const isCopied = copiedId === item.id;

            const arabicSizeClass =
              fontSize === 'xlarge'
                ? 'text-2xl sm:text-3xl leading-[2.3]'
                : fontSize === 'large'
                  ? 'text-xl sm:text-2xl leading-[2.2]'
                  : 'text-lg sm:text-xl leading-[2.0]';

            return (
              <div
                key={item.id}
                className={`z-tile p-5 sm:p-6 flex flex-col justify-between transition-colors ${
                  isCompleted ? 'border-cobalt/45 bg-cobalt-soft/45' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start gap-2.5">
                      <KhatamStar
                        state={isCompleted ? 'prayed' : 'later'}
                        size={20}
                        className="mt-0.5 shrink-0"
                      />
                      <div>
                        <h3 className="font-display text-base font-semibold text-ink">{item.title}</h3>
                        <p className="arabic-ui text-xs text-ink-3 mt-0.5" dir="rtl" lang="ar">
                          {item.titleAr}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyText(item)}
                      className="grid h-8 w-8 place-items-center rounded-[10px] border border-hairline bg-page text-ink-2 hover:text-cobalt cursor-pointer shrink-0"
                      title="Copy text"
                      aria-label="Copy text"
                    >
                      {isCopied ? <KhatamStar state="qibla" size={14} /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {/* Amiri Arabic script */}
                  <div className="mb-4 rounded-[18px] bg-page border border-hairline p-4 sm:p-5 text-right">
                    <p
                      className={`font-quran text-ink font-normal select-text ${arabicSizeClass}`}
                      dir="rtl"
                      lang="ar"
                      translate="no"
                    >
                      {item.ar}
                    </p>
                  </div>

                  {showTransliteration && (
                    <p className="text-xs font-medium text-cobalt italic mb-2.5 leading-relaxed">
                      {item.transliteration}
                    </p>
                  )}

                  {showTranslation && (
                    <p className="text-xs sm:text-sm text-ink leading-relaxed mb-3">
                      {item.en}
                    </p>
                  )}

                  <div className="rounded-[14px] border border-hairline bg-page p-3 text-xs text-ink-2 leading-relaxed mb-4">
                    <strong className="text-ink font-semibold">Virtue: </strong>
                    <span>{item.virtue}</span>
                    <span className="block mt-1 text-ink-3">{item.source}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-3">{item.countLabel}</span>

                  <button
                    type="button"
                    onClick={() => handleIncrement(item)}
                    className={`z-pill h-9 px-4 text-xs ${
                      isCompleted ? 'bg-mint text-cobalt-deep font-semibold' : 'z-pill-primary'
                    }`}
                  >
                    {isCompleted ? (
                      <span>Done ({item.targetCount}×)</span>
                    ) : (
                      <span>Count {currentCount} / {item.targetCount}</span>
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
