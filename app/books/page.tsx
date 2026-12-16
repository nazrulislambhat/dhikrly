'use client';

import { useEffect, useMemo, useState } from 'react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import {
  SUNNI_FIQH_BOOKS,
  type FiqhBook,
  type MadhhabKey,
  type StudyLevel,
} from '@/data/fiqhBooksData';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

const SAVED_BOOKS_STORAGE_KEY = 'dhikrly_bookmarked_books_v1';

const MADHHAB_TABS: { key: MadhhabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'hanafi', label: 'Ḥanafī' },
  { key: 'shafii', label: 'Shāfi‘ī' },
  { key: 'maliki', label: 'Mālikī' },
  { key: 'hanbali', label: 'Ḥanbalī' },
  { key: 'comparative', label: 'Usūl & Comparative' },
];

const LEVEL_TABS: { key: StudyLevel; label: string }[] = [
  { key: 'all', label: 'All levels' },
  { key: 'beginner', label: 'Essentials' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

const COVER_PALETTES = [
  { bg: 'bg-cobalt', star: 'bg-white/25', metaCls: 'text-white/90', titleCls: 'text-white text-[17px]' },
  { bg: 'bg-mint', star: 'bg-white/25', metaCls: 'text-on-saffron/90', titleCls: 'text-white text-[20px]' },
  { bg: 'bg-saffron', star: 'bg-black/10', metaCls: 'text-on-saffron/90', titleCls: 'text-on-saffron text-[17px]' },
  { bg: 'bg-cobalt-deep', star: 'bg-white/20', metaCls: 'text-white/90', titleCls: 'text-white text-[17px]' },
  { bg: 'bg-garnet', star: 'bg-white/20', metaCls: 'text-white/90', titleCls: 'text-white text-[17px]' },
  { bg: 'bg-cobalt', star: 'bg-white/25', metaCls: 'text-white/90', titleCls: 'text-white text-[17px]' },
];

const BOOKSTORES = [
  { name: 'Mecca Books', url: 'https://www.meccabooks.com', region: 'Global' },
  { name: 'White Thread Press', url: 'https://www.whitethreadpress.com', region: 'UK / USA' },
  { name: 'Diwan Press', url: 'https://diwanpress.com', region: 'UK / Europe' },
  { name: 'Amana Publications', url: 'https://amana-publications.com', region: 'Global' },
  { name: 'Darussalam Books', url: 'https://darussalam.com', region: 'Global' },
];

export default function FiqhBooksPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [savedBookIds, setSavedBookIds] = useState<string[]>(() => {
    const saved = load<string[]>(SAVED_BOOKS_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [selectedMadhhab, setSelectedMadhhab] = useState<MadhhabKey>('all');
  const [selectedLevel, setSelectedLevel] = useState<StudyLevel>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBook, setActiveBook] = useState<FiqhBook>(SUNNI_FIQH_BOOKS[0]);
  const [detailBook, setDetailBook] = useState<FiqhBook | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const toggleSaveBook = (bookId: string) => {
    setSavedBookIds((prev) => {
      const exists = prev.includes(bookId);
      const updated = exists ? prev.filter((id) => id !== bookId) : [...prev, bookId];
      save(SAVED_BOOKS_STORAGE_KEY, updated);
      return updated;
    });
  };

  const handleCopyBook = (book: FiqhBook) => {
    navigator.clipboard.writeText(
      `${book.titleEnglish} (${book.titleArabic})\nBy: ${book.author}\n${book.description}`,
    );
    setCopiedId(book.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredBooks = useMemo(() => {
    return SUNNI_FIQH_BOOKS.filter((book) => {
      if (selectedMadhhab !== 'all' && book.madhhabKey !== selectedMadhhab) return false;
      if (selectedLevel !== 'all' && book.levelKey !== selectedLevel) return false;
      if (savedOnly && !savedBookIds.includes(book.id)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        book.titleEnglish.toLowerCase().includes(q) ||
        book.titleArabic.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.topics.some((t) => t.toLowerCase().includes(q)) ||
        book.description.toLowerCase().includes(q)
      );
    });
  }, [selectedMadhhab, selectedLevel, savedOnly, savedBookIds, searchQuery]);

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="books" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
                Books
              </h1>
              <p className="mt-1.5 text-[14px] text-ink-2">
                Classical Sunni fiqh collections in Arabic and English
              </p>
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, authors, topics…"
              aria-label="Search books"
              className="w-full sm:w-[260px] rounded-full border border-hairline bg-tile px-4 py-2 text-[13px] text-ink outline-none focus:border-cobalt"
            />
          </header>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {MADHHAB_TABS.map((tab) => {
                const active = !savedOnly && selectedMadhhab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setSavedOnly(false);
                      setSelectedMadhhab(tab.key);
                    }}
                    className={`z-chip cursor-pointer ${
                      active ? 'bg-cobalt text-white border-cobalt' : ''
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={`z-chip cursor-pointer ${
                  savedOnly ? 'bg-cobalt text-white border-cobalt' : ''
                }`}
              >
                Saved ({savedBookIds.length})
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {LEVEL_TABS.map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => setSelectedLevel(lvl.key)}
                  className={`z-chip cursor-pointer ${
                    selectedLevel === lvl.key ? 'bg-cobalt-soft text-cobalt border-cobalt/40' : ''
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected / Continue Reading Horizontal Strip (Mockup 19-books) */}
          <section className="z-tile p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div
                aria-hidden="true"
                className="relative h-[64px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-cobalt p-2 flex items-end"
              >
                <div className="absolute -right-4 top-2 h-9 w-9 rotate-45 rounded-[4px] bg-white/25" />
                <span className="relative text-[9px] font-bold text-white leading-tight line-clamp-2">
                  {activeBook.madhhab}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[12px] text-ink-3 font-medium">Selected manual</div>
                <h2 className="font-display text-[19px] font-bold text-ink truncate">
                  {activeBook.titleEnglish}
                </h2>
                <p className="text-[13px] text-ink-2 truncate">
                  {activeBook.author} · {activeBook.level}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDetailBook(activeBook)}
              className="rounded-full bg-cobalt px-5 py-2.5 text-[13px] font-bold text-white hover:bg-cobalt-deep cursor-pointer shrink-0"
            >
              Read summary
            </button>
          </section>

          {/* 6-column Flat Cover Tiles Grid */}
          {filteredBooks.length === 0 ? (
            <div className="z-tile p-8 text-center space-y-2">
              <KhatamStar state="later" size={24} className="mx-auto" />
              <p className="font-display text-[17px] font-bold text-ink">No matching books</p>
              <p className="text-[13px] text-ink-2">Clear the filter to see all manuals.</p>
            </div>
          ) : (
            <section
              aria-label="Book covers"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
            >
              {filteredBooks.map((book, idx) => {
                const palette = COVER_PALETTES[idx % COVER_PALETTES.length];
                const isSaved = savedBookIds.includes(book.id);
                return (
                  <article key={book.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBook(book);
                        setDetailBook(book);
                      }}
                      className={`group relative w-full aspect-[4/5] overflow-hidden rounded-[22px] ${palette.bg} p-4 text-left flex flex-col justify-between cursor-pointer`}
                    >
                      {/* Cut-in 8-point geometric star watermark */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 top-6 h-32 w-32 flex items-center justify-center"
                      >
                        <div className={`h-24 w-24 rounded-[14px] ${palette.star}`} />
                        <div className={`absolute h-24 w-24 rotate-45 rounded-[14px] ${palette.star}`} />
                      </div>

                      <div className="relative z-10 flex items-center justify-between">
                        <span className={`text-[11px] font-bold ${palette.metaCls}`}>
                          {book.deathYearAH} AH
                        </span>
                        {isSaved && <KhatamStar state="next" size={14} />}
                      </div>

                      <div className="relative z-10">
                        <span className={`font-display font-bold leading-snug block ${palette.titleCls}`}>
                          {book.titleEnglish.split('(')[0].trim()}
                        </span>
                      </div>
                    </button>

                    <div>
                      <h3 className="font-display text-[14px] font-bold text-ink leading-snug">
                        {book.titleEnglish.split('(')[0].trim()}
                      </h3>
                      <p className="text-[12px] text-ink-3 truncate">{book.author}</p>
                      <div className="z-bar mt-2" aria-hidden="true">
                        <span style={{ width: isSaved ? '100%' : '25%' }} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Trusted Publishers & Bookstores */}
          <section className="z-tile p-5 space-y-3" aria-labelledby="publishers-heading">
            <h2 id="publishers-heading" className="font-display text-[18px] font-bold text-ink">
              Traditional publishers and bookstores
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {BOOKSTORES.map((store) => (
                <a
                  key={store.name}
                  href={store.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-[14px] border border-hairline bg-tile-alt p-3.5 hover:bg-cobalt-soft no-underline block"
                >
                  <div className="font-display text-[14px] font-bold text-ink">{store.name}</div>
                  <div className="text-[12px] text-ink-3 mt-0.5">{store.region}</div>
                </a>
              ))}
            </div>
          </section>

          {/* Book Summary Dialog */}
          {detailBook && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
              <div className="fixed inset-0" onClick={() => setDetailBook(null)} />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="book-detail-heading"
                className="relative z-10 w-full max-w-lg rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog space-y-4 max-h-[85dvh] overflow-y-auto"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-hairline">
                  <div>
                    <span className="z-eyebrow text-cobalt">
                      {detailBook.madhhab} · {detailBook.level}
                    </span>
                    <h2 id="book-detail-heading" className="font-display text-[20px] font-bold text-ink mt-1">
                      {detailBook.titleEnglish}
                    </h2>
                    <p dir="rtl" lang="ar" className="font-quran text-[18px] text-ink-2 mt-0.5">
                      {detailBook.titleArabic}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailBook(null)}
                    className="rounded-full border border-hairline px-3 py-1 text-[12px] font-semibold text-ink cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <p className="text-[13px] text-ink-2 leading-relaxed">{detailBook.description}</p>

                <div className="rounded-[14px] bg-cobalt-soft p-3.5 text-[13px] text-ink">
                  <strong>Why study this text:</strong> {detailBook.whyEssential}
                </div>

                {detailBook.buyLinks.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-ink-3">
                      Editions & bookstores
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {detailBook.buyLinks.map((b) => (
                        <a
                          key={b.url}
                          href={b.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-hairline bg-tile-alt px-3.5 py-1.5 text-[12px] font-semibold text-cobalt no-underline hover:bg-cobalt-soft"
                        >
                          {b.storeName} →
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={() => handleCopyBook(detailBook)}
                    className="rounded-full border border-hairline px-4 py-2 text-[13px] font-semibold text-ink cursor-pointer"
                  >
                    {copiedId === detailBook.id ? 'Copied' : 'Copy citation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSaveBook(detailBook.id)}
                    className={`rounded-full px-4 py-2 text-[13px] font-bold cursor-pointer ${
                      savedBookIds.includes(detailBook.id)
                        ? 'bg-cobalt-soft text-cobalt'
                        : 'bg-cobalt text-white'
                    }`}
                  >
                    {savedBookIds.includes(detailBook.id) ? 'Saved to list' : 'Save to reading list'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}
