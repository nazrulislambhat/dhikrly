'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  GraduationCap,
  Info,
  Layers,
  Search,
  Share2,
  ShoppingCart,
  Store,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import {
  SUNNI_FIQH_BOOKS,
  type FiqhBook,
  type MadhhabKey,
  type StudyLevel,
} from '@/data/fiqhBooksData';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

const SAVED_BOOKS_STORAGE_KEY = 'dhikrly_bookmarked_books_v1';

const MADHHAB_TABS: { key: MadhhabKey; label: string; sub: string }[] = [
  { key: 'all', label: 'All Traditions', sub: 'The 4 Madhhabs & Usūl' },
  { key: 'hanafi', label: 'Ḥanafī Fiqh', sub: 'Imām Abū Ḥanīfah' },
  { key: 'shafii', label: 'Shāfi‘ī Fiqh', sub: 'Imām ash-Shāfi‘ī' },
  { key: 'maliki', label: 'Mālikī Fiqh', sub: 'Imām Mālik' },
  { key: 'hanbali', label: 'Ḥanbalī Fiqh', sub: 'Imām Aḥmad' },
  { key: 'comparative', label: 'Usūl & Comparative', sub: 'Legal Methodology' },
];

const LEVEL_TABS: { key: StudyLevel; label: string }[] = [
  { key: 'all', label: 'All Levels' },
  { key: 'beginner', label: 'Beginner / Essentials' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced Reference' },
];

const RECOMMENDED_BOOKSTORES = [
  {
    name: 'Mecca Books',
    description: 'Premier Islamic bookstore specializing in traditional Sunni classical translations and bilingual manuals.',
    url: 'https://www.meccabooks.com',
    location: 'USA / Worldwide Shipping',
  },
  {
    name: 'White Thread Press',
    description: 'Acclaimed publisher of exquisite, scholarly English translations of classical Ḥanafī jurisprudence and spirituality.',
    url: 'https://www.whitethreadpress.com',
    location: 'UK & USA',
  },
  {
    name: 'Diwan Press',
    description: 'Leading traditional publisher dedicated to the school of Madīnah, Mālikī jurisprudence, and classical texts.',
    url: 'https://diwanpress.com',
    location: 'UK / Europe',
  },
  {
    name: 'Amana Publications',
    description: 'Renowned publisher of monumental works including Reliance of the Traveller and English Qur’an commentaries.',
    url: 'https://amana-publications.com',
    location: 'USA / Worldwide',
  },
  {
    name: 'Darussalam Books',
    description: 'One of the world’s largest publishers of authentic Islamic literature and simplified fiqh compendiums.',
    url: 'https://darussalam.com',
    location: 'Global Branches',
  },
];

export default function FiqhBooksPage() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState<boolean>(false);

  const [selectedMadhhab, setSelectedMadhhab] = useState<MadhhabKey>('all');
  const [selectedLevel, setSelectedLevel] = useState<StudyLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedBookIds, setSavedBookIds] = useState<string[]>([]);

  const [expandedRoadmap, setExpandedRoadmap] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Initialize from storage on client mount
  useEffect(() => {
    const settings = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    const saved = load<string[]>(SAVED_BOOKS_STORAGE_KEY, []);
    document.documentElement.classList.toggle('dark', settings.dark);
    document.documentElement.dataset.theme = settings.dark ? 'onyx' : 'marble';
    queueMicrotask(() => {
      setMounted(true);
      setDark(settings.dark);
      setSavedBookIds(Array.isArray(saved) ? saved : []);
    });
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark, mounted]);

  const toggleSaveBook = (bookId: string) => {
    setSavedBookIds((prev) => {
      const exists = prev.includes(bookId);
      const updated = exists ? prev.filter((id) => id !== bookId) : [...prev, bookId];
      save(SAVED_BOOKS_STORAGE_KEY, updated);
      return updated;
    });
  };

  const handleCopyBook = (book: FiqhBook) => {
    const text = `${book.titleEnglish} (${book.titleArabic})\nBy: ${book.author}\nMadhhab: ${book.madhhab} | Level: ${book.level}\n${book.description}`;
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(book.id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  // Filtered books
  const filteredBooks = useMemo(() => {
    return SUNNI_FIQH_BOOKS.filter((book) => {
      // Madhhab filter
      if (selectedMadhhab !== 'all' && book.madhhabKey !== selectedMadhhab) {
        return false;
      }
      // Level filter
      if (selectedLevel !== 'all' && book.levelKey !== selectedLevel) {
        return false;
      }
      // Saved filter
      if (savedOnly && !savedBookIds.includes(book.id)) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesTitle =
          book.titleEnglish.toLowerCase().includes(query) ||
          book.titleArabic.toLowerCase().includes(query);
        const matchesAuthor = book.author.toLowerCase().includes(query);
        const matchesTopics = book.topics.some((t) => t.toLowerCase().includes(query));
        const matchesDesc = book.description.toLowerCase().includes(query);
        const matchesTranslation = book.englishTranslation?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesAuthor && !matchesTopics && !matchesDesc && !matchesTranslation) {
          return false;
        }
      }
      return true;
    });
  }, [selectedMadhhab, selectedLevel, savedOnly, savedBookIds, searchQuery]);

  const cardClass = 'pk-frame p-5 sm:p-7';

  return (
    <div className="min-h-dvh text-ink">
      <AppShell active="books" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8 space-y-6">
          {/* Header & Hadith Showcase */}
          <header className={`${cardClass} overflow-hidden relative`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  <InlayFlower tone="carnelian" size={14} />
                  <span>Tafaqquh fid-Dīn · 4 Sunni Madhhabs</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-tight">
                  Sunni Fiqh Library &amp; Books
                </h1>

                <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Curated classical and contemporary Islamic jurisprudence manuals across the Ḥanafī,
                  Shāfi‘ī, Mālikī, and Ḥanbalī schools of thought. Includes verified English
                  translations, pedagogical study levels, and trusted bookstores.
                </p>

                {/* Hadith Quote Banner */}
                <div className="border border-line bg-bg-sunken p-4 mt-2 space-y-2">
                  <div className="flex justify-center">
                    <VineDivider variant="card" />
                  </div>
                  <p className="font-arabic text-lapis text-xl sm:text-2xl text-right leading-loose" dir="rtl" lang="ar">
                    «مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ»
                  </p>
                  <p className="font-display italic text-base text-ink">
                    “Whomsoever Allāh intends good for, He grants him deep comprehension of the Deen.”
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block">
                    — Ṣaḥīḥ al-Bukhārī (71) &amp; Ṣaḥīḥ Muslim (1037)
                  </span>
                </div>
              </div>

              {/* Quick Actions / Reading List Counter */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSavedOnly((prev) => !prev)}
                  className={`pk-btn ${savedOnly ? 'pk-btn--primary' : 'pk-btn--outline'}`}
                >
                  <Bookmark className="h-4 w-4" />
                  <span>
                    {savedOnly ? 'Show All Books' : `My Saved Books (${savedBookIds.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedRoadmap((prev) => !prev)}
                  className="pk-btn pk-btn--outline"
                >
                  <GraduationCap className="h-4 w-4 text-lapis" />
                  <span>How to Study Sunni Fiqh</span>
                  {expandedRoadmap ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Expandable How to Study Sunni Fiqh Roadmap */}
            {expandedRoadmap && (
              <div className="mt-6 pt-6 border-t border-line space-y-4">
                <h3 className="font-mono text-[11px] font-medium text-ink uppercase tracking-[0.12em] flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-lapis" />
                  <span>The Traditional Four-Stage Sunni Curriculum Roadmap</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="border border-line bg-bg-sunken p-4 space-y-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-lapis block">Stage 1: Farḍ ‘Ayn</span>
                    <strong className="font-display text-sm font-semibold text-ink block">Personal Essentials</strong>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      Begin with a basic worship primer in your chosen Madhhab (e.g. <em>Nūr al-Īḍāḥ</em>, <em>Safīnat an-Najāh</em>, or <em>Ibn ‘Āshir</em>) covering valid purification, prayer, and fasting.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-4 space-y-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-lapis block">Stage 2: Comprehensive Matn</span>
                    <strong className="font-display text-sm font-semibold text-ink block">Full School Survey</strong>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      Study an intermediate classical compendium (e.g. <em>Al-Qudūrī</em>, <em>Abū Shujā‘</em>, <em>Al-Risālah</em>, or <em>Zād al-Mustaqni‘</em>) introducing financial, marital, and judicial law.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-4 space-y-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-lapis block">Stage 3: Legal Theory</span>
                    <strong className="font-display text-sm font-semibold text-ink block">Uṣūl al-Fiqh</strong>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      Learn how the Imāms deduced rulings from the Qur’an and Sunnah with an entry tract like <em>Al-Waraqāt</em>, grasping consensus, analogy, and textual interpretation.
                    </p>
                  </div>

                  <div className="border border-line bg-bg-sunken p-4 space-y-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-lapis block">Stage 4: Comparative Fiqh</span>
                    <strong className="font-display text-sm font-semibold text-ink block">Adab al-Ikhtilāf</strong>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      Examine comparative proofs (e.g. <em>Bidāyat al-Mujtahid</em> or <em>Al-Hidāyah</em>), appreciating why the great jurists differed and honoring their scholarly consensus.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </header>

          {/* Search & Filter Controls */}
          <div className="space-y-3">
            {/* Search Input Bar */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books by title, author, Arabic name, translation, or topics (e.g. 'Nur al-Idah', 'Quduri', 'prayer', 'finance')…"
                className="pk-field__input w-full pl-11 pr-14 text-sm text-ink"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 hover:text-ink cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Madhhab Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" aria-label="Filter by Madhhab">
              {MADHHAB_TABS.map((tab) => {
                const isSelected = selectedMadhhab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedMadhhab(tab.key)}
                    className={`min-h-11 flex flex-col items-start px-3.5 py-2 border text-left shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-carnelian bg-carnelian text-bg-raised'
                        : 'border-line bg-bg-raised text-ink hover:border-line-strong'
                    }`}
                  >
                    <span className="text-xs font-medium">{tab.label}</span>
                    <span className={`text-[10px] ${isSelected ? 'opacity-85' : 'text-ink-3'}`}>
                      {tab.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Level Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" aria-label="Filter by Level">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 px-1 shrink-0 flex items-center gap-1">
                <Layers className="h-3 w-3" />
                <span>Level</span>
              </span>
              {LEVEL_TABS.map((lvl) => {
                const isSelected = selectedLevel === lvl.key;
                return (
                  <button
                    key={lvl.key}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.key)}
                    className={`min-h-10 border px-3 py-1.5 text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                      isSelected
                        ? 'border-lapis bg-lapis text-bg-raised'
                        : 'border-line bg-bg-sunken text-ink-2 hover:text-ink'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Count & Active Filter Indicator */}
          <div className="flex items-center justify-between text-xs text-ink-2 px-1">
            <span>
              Showing <strong>{filteredBooks.length}</strong> {filteredBooks.length === 1 ? 'book' : 'books'}
              {selectedMadhhab !== 'all' ? ` in ${MADHHAB_TABS.find((m) => m.key === selectedMadhhab)?.label}` : ''}
              {selectedLevel !== 'all' ? ` (${selectedLevel})` : ''}
              {savedOnly ? ' · Saved items only' : ''}
            </span>
            {(selectedMadhhab !== 'all' || selectedLevel !== 'all' || searchQuery || savedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedMadhhab('all');
                  setSelectedLevel('all');
                  setSearchQuery('');
                  setSavedOnly(false);
                }}
                className="text-xs font-medium text-lapis hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Book Cards Grid */}
          {filteredBooks.length === 0 ? (
            <div className={`${cardClass} text-center py-12 space-y-3`}>
              <BookOpen className="h-10 w-10 text-lapis mx-auto opacity-60" />
              <h3 className="font-display text-xl font-semibold text-ink">No books matched your criteria</h3>
              <p className="text-xs text-ink-2 max-w-md mx-auto">
                Try selecting &ldquo;All Traditions&rdquo;, clearing your search query, or unchecking &ldquo;My Saved Books&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedMadhhab('all');
                  setSelectedLevel('all');
                  setSearchQuery('');
                  setSavedOnly(false);
                }}
                className="pk-btn pk-btn--primary"
              >
                Show All Books
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredBooks.map((book) => {
                const isSaved = savedBookIds.includes(book.id);
                return (
                  <article
                    key={book.id}
                    className={`${cardClass} flex flex-col justify-between hover:border-line-strong transition-colors`}
                  >
                    <div className="space-y-4">
                      {/* Top Badges & Actions */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="pk-badge pk-badge--lapis">
                            {book.madhhab}
                          </span>
                          <span className="pk-badge">
                            {book.level}
                          </span>
                        </div>

                        {/* Save & Share */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleSaveBook(book.id)}
                            className={`grid h-10 w-10 place-items-center border transition-colors cursor-pointer ${
                              isSaved
                                ? 'border-lapis bg-lapis text-bg-raised'
                                : 'border-line bg-bg-sunken text-ink-3 hover:text-ink hover:border-line-strong'
                            }`}
                            title={isSaved ? 'Remove from reading list' : 'Save to my reading list'}
                          >
                            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyBook(book)}
                            className="grid h-10 w-10 place-items-center border border-line bg-bg-sunken text-ink-3 hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
                            title="Copy book details to clipboard"
                          >
                            {copiedId === book.id ? <Check className="h-4 w-4 text-malachite" /> : <Share2 className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Titles & Author */}
                      <div>
                        <p className="font-arabic text-lapis text-xl sm:text-2xl leading-relaxed text-right" dir="rtl" lang="ar">
                          {book.titleArabic}
                        </p>
                        <h2 className="font-display text-xl font-semibold text-ink mt-1">
                          {book.titleEnglish}
                        </h2>
                        <p className="text-xs text-ink-2 mt-0.5">
                          Author: <strong className="text-ink">{book.author}</strong>{' '}
                          <span className="text-ink-3">
                            (d. {book.deathYearAH} AH / {book.deathYearCE} CE)
                          </span>
                        </p>
                      </div>

                      {/* Topics Chips */}
                      <div className="flex flex-wrap gap-1">
                        {book.topics.map((topic) => (
                          <span
                            key={topic}
                            className="pk-badge"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>

                      {/* Description */}
                      <p className="text-xs text-ink-2 leading-relaxed">
                        {book.description}
                      </p>

                      {/* Why Essential Callout */}
                      <div className="border border-line bg-bg-sunken p-3.5 space-y-1">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lapis flex items-center gap-1">
                          <Info className="h-3 w-3" />
                          <span>Why This Book is Essential</span>
                        </span>
                        <p className="text-xs text-ink leading-relaxed">
                          {book.whyEssential}
                        </p>
                      </div>

                      {/* Key Features Bullet points */}
                      <div className="space-y-1">
                        <span className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.12em] block">
                          Key Highlights
                        </span>
                        <ul className="space-y-1 text-xs text-ink-2 pl-1">
                          {book.keyFeatures.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-lapis font-bold">·</span>
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* English Translation Meta if available */}
                      {book.englishTranslation && (
                        <div className="text-xs text-ink-2 pt-2 border-t border-line">
                          <span className="font-medium text-ink">English Edition:</span>{' '}
                          <span>{book.englishTranslation}</span>
                          {book.translator && (
                            <span className="block text-ink-3">{book.translator}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Where to Buy Links Section */}
                    <div className="pt-4 mt-4 border-t border-line space-y-2">
                      <span className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.12em] flex items-center gap-1.5">
                        <ShoppingCart className="h-3.5 w-3.5 text-lapis" />
                        <span>Where to Buy Verified Copies</span>
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {book.buyLinks.map((buy, idx) => (
                          <a
                            key={idx}
                            href={buy.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pk-btn pk-btn--outline text-xs no-underline"
                          >
                            <span>{buy.storeName}</span>
                            {buy.format && (
                              <span className="text-[10px] text-ink-3">
                                ({buy.format})
                              </span>
                            )}
                            <ExternalLink className="h-3 w-3 text-lapis" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Authentic Bookstores Directory Section */}
          <section className={cardClass} aria-labelledby="bookstores-heading">
            <div className="flex items-center gap-3 pb-4 border-b border-line">
              <span className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-bg-sunken text-lapis">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <h2 id="bookstores-heading" className="font-display text-lg font-semibold text-ink">
                  Trusted Islamic Bookstores &amp; Publishers
                </h2>
                <p className="text-xs text-ink-2">
                  Verified traditional publishers producing high-quality printings, critical editions, and reliable translations.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-5">
              {RECOMMENDED_BOOKSTORES.map((store, i) => (
                <div
                  key={i}
                  className="border border-line bg-bg-sunken p-4 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-medium text-ink">{store.name}</h3>
                      <span className="font-mono text-[10px] text-lapis">{store.location}</span>
                    </div>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      {store.description}
                    </p>
                  </div>
                  <a
                    href={store.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-lapis hover:underline pt-1"
                  >
                    <span>Visit {store.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Settings & Navigation Link */}
          <div className="pk-frame p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <strong className="font-display text-base font-semibold text-ink block">
                Align Your Practice in Settings
              </strong>
              <span className="text-xs text-ink-2">
                Configure your Madhhab (Ḥanafī, Shāfi‘ī, Mālikī, Ḥanbalī) to calibrate ‘Asr prayer shadows and daily worship targets.
              </span>
            </div>
            <Link
              href="/settings"
              className="pk-btn pk-btn--primary shrink-0 no-underline"
            >
              <span>Calibrate Madhhab in Settings</span>
              <Compass className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </AppShell>
    </div>
  );
}
