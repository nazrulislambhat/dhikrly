'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  BookOpenText,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Headphones,
  List,
  Pause,
  Play,
  Plus,
  Repeat2,
  Settings2,
  SkipBack,
  SkipForward,
  WifiOff,
} from 'lucide-react';
import surahsData from '@/data/surahs.json';
import AppShell from '@/components/AppShell';
import QuranTrackerModal from '@/components/QuranTrackerModal';
import QuranWordModal from '@/components/QuranWordModal';
import QuranLoopModal from '@/components/QuranLoopModal';
import QuranOfflineModal from '@/components/QuranOfflineModal';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import {
  getSurahTextFromIDB,
  getCachedAudioBlobUrl,
  getCachedReciterCatalog,
  getMushafPageFromOfflinePacks,
  isSurahOfflineReady,
  offlineDownloadManager,
} from '@/lib/offlineQuran';
import { AyahReaderSkeleton, MushafPageSkeleton } from '@/components/Skeleton';
import {
  updateMediaMetadata,
  setMediaPlaybackState,
  updateMediaPositionState,
  registerMediaActionHandlers,
  startBackgroundAudioKeepAlive,
  stopBackgroundAudioKeepAlive,
} from '@/lib/mediaSession';
import { fetchVerseWords, type QuranWord } from '@/lib/quranWbw';
import {
  alignDisplayWordToWbw,
  computeSyncedWordIndex,
  tokenizeArabicWords,
  type NormalizedWordSegment,
} from '@/lib/quranWordSync';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import {
  DEFAULT_QURAN_SETTINGS,
  DEFAULT_QURAN_DAILY_GOAL,
  DEFAULT_RECITERS,
  getSurahStartPage,
  isOfflineQuranEnabled,
  QURAN_BOOKMARK_KEY,
  QURAN_BOOKMARKS_KEY,
  QURAN_CACHE_KEY,
  QURAN_DAILY_GOAL_KEY,
  QURAN_PROGRESS_KEY,
  QURAN_SETTINGS_KEY,
  type QuranBookmark,
  type QuranEdition,
  type QuranLocation,
  type QuranReadingProgress,
  type QuranSettings,
  type QuranSurah,
  type QuranVerse,
} from '@/lib/quran';

const OFFLINE_QURAN_ENABLED = isOfflineQuranEnabled();

const DEFAULT_OFFLINE_TRANSLATION_EDITION: QuranEdition = {
  identifier: 'en.sahih',
  name: 'Saheeh International',
  englishName: 'Saheeh International',
  language: 'en',
  type: 'translation',
  format: 'text',
};

interface ChapterCache {
  surah: QuranSurah;
  translation: string;
  reciter: string;
  dualTranslation?: boolean;
  arabicScript?: 'indopak';
  verses: QuranVerse[];
}

interface QuranEditionSurah extends QuranSurah {
  edition: QuranEdition;
  ayahs: { number: number; numberInSurah: number; text: string; audio?: string; page: number }[];
}

interface QuranEditionPage {
  edition: QuranEdition;
  ayahs: {
    number: number;
    numberInSurah: number;
    text: string;
    audio?: string;
    page?: number;
    surah: QuranSurah;
  }[];
}

interface MushafPageCache {
  page: number;
  endPage: number;
  translation: string;
  reciter: string;
  dualTranslation?: boolean;
  verses: QuranVerse[];
}

const MIN_MUSHAF_VISIBLE_AYAHS = 10;

interface QuranIndopakVerse {
  verse_key: string;
  text_indopak: string;
}

interface MushafPageResponse {
  editions: QuranEditionPage[];
  indopak: QuranIndopakVerse[];
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

async function fetchQuran<T>(query: string, signal?: AbortSignal): Promise<T> {
  try {
    const response = await fetch(`/api/quran?${query}`, { signal });
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new Error('Invalid response from server.');
    }
    if (!response.ok) {
      const message =
        typeof result === 'object' && result && 'error' in result
          ? (result as { error: string }).error
          : 'Could not load Quran data.';
      throw new Error(message);
    }
    return result as T;
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
    throw err;
  }
}

function languageName(code: string) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
  } catch {
    return code.toUpperCase();
  }
}

function labelForEdition(edition: QuranEdition) {
  return edition.englishName || edition.name || edition.identifier;
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const TOTAL_MUSHAF_PAGES = 604;

const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 122, 142, 162, 182,
  202, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

const JUZ_START_LOCATIONS: { juz: number; surah: number; ayah: number }[] = [
  { juz: 1, surah: 1, ayah: 1 },
  { juz: 2, surah: 2, ayah: 142 },
  { juz: 3, surah: 2, ayah: 253 },
  { juz: 4, surah: 3, ayah: 93 },
  { juz: 5, surah: 4, ayah: 24 },
  { juz: 6, surah: 4, ayah: 148 },
  { juz: 7, surah: 5, ayah: 82 },
  { juz: 8, surah: 6, ayah: 111 },
  { juz: 9, surah: 7, ayah: 88 },
  { juz: 10, surah: 8, ayah: 41 },
  { juz: 11, surah: 9, ayah: 93 },
  { juz: 12, surah: 11, ayah: 6 },
  { juz: 13, surah: 12, ayah: 53 },
  { juz: 14, surah: 15, ayah: 1 },
  { juz: 15, surah: 17, ayah: 1 },
  { juz: 16, surah: 18, ayah: 75 },
  { juz: 17, surah: 21, ayah: 1 },
  { juz: 18, surah: 23, ayah: 1 },
  { juz: 19, surah: 25, ayah: 21 },
  { juz: 20, surah: 27, ayah: 56 },
  { juz: 21, surah: 29, ayah: 46 },
  { juz: 22, surah: 33, ayah: 31 },
  { juz: 23, surah: 36, ayah: 28 },
  { juz: 24, surah: 39, ayah: 32 },
  { juz: 25, surah: 41, ayah: 47 },
  { juz: 26, surah: 46, ayah: 1 },
  { juz: 27, surah: 51, ayah: 31 },
  { juz: 28, surah: 58, ayah: 1 },
  { juz: 29, surah: 67, ayah: 1 },
  { juz: 30, surah: 78, ayah: 1 },
];

function getJuzForPage(page: number): number {
  for (let i = JUZ_START_PAGES.length - 1; i >= 0; i--) {
    if (page >= JUZ_START_PAGES[i]) return i + 1;
  }
  return 1;
}

export default function QuranPage() {
  const [dark, setDark] = useState<boolean>(false);
  const [settings, setSettings] = useState<QuranSettings>(DEFAULT_QURAN_SETTINGS);
  const [surahs, setSurahs] = useState<QuranSurah[]>(surahsData as QuranSurah[]);
  const [languages, setLanguages] = useState<string[]>(['en']);
  const [translations, setTranslations] = useState<QuranEdition[]>([
    DEFAULT_OFFLINE_TRANSLATION_EDITION,
  ]);
  const [reciters, setReciters] = useState<QuranEdition[]>(DEFAULT_RECITERS);
  const [translationsLanguage, setTranslationsLanguage] = useState<string | null>('en');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [isOfflineNetwork, setIsOfflineNetwork] = useState(false);
  const [chapter, setChapter] = useState<ChapterCache | null>(null);
  const [mounted, setMounted] = useState(false);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [chapterError, setChapterError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [surahIndexOpen, setSurahIndexOpen] = useState(false);
  const [indexTab, setIndexTab] = useState<'surah' | 'juz' | 'saved'>('surah');
  const [surahIndexQuery, setSurahIndexQuery] = useState('');
  const [segmentsCache, setSegmentsCache] = useState<
    Record<string, Record<number, NormalizedWordSegment[]>>
  >({});
  const activeWordIndexRef = useRef<number | null>(null);
  const [downloadedSurahs, setDownloadedSurahs] = useState<Set<number>>(new Set());
  const [isCurrentOffline, setIsCurrentOffline] = useState(false);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [progress, setProgress] = useState<QuranReadingProgress>({
    lastRead: null,
    dailyVerses: {},
  });
  const [dailyGoal, setDailyGoal] = useState(DEFAULT_QURAN_DAILY_GOAL);
  const [activeAudio, setActiveAudio] = useState('');
  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [activeSurah, setActiveSurah] = useState<number | null>(null);
  const [continuousSurah, setContinuousSurah] = useState(false);
  const [shouldPlay, setShouldPlay] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);
  const [audioError, setAudioError] = useState('');
  const [jumpToAyah, setJumpToAyah] = useState<QuranLocation | null>(null);
  const [mushafPageNumber, setMushafPageNumber] = useState(1);
  const [mushafPage, setMushafPage] = useState<MushafPageCache | null>(null);
  const [mushafPageLoading, setMushafPageLoading] = useState(false);
  const [mushafPageError, setMushafPageError] = useState('');
  const [pageFlipDirection, setPageFlipDirection] = useState<'next' | 'previous'>('next');
  const [pendingPagePlayback, setPendingPagePlayback] = useState(false);
  const mushafRawPageCacheRef = useRef<Map<string, QuranVerse[]>>(new Map());
  const mushafContainerRef = useRef<HTMLElement>(null);
  const pendingSurahJump = useRef(false);
  const mushafPageNumberRef = useRef(mushafPageNumber);
  useEffect(() => {
    mushafPageNumberRef.current = mushafPageNumber;
  }, [mushafPageNumber]);

  const currentSurahRef = useRef(DEFAULT_QURAN_SETTINGS.surah);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const settingsCloseButtonRef = useRef<HTMLButtonElement>(null);

  // Word-by-word state
  const [selectedWord, setSelectedWord] = useState<QuranWord | null>(null);
  const [wordModalLocation, setWordModalLocation] = useState<{ surah: number; ayah: number } | null>(null);
  const [wbwVerseCache, setWbwVerseCache] = useState<Record<string, QuranWord[]>>({});

  // Hifz (Memorization) Recite mode state
  const [hifzMode, setHifzMode] = useState(false);
  const [revealedVerses, setRevealedVerses] = useState<Record<string, boolean>>({});

  // Audio Repeat & Range Looping state
  const [repeatCountTarget, setRepeatCountTarget] = useState<number>(1);
  const [currentAyahRepeat, setCurrentAyahRepeat] = useState<number>(1);
  const [rangeLoopActive, setRangeLoopActive] = useState<boolean>(false);
  const [rangeStartAyah, setRangeStartAyah] = useState<number>(1);
  const [rangeEndAyah, setRangeEndAyah] = useState<number>(5);
  const [rangeLoopTarget, setRangeLoopTarget] = useState<number>(3);
  const [currentRangeLoop, setCurrentRangeLoop] = useState<number>(1);
  const [repeatModalOpen, setRepeatModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!OFFLINE_QURAN_ENABLED) {
      setIsCurrentOffline(false);
      setDownloadedSurahs(new Set());
      return;
    }

    const unsubscribe = offlineDownloadManager.subscribe((snap) => {
      const nextDownloaded = new Set<number>();
      for (const manifest of Object.values(snap.manifests)) {
        if (manifest.reciterId === settings.reciter && manifest.complete) {
          nextDownloaded.add(manifest.surahNumber);
        }
      }
      if (isSurahOfflineReady(settings.surah, settings.reciter)) {
        nextDownloaded.add(settings.surah);
      }

      setDownloadedSurahs((prev) => {
        if (prev.size === nextDownloaded.size) {
          let identical = true;
          for (const num of nextDownloaded) {
            if (!prev.has(num)) {
              identical = false;
              break;
            }
          }
          if (identical) return prev;
        }
        return nextDownloaded;
      });
      const currentReady = nextDownloaded.has(settings.surah);
      setIsCurrentOffline((prev) => (prev === currentReady ? prev : currentReady));

      if (snap.reciterCatalog.length > 0) {
        setReciters((prev) => {
          const prevById = new Map<string, QuranEdition>();
          for (const item of prev) prevById.set(item.identifier, item);

          let hasNewOrChanged = false;
          for (const item of snap.reciterCatalog) {
            const existing = prevById.get(item.identifier);
            if (!existing || existing.englishName !== item.englishName || existing.name !== item.name) {
              hasNewOrChanged = true;
              break;
            }
          }
          if (!hasNewOrChanged) return prev;

          const map = new Map<string, QuranEdition>(prevById);
          for (const item of snap.reciterCatalog) {
            if (!map.has(item.identifier)) {
              map.set(item.identifier, item);
            }
          }
          return Array.from(map.values());
        });
      }
    });

    const handleOnlineChange = () => {
      setIsOfflineNetwork(typeof navigator !== 'undefined' && !navigator.onLine);
    };
    handleOnlineChange();
    window.addEventListener('online', handleOnlineChange);
    window.addEventListener('offline', handleOnlineChange);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnlineChange);
      window.removeEventListener('offline', handleOnlineChange);
    };
  }, [settings.surah, settings.reciter]);

  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

  const visibleChapter =
    chapter?.surah?.number === settings.surah &&
    chapter.translation === settings.translation &&
    chapter.reciter === settings.reciter &&
    chapter.arabicScript === 'indopak'
      ? chapter
      : null;
  const currentJuz = useMemo(() => getJuzForPage(mushafPageNumber), [mushafPageNumber]);
  const translationFontSize =
    settings.translationFontSize ?? DEFAULT_QURAN_SETTINGS.translationFontSize ?? 15;
  const translitFontSize =
    settings.transliterationFontSize ?? DEFAULT_QURAN_SETTINGS.transliterationFontSize ?? 13;
  const urduFontSize = translationFontSize + 3;
  const playbackVerses = useMemo(() => {
    if (settings.viewMode !== 'mushaf') return visibleChapter?.verses ?? [];
    return mushafPage?.translation === settings.translation &&
      mushafPage.reciter === settings.reciter
      ? mushafPage.verses
      : [];
  }, [mushafPage, settings.reciter, settings.translation, settings.viewMode, visibleChapter]);
  const playbackVerseIndex = playbackVerses.findIndex(
    (verse) => verse.number === activeAyah && verse.surahNumber === activeSurah,
  );

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle('dark', dark);
    const currentSettings = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark,
      sound: true,
    });
    save(SETTINGS_KEY, { ...currentSettings, dark });
  }, [dark, mounted]);

  useEffect(() => {
    const savedDark = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark: false,
      sound: true,
    }).dark;
    if (savedDark) {
      setDark(true);
    }
    const saved = load<Partial<QuranSettings>>(QURAN_SETTINGS_KEY, {});
    if (saved && Object.keys(saved).length > 0) {
      const shouldDefaultContinuous = !saved.continuousRecitationDefaulted;
      const shouldDefaultInlineLayout = !saved.inlineLayoutDefaulted;
      const nextSurah =
        typeof saved.surah === 'number' && Number.isInteger(saved.surah) && saved.surah >= 1 && saved.surah <= 114
          ? saved.surah
          : DEFAULT_QURAN_SETTINGS.surah;
      const nextViewMode = saved.viewMode === 'mushaf' ? 'mushaf' : 'reader';
      setSettings((prev) => ({
        ...prev,
        ...saved,
        surah: nextSurah,
        translationFontSize:
          typeof saved.translationFontSize === 'number'
            ? Math.min(26, Math.max(12, saved.translationFontSize))
            : DEFAULT_QURAN_SETTINGS.translationFontSize,
        transliterationFontSize:
          typeof saved.transliterationFontSize === 'number'
            ? Math.min(22, Math.max(11, saved.transliterationFontSize))
            : DEFAULT_QURAN_SETTINGS.transliterationFontSize,
        playbackMode: shouldDefaultContinuous
          ? 'surah'
          : saved.playbackMode === 'verse'
            ? 'verse'
            : 'surah',
        autoPlayNext: shouldDefaultContinuous
          ? true
          : typeof saved.autoPlayNext === 'boolean'
            ? saved.autoPlayNext
            : true,
        showDualTranslation:
          typeof saved.showDualTranslation === 'boolean'
            ? saved.showDualTranslation
            : true,
        showTransliteration: shouldDefaultInlineLayout
          ? true
          : typeof saved.showTransliteration === 'boolean'
            ? saved.showTransliteration
            : true,
        continuousRecitationDefaulted: true,
        inlineLayoutDefaulted: true,
        playbackRate:
          PLAYBACK_RATES.find((rate) => rate === saved.playbackRate) ??
          prev.playbackRate,
        viewMode: nextViewMode,
      }));
      if (nextViewMode === 'mushaf') {
        setMushafPageNumber(getSurahStartPage(nextSurah));
      }
    }
    const cached = load<ChapterCache | null>(QURAN_CACHE_KEY, null);
    if (cached && cached.surah && typeof cached.surah.number === 'number') {
      setChapter(cached);
    }
    const savedBookmarks = load<QuranBookmark[]>(QURAN_BOOKMARKS_KEY, []);
    if (savedBookmarks.length > 0) {
      setBookmarks(savedBookmarks);
    } else {
      const legacyBookmark = load<QuranBookmark | null>(QURAN_BOOKMARK_KEY, null);
      if (legacyBookmark) {
        setBookmarks([{ ...legacyBookmark, createdAt: new Date().toISOString() }]);
      }
    }
    const savedProgress = load<QuranReadingProgress>(QURAN_PROGRESS_KEY, {
      lastRead: null,
      dailyVerses: {},
    });
    setProgress(savedProgress);
    const savedGoal = load<number>(QURAN_DAILY_GOAL_KEY, DEFAULT_QURAN_DAILY_GOAL);
    setDailyGoal(Math.min(500, Math.max(1, savedGoal)));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    save(QURAN_SETTINGS_KEY, settings);
  }, [mounted, settings]);

  useEffect(() => {
    if (!mounted) return;
    save(QURAN_BOOKMARKS_KEY, bookmarks);
    save(QURAN_BOOKMARK_KEY, null);
  }, [bookmarks, mounted]);

  useEffect(() => {
    if (!mounted) return;
    save(QURAN_PROGRESS_KEY, progress);
  }, [mounted, progress]);

  useEffect(() => {
    if (!mounted) return;
    save(QURAN_DAILY_GOAL_KEY, dailyGoal);
  }, [dailyGoal, mounted]);

  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      setCatalogLoading(true);
      setCatalogError('');
      const cachedReciters = await getCachedReciterCatalog().catch(() => DEFAULT_RECITERS);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!cancelled) {
          setSurahs(surahsData as QuranSurah[]);
          setLanguages(['en']);
          setReciters(cachedReciters.length > 0 ? cachedReciters : DEFAULT_RECITERS);
          setIsOfflineNetwork(true);
          setCatalogLoading(false);
        }
        return;
      }
      try {
        const [surahData, languageData, reciterData] = await Promise.all([
          fetchQuran<QuranSurah[]>('resource=surahs'),
          fetchQuran<string[]>('resource=languages'),
          fetchQuran<QuranEdition[]>('resource=reciters'),
        ]);
        if (cancelled) return;
        setIsOfflineNetwork(false);
        setSurahs(surahData.length > 0 ? surahData : (surahsData as QuranSurah[]));
        setLanguages(languageData.length > 0 ? languageData : ['en']);
        const mergedReciters = reciterData.length > 0 ? reciterData : cachedReciters;
        setReciters(mergedReciters);
        setSettings((current) => ({
          ...current,
          surah:
            Number.isInteger(current.surah) && current.surah >= 1 && current.surah <= 114
              ? current.surah
              : 1,
          language: languageData.includes(current.language)
            ? current.language
            : 'en',
          reciter: mergedReciters.some((item) => item.identifier === current.reciter)
            ? current.reciter
            : (mergedReciters[0]?.identifier ?? DEFAULT_RECITERS[0].identifier),
        }));
      } catch (error) {
        console.warn('Offline/network fallback for Quran catalog:', error);
        if (!cancelled) {
          setSurahs(surahsData as QuranSurah[]);
          setLanguages(['en']);
          setReciters(cachedReciters.length > 0 ? cachedReciters : DEFAULT_RECITERS);
          setIsOfflineNetwork(typeof navigator !== 'undefined' && !navigator.onLine);
          // Only show catalogError if we have no surahs fallback (should never happen since bundled)
          setCatalogError('');
        }
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }
    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (catalogLoading || !languages.includes(settings.language)) return;
    const controller = new AbortController();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setTranslations([
        settings.translation
          ? {
              ...DEFAULT_OFFLINE_TRANSLATION_EDITION,
              identifier: settings.translation,
            }
          : DEFAULT_OFFLINE_TRANSLATION_EDITION,
      ]);
      setTranslationsLanguage(settings.language);
      return;
    }

    setTranslationsLanguage(null);
    setTranslations([]);
    async function loadTranslations() {
      try {
        const editions = await fetchQuran<QuranEdition[]>(
          `resource=translations&language=${encodeURIComponent(settings.language)}`,
          controller.signal,
        );
        setTranslations(editions);
        setTranslationsLanguage(settings.language);
        if (editions.length === 0) {
          setChapterError('No text translations are available for this language yet.');
          return;
        }
        const preferred =
          editions.find((edition) => edition.identifier === 'en.sahih') ?? editions[0];
        setSettings((current) =>
          editions.some((edition) => edition.identifier === current.translation)
            ? current
            : { ...current, translation: preferred.identifier },
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Could not load Quran translations, using offline fallback:', error);
        setTranslations([
          settings.translation
            ? {
                ...DEFAULT_OFFLINE_TRANSLATION_EDITION,
                identifier: settings.translation,
              }
            : DEFAULT_OFFLINE_TRANSLATION_EDITION,
        ]);
        setTranslationsLanguage(settings.language);
      }
    }
    void loadTranslations();
    return () => controller.abort();
  }, [catalogLoading, languages, settings.language]);

  const hasSelectedTranslation = useMemo(
    () => translations.some((edition) => edition.identifier === settings.translation),
    [translations, settings.translation],
  );
  const hasSelectedReciter = useMemo(
    () => reciters.some((edition) => edition.identifier === settings.reciter),
    [reciters, settings.reciter],
  );
  const hasSurahsCatalog = surahs.length > 0;
  const surahsRef = useRef(surahs);
  useEffect(() => {
    surahsRef.current = surahs;
  }, [surahs]);

  useEffect(() => {
    if (
      catalogLoading ||
      catalogError ||
      !hasSurahsCatalog ||
      translationsLanguage !== settings.language ||
      !hasSelectedTranslation ||
      !hasSelectedReciter
    ) {
      return;
    }

    const controller = new AbortController();
    setChapterLoading(true);
    setChapterError('');
    setAudioError('');
    async function loadChapter() {
      let hasOfflineChapter = false;

      // 1. Instant offline resolution from IndexedDB (0ms latency)
      try {
        const idbData = await getSurahTextFromIDB(settings.surah, settings.reciter);
        if (idbData && idbData.verses && idbData.verses.length > 0) {
          hasOfflineChapter = true;
          const offlineChapter: ChapterCache = {
            surah: idbData.surah,
            translation: settings.translation,
            reciter: settings.reciter,
            arabicScript: 'indopak',
            verses: idbData.verses,
          };
          setChapter(offlineChapter);
          setChapterLoading(false);
          if (idbData.verses[0]?.page && (settings.viewMode !== 'mushaf' || pendingSurahJump.current)) {
            setMushafPageNumber(idbData.verses[0].page);
            pendingSurahJump.current = false;
          }
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            return;
          }
        }
      } catch {
        // continue to network attempt
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = load<ChapterCache | null>(QURAN_CACHE_KEY, null);
        if (
          cached?.surah?.number === settings.surah &&
          cached.translation === settings.translation &&
          cached.reciter === settings.reciter
        ) {
          setChapter(cached);
        } else if (!hasOfflineChapter) {
          setChapterError('You are offline and this Surah has not been downloaded yet.');
        }
        setChapterLoading(false);
        return;
      }

      try {
        const showDual = settings.showDualTranslation ?? true;
        const showTranslit = settings.showTransliteration ?? true;
        const includeTranslitParam = showTranslit ? '&includeTransliteration=true' : '';
        const includeUrduParam = showDual && !settings.translation.startsWith('ur.') ? '&includeUrdu=true' : '';
        const editions = await fetchQuran<QuranEditionSurah[]>(
          `resource=chapter&number=${settings.surah}&translation=${encodeURIComponent(settings.translation)}&reciter=${encodeURIComponent(settings.reciter)}${includeTranslitParam}${includeUrduParam}`,
          controller.signal,
        );
        const arabic = editions.find((item) => item.edition.identifier === 'quran-uthmani');
        const translated = editions.find(
          (item) => item.edition.identifier === settings.translation,
        );
        const recitation = editions.find(
          (item) => item.edition.identifier === settings.reciter,
        );
        const translitEdition = editions.find(
          (item) => item.edition.identifier === 'en.transliteration',
        );
        const urduEdition = editions.find(
          (item) => item.edition.identifier === 'ur.jalandhry',
        );
        if (!arabic || !translated || !recitation) {
          throw new Error('The selected Quran text, translation, or recitation is unavailable.');
        }

        const activeSurah = surahsRef.current.find((item) => item.number === settings.surah);
        if (!activeSurah) throw new Error('This surah is not in the Quran catalogue.');
        const verses = arabic.ayahs.map((ayah, index) => ({
          number: ayah.numberInSurah,
          arabic: ayah.text,
          translation: translated.ayahs[index]?.text ?? '',
          translationUrdu: showDual
            ? settings.translation.startsWith('ur.')
              ? translated.ayahs[index]?.text ?? ''
              : urduEdition?.ayahs[index]?.text
            : undefined,
          transliteration: translitEdition?.ayahs[index]?.text
            ?.replace(/<[^>]+>/g, '')
            .trim(),
          audio: recitation.ayahs[index]?.audio,
          page: ayah.page,
          surahNumber: settings.surah,
          surahName: activeSurah.englishName,
          surahArabicName: activeSurah.name,
          globalNumber: ayah.number,
        }));
        const loadedChapter: ChapterCache = {
          surah: activeSurah,
          translation: settings.translation,
          reciter: settings.reciter,
          dualTranslation: showDual,
          arabicScript: 'indopak',
          verses,
        };
        setChapter(loadedChapter);
        save(QURAN_CACHE_KEY, loadedChapter);
        if (verses[0]?.page && (settings.viewMode !== 'mushaf' || pendingSurahJump.current)) {
          const jumpPage = getSurahStartPage(settings.surah);
          const resolvedPage =
            settings.viewMode === 'mushaf' ? jumpPage : verses[0].page;
          if (resolvedPage !== mushafPageNumberRef.current) {
            setMushafPageNumber(resolvedPage);
          }
          pendingSurahJump.current = false;
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Could not load the selected Quran surah from network:', error);

        if (hasOfflineChapter) {
          setChapterError('');
          return;
        }

        // Fall back to offline IndexedDB package if network is unreachable
        try {
          const idbData = await getSurahTextFromIDB(settings.surah, settings.reciter);
          if (idbData && idbData.verses && idbData.verses.length > 0) {
            const offlineChapter: ChapterCache = {
              surah: idbData.surah,
              translation: settings.translation,
              reciter: settings.reciter,
              arabicScript: 'indopak',
              verses: idbData.verses,
            };
            setChapter(offlineChapter);
            setChapterError('');
            return;
          }
        } catch {
          // continue to localStorage fallback
        }

        const cached = load<ChapterCache | null>(QURAN_CACHE_KEY, null);
        if (
          cached?.surah?.number === settings.surah &&
          cached.translation === settings.translation &&
          cached.reciter === settings.reciter &&
          cached.arabicScript === 'indopak'
        ) {
          setChapter(cached);
          setChapterError('Could not connect. Showing the saved copy of this surah.');
        } else {
          setChapterError(
            error instanceof Error ? error.message : 'Could not load this surah.',
          );
        }
      } finally {
        if (!controller.signal.aborted) setChapterLoading(false);
      }
    }
    void loadChapter();
    return () => controller.abort();
  }, [
    catalogError,
    catalogLoading,
    hasSelectedReciter,
    hasSelectedTranslation,
    hasSurahsCatalog,
    settings.language,
    settings.reciter,
    settings.showDualTranslation,
    settings.showTransliteration,
    settings.surah,
    settings.translation,
    settings.viewMode,
    translationsLanguage,
  ]);

  useEffect(() => {
    currentSurahRef.current = settings.surah;
  }, [settings.surah]);

  const updateSetting = useCallback(
    <K extends keyof QuranSettings>(key: K, value: QuranSettings[K]) => {
      setSettings((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const loadSingleMushafPage = useCallback(
    async (pageNum: number, signal?: AbortSignal): Promise<QuranVerse[]> => {
      const showDual = settings.showDualTranslation ?? true;
      const showTranslit = settings.showTransliteration ?? true;
      const secondaryTranslation = showDual
        ? settings.translation.startsWith('ur.')
          ? 'en.sahih'
          : 'ur.jalandhry'
        : '';
      const cacheKey = `${pageNum}|${settings.translation}|${secondaryTranslation}|${showTranslit ? 'tr' : 'notr'}|${settings.reciter}`;
      const cached = mushafRawPageCacheRef.current.get(cacheKey);
      if (cached && cached.length > 0) return cached;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const offlinePageVerses = await getMushafPageFromOfflinePacks(
          pageNum,
          settings.reciter,
        ).catch(() => []);
        if (offlinePageVerses.length > 0) {
          mushafRawPageCacheRef.current.set(cacheKey, offlinePageVerses);
          return offlinePageVerses;
        }
      }

      try {
        const secondaryParam = secondaryTranslation
          ? `&secondaryTranslation=${encodeURIComponent(secondaryTranslation)}`
          : '';
        const translitParam = showTranslit ? '&includeTransliteration=true' : '';
        const pageData = await fetchQuran<MushafPageResponse>(
          `resource=page&number=${pageNum}&translation=${encodeURIComponent(settings.translation)}&reciter=${encodeURIComponent(settings.reciter)}${secondaryParam}${translitParam}`,
          signal,
        );
        const editions = pageData.editions;
        const arabic = editions.find((item) => item.edition.identifier === 'quran-uthmani');
        const translated = editions.find(
          (item) => item.edition.identifier === settings.translation,
        );
        const secondaryTranslated = secondaryTranslation
          ? editions.find((item) => item.edition.identifier === secondaryTranslation)
          : undefined;
        const translitEdition = showTranslit
          ? editions.find((item) => item.edition.identifier === 'en.transliteration')
          : undefined;
        const recitation = editions.find(
          (item) => item.edition.identifier === settings.reciter,
        );
        if (!arabic || !translated || !recitation) {
          throw new Error('The selected Mushaf page, translation, or recitation is unavailable.');
        }
        const isPrimaryUrdu = settings.translation.startsWith('ur.');
        const indopakByVerse = new Map(
          pageData.indopak.map((ayah) => [ayah.verse_key, ayah.text_indopak]),
        );
        const verses = arabic.ayahs.map((ayah, index) => {
          const ayahSurahNum =
            ayah.surah?.number ??
            (pageData.indopak[index]?.verse_key
              ? Number(pageData.indopak[index].verse_key.split(':')[0])
              : currentSurahRef.current);
          const surahMeta =
            surahs.find((s) => s.number === ayahSurahNum) ?? ayah.surah;
          const indopakText =
            indopakByVerse.get(`${ayahSurahNum}:${ayah.numberInSurah}`) ||
            ayah.text;
          const primaryText = translated.ayahs[index]?.text ?? '';
          const secondaryText = secondaryTranslated?.ayahs[index]?.text ?? '';
          const translitText = translitEdition?.ayahs[index]?.text
            ?.replace(/<[^>]+>/g, '')
            .trim();
          return {
            number: ayah.numberInSurah,
            arabic: indopakText,
            translation: isPrimaryUrdu ? (secondaryText || primaryText) : primaryText,
            translationUrdu: showDual
              ? isPrimaryUrdu
                ? primaryText
                : secondaryText || undefined
              : undefined,
            transliteration: translitText || undefined,
            audio: recitation.ayahs[index]?.audio,
            page: ayah.page ?? pageNum,
            surahNumber: ayahSurahNum,
            surahName: surahMeta?.englishName ?? ayah.surah?.englishName ?? '',
            surahArabicName: surahMeta?.name ?? ayah.surah?.name ?? '',
            globalNumber: ayah.number,
          };
        });
        if (verses.length > 0) {
          mushafRawPageCacheRef.current.set(cacheKey, verses);
        }
        return verses;
      } catch (error) {
        if (signal?.aborted) throw error;
        const offlinePageVerses = await getMushafPageFromOfflinePacks(
          pageNum,
          settings.reciter,
        ).catch(() => []);
        if (offlinePageVerses.length > 0) {
          mushafRawPageCacheRef.current.set(cacheKey, offlinePageVerses);
          return offlinePageVerses;
        }
        throw error;
      }
    },
    [
      settings.reciter,
      settings.showDualTranslation,
      settings.showTransliteration,
      settings.translation,
      surahs,
    ],
  );

  useEffect(() => {
    if (settings.viewMode !== 'mushaf' || catalogLoading) return;
    const controller = new AbortController();

    async function loadMushafSheet() {
      const showDual = settings.showDualTranslation ?? true;
      const showTranslit = settings.showTransliteration ?? true;
      const secondaryTranslation = showDual
        ? settings.translation.startsWith('ur.')
          ? 'en.sahih'
          : 'ur.jalandhry'
        : '';
      const startKey = `${mushafPageNumber}|${settings.translation}|${secondaryTranslation}|${showTranslit ? 'tr' : 'notr'}|${settings.reciter}`;
      const hasImmediateStart = mushafRawPageCacheRef.current.has(startKey);
      if (!hasImmediateStart) {
        setMushafPageLoading(true);
      }
      setMushafPageError('');

      try {
        const firstPageVerses = await loadSingleMushafPage(mushafPageNumber, controller.signal);
        const combinedVerses = [...firstPageVerses];
        let endPage = mushafPageNumber;

        // Guarantee at least 10 ayahs per full Mushaf sheet whenever subsequent pages exist
        while (combinedVerses.length < MIN_MUSHAF_VISIBLE_AYAHS && endPage < TOTAL_MUSHAF_PAGES) {
          if (controller.signal.aborted) return;
          endPage += 1;
          const nextPageVerses = await loadSingleMushafPage(endPage, controller.signal);
          combinedVerses.push(...nextPageVerses);
        }

        if (controller.signal.aborted) return;

        setMushafPage({
          page: mushafPageNumber,
          endPage,
          translation: settings.translation,
          reciter: settings.reciter,
          dualTranslation: showDual,
          verses: combinedVerses,
        });

        const selectedSurah = currentSurahRef.current;
        const pageContainsSelectedSurah = combinedVerses.some(
          (v) => v.surahNumber === selectedSurah,
        );
        if (pageContainsSelectedSurah) {
          pendingSurahJump.current = false;
        } else if (!pendingSurahJump.current) {
          const pageFirstSurah = combinedVerses[0]?.surahNumber;
          if (pageFirstSurah && pageFirstSurah !== selectedSurah) {
            updateSetting('surah', pageFirstSurah);
          }
        }

        // Background-prefetch the next page so page flips on recitation completion are instantaneous
        if (endPage < TOTAL_MUSHAF_PAGES) {
          void loadSingleMushafPage(endPage + 1, controller.signal).catch(() => {});
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn('Could not load the selected Mushaf page:', error);
        setMushafPageError(
          error instanceof Error ? error.message : 'Could not load this Mushaf page.',
        );
      } finally {
        if (!controller.signal.aborted) setMushafPageLoading(false);
      }
    }

    void loadMushafSheet();
    return () => controller.abort();
  }, [
    catalogLoading,
    loadSingleMushafPage,
    mushafPageNumber,
    settings.reciter,
    settings.showDualTranslation,
    settings.showTransliteration,
    settings.translation,
    settings.viewMode,
    updateSetting,
  ]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = settings.playbackRate;
  }, [activeAudio, settings.playbackRate]);

  useEffect(() => {
    if (!activeAudio || !shouldPlay || !audioRef.current) {
      setMediaPlaybackState('paused');
      return;
    }

    startBackgroundAudioKeepAlive();

    void audioRef.current
      .play()
      .then(() => {
        setMediaPlaybackState('playing');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.warn('Quran recitation could not be played:', error);
        setShouldPlay(false);
        setMediaPlaybackState('none');
        if (typeof navigator !== 'undefined' && !navigator.onLine && !activeAudio.startsWith('blob:')) {
          setAudioError('Offline audio for this Surah is not downloaded yet. Open Offline Packages to download.');
        } else {
          setAudioError('Audio could not be played. Check your connection and try again.');
        }
      });

    const surahInfo = surahs.find((s) => s.number === activeSurah) || visibleChapter?.surah;
    const reciterInfo = reciters.find((r) => r.identifier === settings.reciter);
    updateMediaMetadata({
      title: `${surahInfo ? surahInfo.englishName : 'Surah'} · Ayah ${activeAyah}`,
      artist: reciterInfo ? reciterInfo.name : 'Noble Reciter',
      album: `Qur'an al-Kareem · Surah ${activeSurah}`,
      artwork: [
        { src: '/app-icons/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/app-icons/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    });
  }, [
    activeAudio,
    activeAyah,
    activeSurah,
    reciters,
    settings.reciter,
    shouldPlay,
    surahs,
    visibleChapter?.surah,
  ]);

  useEffect(() => {
    if (!settingsOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    document.body.style.overflow = 'hidden';
    settingsCloseButtonRef.current?.focus();
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (!shouldPlay || activeAyah === null) return;
    const frame = requestAnimationFrame(() => {
      if (activeSurah === null) return;
      const el = document.querySelector<HTMLElement>(
        `[data-ayah-key="${activeSurah}:${activeAyah}"]`,
      );
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < 88 || rect.bottom > window.innerHeight - 140) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeAyah, activeSurah, mushafPage?.page, shouldPlay]);

  useEffect(() => {
    if (
      !shouldPlay ||
      activeAyah === null ||
      activeSurah === null ||
      activeWordIndex === null
    ) {
      return;
    }
    const word = document.querySelector<HTMLElement>(
      `[data-word-key="${activeSurah}:${activeAyah}:${activeWordIndex}"]`,
    );
    if (!word) return;
    const bounds = word.getBoundingClientRect();
    if (bounds.top < 96 || bounds.bottom > window.innerHeight - 160) {
      word.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }
  }, [activeAyah, activeSurah, activeWordIndex, shouldPlay]);

  useEffect(() => {
    setPlaybackTime(0);
    setPlaybackDuration(0);
    activeWordIndexRef.current = null;
    setActiveWordIndex(null);
  }, [activeAudio]);

  useEffect(() => {
    if (
      jumpToAyah === null ||
      !visibleChapter ||
      visibleChapter.surah?.number !== jumpToAyah.surah
    ) {
      return;
    }
    document
      .getElementById(`quran-ayah-${jumpToAyah.ayah}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setJumpToAyah(null);
  }, [jumpToAyah, visibleChapter]);

  const recordRead = useCallback((location: QuranLocation) => {
    setProgress((current) => {
      const date = localDateKey();
      const verseKey = `${location.surah}:${location.ayah}`;
      const todaysVerses = current.dailyVerses[date] ?? [];
      const lastRead = current.lastRead;
      if (
        lastRead?.surah === location.surah &&
        lastRead.ayah === location.ayah &&
        todaysVerses.includes(verseKey)
      ) {
        return current;
      }

      const dailyVerses = { ...current.dailyVerses };
      dailyVerses[date] = todaysVerses.includes(verseKey)
        ? todaysVerses
        : [...todaysVerses, verseKey];
      const retainedDates = Object.keys(dailyVerses).sort().slice(-30);
      return {
        lastRead: location,
        dailyVerses: Object.fromEntries(
          retainedDates.map((key) => [key, dailyVerses[key]]),
        ),
      };
    });
  }, []);

  useEffect(() => {
    if (!visibleChapter || chapterLoading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const ayah = Number(current?.target.getAttribute('data-ayah'));
        const surah = Number(current?.target.getAttribute('data-surah'));
        if (current && Number.isInteger(ayah)) {
          recordRead({
            surah: Number.isInteger(surah)
              ? surah
              : (visibleChapter.surah?.number ?? settings.surah),
            ayah,
          });
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.25, 0.5] },
    );
    document.querySelectorAll<HTMLElement>('[data-ayah]').forEach((element) => {
      observer.observe(element);
    });
    return () => observer.disconnect();
  }, [chapterLoading, mushafPage?.page, recordRead, visibleChapter]);

  const languageOptions = useMemo(
    () => languages.filter((language) => /^[a-z]{2,3}$/i.test(language)),
    [languages],
  );

  const revokeActiveBlobUrl = useCallback(() => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveBlobUrl();
    };
  }, [revokeActiveBlobUrl]);

  const stopPlayback = useCallback(() => {
    playRequestIdRef.current += 1;
    audioRef.current?.pause();
    stopBackgroundAudioKeepAlive();
    revokeActiveBlobUrl();
    setMediaPlaybackState('none');
    setActiveAudio('');
    setActiveAyah(null);
    setActiveSurah(null);
    setShouldPlay(false);
    setContinuousSurah(false);
    setPendingPagePlayback(false);
  }, [revokeActiveBlobUrl]);

  const playVerse = useCallback((
    verse: QuranVerse,
    continuous = settings.playbackMode === 'surah' || settings.autoPlayNext || settings.viewMode === 'mushaf',
  ) => {
    if (!verse.audio) {
      setAudioError('Audio is not available for this verse.');
      return;
    }
    const verseSurah = verse.surahNumber ?? settings.surah;
    if (activeAyah === verse.number && activeSurah === verseSurah && shouldPlay) {
      audioRef.current?.pause();
      setShouldPlay(false);
      return;
    }
    if (activeAyah !== verse.number || activeSurah !== verseSurah) {
      setCurrentAyahRepeat(1);
    }
    setAudioError('');
    setActiveAyah(verse.number);
    setActiveSurah(verseSurah);

    const requestId = ++playRequestIdRef.current;
    const audioSrc = verse.audio;
    // Prefer local CacheStorage copy first, fall back cleanly to network stream
    void getCachedAudioBlobUrl(audioSrc).then((cachedBlobUrl) => {
      if (playRequestIdRef.current !== requestId) {
        if (cachedBlobUrl) URL.revokeObjectURL(cachedBlobUrl);
        return;
      }
      revokeActiveBlobUrl();
      if (cachedBlobUrl) {
        activeBlobUrlRef.current = cachedBlobUrl;
      }
      setActiveAudio(cachedBlobUrl || audioSrc);
      setShouldPlay(true);
      setContinuousSurah(continuous);
      recordRead({ surah: verseSurah, ayah: verse.number });
    });
  }, [activeAyah, activeSurah, recordRead, revokeActiveBlobUrl, settings.autoPlayNext, settings.playbackMode, settings.surah, settings.viewMode, shouldPlay]);

  useEffect(() => {
    if (settings.viewMode !== 'mushaf' || !pendingPagePlayback || mushafPageLoading) return;
    if (mushafPageError) {
      setPendingPagePlayback(false);
      setShouldPlay(false);
      setContinuousSurah(false);
      return;
    }
    if (
      !mushafPage ||
      mushafPage.page !== mushafPageNumber ||
      mushafPage.translation !== settings.translation ||
      mushafPage.reciter !== settings.reciter
    ) {
      return;
    }
    const nextVerse =
      mushafPage.verses.find(
        (verse) =>
          verse.surahNumber === activeSurah &&
          verse.number > (activeAyah ?? 0),
      ) ?? mushafPage.verses[0];
    setPendingPagePlayback(false);
    if (nextVerse) {
      playVerse(nextVerse, true);
      const rect = mushafContainerRef.current?.getBoundingClientRect();
      if (rect && rect.top < 0) {
        mushafContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      setShouldPlay(false);
      setContinuousSurah(false);
    }
  }, [
    activeAyah,
    activeSurah,
    mushafPage,
    mushafPageError,
    mushafPageLoading,
    mushafPageNumber,
    pendingPagePlayback,
    playVerse,
    settings.reciter,
    settings.translation,
    settings.viewMode,
  ]);

  const playFullSurah = () => {
    const firstVerse = visibleChapter?.verses[0];
    if (firstVerse) playVerse(firstVerse, true);
  };

  const playMushafPage = () => {
    const firstVerse = mushafPage?.verses[0];
    if (!firstVerse) return;
    const isPlayingFirstOrSheet =
      shouldPlay &&
      Boolean(
        mushafPage?.verses.some(
          (v) => v.surahNumber === activeSurah && v.number === activeAyah,
        ),
      );
    if (isPlayingFirstOrSheet) {
      audioRef.current?.pause();
      setShouldPlay(false);
      return;
    }
    playVerse(firstVerse, true);
  };

  // Fetch real Quran.com word-level timestamps for the active surah & reciter
  useEffect(() => {
    const targetSurah = activeSurah ?? settings.surah;
    const key = `${targetSurah}:${settings.reciter}`;
    if (segmentsCache[key] || isOfflineNetwork) return;
    const controller = new AbortController();
    fetchQuran<{ segments?: Record<number, NormalizedWordSegment[]> }>(
      `resource=segments&number=${targetSurah}&reciter=${encodeURIComponent(settings.reciter)}`,
      controller.signal,
    )
      .then((res) => {
        if (res?.segments) {
          setSegmentsCache((prev) => ({ ...prev, [key]: res.segments! }));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [activeSurah, isOfflineNetwork, segmentsCache, settings.reciter, settings.surah]);

  // Pre-fetch WBW alignment words when an ayah begins playing so segments map cleanly across scripts
  useEffect(() => {
    if (!shouldPlay || activeAyah === null || activeSurah === null) return;
    const key = `${activeSurah}:${activeAyah}`;
    if (wbwVerseCache[key]) return;
    fetchVerseWords(activeSurah, activeAyah)
      .then((words) => {
        if (words.length > 0) {
          setWbwVerseCache((prev) => ({ ...prev, [key]: words }));
        }
      })
      .catch(() => {});
  }, [activeAyah, activeSurah, shouldPlay, wbwVerseCache]);

  const updatePlaybackPosition = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaybackTime(audio.currentTime);
    if (Number.isFinite(audio.duration)) {
      setPlaybackDuration(audio.duration);
      updateMediaPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate,
        position: audio.currentTime,
      });
    }

    const verse = playbackVerses.find(
      (item) => item.number === activeAyah && item.surahNumber === activeSurah,
    );
    if (!verse || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const words = tokenizeArabicWords(verse.arabic);
    const segKey = `${verse.surahNumber ?? settings.surah}:${settings.reciter}`;
    const verseSegments = segmentsCache[segKey]?.[verse.number];
    const wbwKey = `${verse.surahNumber ?? settings.surah}:${verse.number}`;
    const nextIdx = computeSyncedWordIndex({
      currentTimeSec: audio.currentTime,
      durationSec: audio.duration,
      playbackRate: audio.playbackRate || settings.playbackRate,
      arabicWords: words,
      segments: verseSegments,
      wbwWords: wbwVerseCache[wbwKey],
    });
    if (activeWordIndexRef.current !== nextIdx) {
      activeWordIndexRef.current = nextIdx;
      setActiveWordIndex(nextIdx);
    }
  }, [
    activeAyah,
    activeSurah,
    playbackVerses,
    segmentsCache,
    settings.playbackRate,
    settings.reciter,
    settings.surah,
    wbwVerseCache,
  ]);

  useEffect(() => {
    if (!activeAudio) return;
    registerMediaActionHandlers({
      onPlay: () => {
        audioRef.current
          ?.play()
          .then(() => {
            setShouldPlay(true);
            setMediaPlaybackState('playing');
          })
          .catch(console.warn);
      },
      onPause: () => {
        audioRef.current?.pause();
        setShouldPlay(false);
        setMediaPlaybackState('paused');
      },
      onNext: () => {
        if (playbackVerseIndex >= 0 && playbackVerseIndex < playbackVerses.length - 1) {
          playVerse(playbackVerses[playbackVerseIndex + 1], true);
        }
      },
      onPrevious: () => {
        if (playbackVerseIndex > 0) {
          playVerse(playbackVerses[playbackVerseIndex - 1], true);
        }
      },
      onSeekTo: (details) => {
        if (audioRef.current && Number.isFinite(details.seekTime)) {
          audioRef.current.currentTime = details.seekTime;
        }
      },
      onSeekBackward: (offset = 10) => {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - offset);
        }
      },
      onSeekForward: (offset = 10) => {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.min(
            audioRef.current.duration || 0,
            audioRef.current.currentTime + offset,
          );
        }
      },
      onStop: stopPlayback,
    });
  }, [activeAudio, playbackVerseIndex, playbackVerses, playVerse, stopPlayback]);

  useEffect(() => {
    if (!shouldPlay) return;
    let frame = 0;
    let lastUpdate = 0;
    const update = (timestamp: number) => {
      if (timestamp - lastUpdate >= 24) {
        updatePlaybackPosition();
        lastUpdate = timestamp;
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [shouldPlay, updatePlaybackPosition]);

  const seekPlayback = (time: number) => {
    if (!audioRef.current || !Number.isFinite(time)) return;
    audioRef.current.currentTime = time;
    updatePlaybackPosition();
  };

  const playAdjacentVerse = (direction: -1 | 1) => {
    const currentIndex = playbackVerses.findIndex(
      (verse) => verse.number === activeAyah && verse.surahNumber === activeSurah,
    );
    const nextVerse = playbackVerses[currentIndex + direction];
    if (nextVerse) {
      playVerse(
        nextVerse,
        continuousSurah || settings.playbackMode === 'surah' || settings.autoPlayNext || settings.viewMode === 'mushaf',
      );
    }
  };

  const handleAudioEnded = useCallback(() => {
    // 1. Range Looping
    if (rangeLoopActive && activeAyah !== null) {
      if (activeAyah < rangeEndAyah) {
        const nextAyahNumber = activeAyah + 1;
        const nextVerse = playbackVerses.find(
          (v) => (v.surahNumber ?? settings.surah) === activeSurah && v.number === nextAyahNumber,
        );
        if (nextVerse) {
          playVerse(nextVerse, true);
          return;
        }
      } else {
        // Reached end of range
        if (rangeLoopTarget === -1 || currentRangeLoop < rangeLoopTarget) {
          setCurrentRangeLoop((c) => c + 1);
          const startVerse = playbackVerses.find(
            (v) => (v.surahNumber ?? settings.surah) === activeSurah && v.number === rangeStartAyah,
          );
          if (startVerse) {
            playVerse(startVerse, true);
            return;
          }
        } else {
          // Finished range loop target
          setShouldPlay(false);
          setContinuousSurah(false);
          updatePlaybackPosition();
          return;
        }
      }
    }

    // 2. Single Ayah repeat (N times or infinite)
    if (
      (settings.repeatVerse || repeatCountTarget > 1 || repeatCountTarget === -1) &&
      audioRef.current
    ) {
      const isInfinite = settings.repeatVerse || repeatCountTarget === -1;
      if (isInfinite || currentAyahRepeat < repeatCountTarget) {
        if (!isInfinite) {
          setCurrentAyahRepeat((c) => c + 1);
        }
        audioRef.current.currentTime = 0;
        void audioRef.current.play().catch((error: unknown) => {
          console.error('Quran verse repeat could not be played:', error);
          setShouldPlay(false);
          setAudioError('Audio could not be replayed. Check your connection and try again.');
        });
        return;
      } else {
        setCurrentAyahRepeat(1);
      }
    }

    // 3. Normal progression
    const index = playbackVerses.findIndex(
      (verse) => verse.number === activeAyah && verse.surahNumber === activeSurah,
    );
    const candidateNextVerse = playbackVerses[index + 1];
    const nextVerse =
      settings.viewMode === 'mushaf'
        ? candidateNextVerse
        : candidateNextVerse?.surahNumber === activeSurah
          ? candidateNextVerse
          : undefined;
    const currentSheetEnd =
      settings.viewMode === 'mushaf'
        ? (mushafPage?.endPage ?? mushafPageNumber)
        : mushafPageNumber;
    if ((continuousSurah || settings.autoPlayNext) && nextVerse) {
      setCurrentAyahRepeat(1);
      playVerse(nextVerse, continuousSurah);
    } else if (
      settings.viewMode === 'mushaf' &&
      (continuousSurah || settings.autoPlayNext) &&
      currentSheetEnd < TOTAL_MUSHAF_PAGES
    ) {
      setCurrentAyahRepeat(1);
      setPendingPagePlayback(true);
      setPageFlipDirection('next');
      setMushafPageNumber(Math.min(TOTAL_MUSHAF_PAGES, currentSheetEnd + 1));
    } else {
      setShouldPlay(false);
      setContinuousSurah(false);
      updatePlaybackPosition();
    }
  }, [
    activeAyah,
    activeSurah,
    continuousSurah,
    currentAyahRepeat,
    currentRangeLoop,
    mushafPage?.endPage,
    mushafPageNumber,
    playbackVerses,
    playVerse,
    rangeEndAyah,
    rangeLoopActive,
    rangeLoopTarget,
    rangeStartAyah,
    repeatCountTarget,
    settings.autoPlayNext,
    settings.repeatVerse,
    settings.surah,
    settings.viewMode,
    updatePlaybackPosition,
  ]);

  const isVerseRevealed = useCallback(
    (surahNum: number, ayahNum: number) => {
      if (!hifzMode) return true;
      return Boolean(revealedVerses[`${surahNum}:${ayahNum}`]);
    },
    [hifzMode, revealedVerses],
  );

  const toggleRevealVerse = useCallback(
    (surahNum: number, ayahNum: number) => {
      setRevealedVerses((prev) => {
        const key = `${surahNum}:${ayahNum}`;
        return { ...prev, [key]: !prev[key] };
      });
    },
    [],
  );

  const revealAllVerses = useCallback(() => {
    if (!visibleChapter) return;
    const update: Record<string, boolean> = {};
    visibleChapter.verses.forEach((v) => {
      update[`${settings.surah}:${v.number}`] = true;
    });
    setRevealedVerses((prev) => ({ ...prev, ...update }));
  }, [settings.surah, visibleChapter]);

  const hideAllVerses = useCallback(() => {
    if (!visibleChapter) return;
    const update: Record<string, boolean> = {};
    visibleChapter.verses.forEach((v) => {
      update[`${settings.surah}:${v.number}`] = false;
    });
    setRevealedVerses((prev) => ({ ...prev, ...update }));
  }, [settings.surah, visibleChapter]);

  const revealNextAyah = useCallback(() => {
    if (!visibleChapter) return;
    const firstUnrevealed = visibleChapter.verses.find(
      (v) => !revealedVerses[`${settings.surah}:${v.number}`],
    );
    if (firstUnrevealed) {
      setRevealedVerses((prev) => ({
        ...prev,
        [`${settings.surah}:${firstUnrevealed.number}`]: true,
      }));
      const elem = document.getElementById(`quran-ayah-${firstUnrevealed.number}`);
      elem?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [revealedVerses, settings.surah, visibleChapter]);

  const handleWordClick = useCallback(
    async (
      surahNum: number,
      ayahNum: number,
      wordIndex: number,
      displayWords: string[],
      fallbackText: string,
    ) => {
      setWordModalLocation({ surah: surahNum, ayah: ayahNum });
      const cacheKey = `${surahNum}:${ayahNum}`;
      let words = wbwVerseCache[cacheKey];
      if (!words) {
        words = await fetchVerseWords(surahNum, ayahNum);
        if (words && words.length > 0) {
          setWbwVerseCache((prev) => ({ ...prev, [cacheKey]: words }));
        }
      }
      if (words && words.length > 0) {
        const { word: matched } = alignDisplayWordToWbw(displayWords, wordIndex, words);
        if (matched) {
          setSelectedWord(matched);
          return;
        }
      }
      setSelectedWord({
        id: wordIndex,
        position: wordIndex + 1,
        text: fallbackText,
        charType: 'word',
        translation: 'Tap audio to listen',
      });
    },
    [wbwVerseCache],
  );

  const startRangeLoop = useCallback(
    (start: number, end: number, loopTarget: number) => {
      setRangeLoopActive(true);
      setRangeStartAyah(start);
      setRangeEndAyah(end);
      setRangeLoopTarget(loopTarget);
      setCurrentRangeLoop(1);

      const startVerse = playbackVerses.find(
        (v) => (v.surahNumber ?? settings.surah) === settings.surah && v.number === start,
      );
      if (startVerse) {
        playVerse(startVerse, true);
      }
    },
    [playbackVerses, playVerse, settings.surah],
  );

  const stopRangeLoop = useCallback(() => {
    setRangeLoopActive(false);
  }, []);

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };
  const todayVerseCount = progress.dailyVerses[localDateKey()]?.length ?? 0;
  const goalProgress = Math.min(100, (todayVerseCount / dailyGoal) * 100);
  const lastReadSurah = progress.lastRead
    ? surahs.find((surah) => surah.number === progress.lastRead?.surah)
    : undefined;
  const currentSurah = surahs.find((item) => item.number === settings.surah);

  const toggleBookmark = (location: QuranLocation) => {
    setBookmarks((current) => {
      const exists = current.some(
        (item) => item.surah === location.surah && item.ayah === location.ayah,
      );
      return exists
        ? current.filter(
            (item) => item.surah !== location.surah || item.ayah !== location.ayah,
          )
        : [
            ...current,
            { ...location, createdAt: new Date().toISOString() },
          ];
    });
  };

  const saveBookmark = (ayah: number) =>
    toggleBookmark({ surah: settings.surah, ayah });

  const turnMushafPage = useCallback(
    (direction: -1 | 1) => {
      const sheetEnd = mushafPage?.endPage ?? mushafPageNumber;
      const target =
        direction > 0
          ? Math.min(TOTAL_MUSHAF_PAGES, sheetEnd + 1)
          : Math.max(1, mushafPageNumber - 1);
      if (target === mushafPageNumber || target < 1 || target > TOTAL_MUSHAF_PAGES) return;
      pendingSurahJump.current = false;
      setPageFlipDirection(direction > 0 ? 'next' : 'previous');
      setPendingPagePlayback(false);
      setMushafPageNumber(target);
      const rect = mushafContainerRef.current?.getBoundingClientRect();
      if (rect && rect.top < 0) {
        mushafContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [mushafPage?.endPage, mushafPageNumber],
  );

  const goToMushafPage = useCallback(
    (page: number) => {
      const target = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, Math.round(page)));
      if (target === mushafPageNumber || Number.isNaN(target)) return;
      pendingSurahJump.current = false;
      setPageFlipDirection(target > mushafPageNumber ? 'next' : 'previous');
      setPendingPagePlayback(false);
      setMushafPageNumber(target);
    },
    [mushafPageNumber],
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;
    const deltaTime = Date.now() - touchStartTime.current;

    touchStartX.current = null;
    touchStartY.current = null;

    // Detect fast, deliberate horizontal swipe (> 40px horizontal, predominantly horizontal, < 750ms)
    if (
      deltaTime < 750 &&
      Math.abs(deltaX) > 40 &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.2
    ) {
      if (deltaX < 0) {
        // Swiped Left -> Advance to next page (1 -> 2)
        if (mushafPageNumber < TOTAL_MUSHAF_PAGES) {
          turnMushafPage(1);
        }
      } else {
        // Swiped Right -> Return to previous page (2 -> 1)
        if (mushafPageNumber > 1) {
          turnMushafPage(-1);
        }
      }
    }
  };

  useEffect(() => {
    if (settings.viewMode !== 'mushaf') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        turnMushafPage(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        turnMushafPage(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.viewMode, turnMushafPage]);

  const selectViewMode = (viewMode: QuranSettings['viewMode']) => {
    if (viewMode === 'mushaf') {
      const targetPage = visibleChapter?.verses[0]?.page ?? getSurahStartPage(settings.surah);
      setMushafPageNumber(targetPage);
      setPageFlipDirection('next');
    }
    updateSetting('viewMode', viewMode);
  };

  const jumpToSurah = useCallback(
    (surahNumber: number) => {
      const clamped = Math.min(114, Math.max(1, surahNumber));
      pendingSurahJump.current = true;
      stopPlayback();
      updateSetting('surah', clamped);
      const startPage = getSurahStartPage(clamped);
      setPageFlipDirection(startPage >= mushafPageNumberRef.current ? 'next' : 'previous');
      setMushafPageNumber(startPage);
    },
    [stopPlayback, updateSetting],
  );

  const openLocation = (location: QuranLocation) => {
    if (location.surah !== settings.surah) {
      jumpToSurah(location.surah);
    } else if (settings.viewMode === 'mushaf') {
      setMushafPageNumber(getSurahStartPage(location.surah));
    }
    setJumpToAyah(location);
  };

  const moveSurah = (direction: -1 | 1) => {
    const next = Math.min(114, Math.max(1, settings.surah + direction));
    jumpToSurah(next);
  };

  const handleCloseOfflineModal = useCallback(() => {
    setOfflineModalOpen(false);
  }, []);

  const handleSurahSelectFromOffline = useCallback(
    (surahNumber: number) => {
      jumpToSurah(surahNumber);
    },
    [jumpToSurah],
  );

  const selectClass =
    'min-h-11 w-full rounded-[14px] border border-hairline bg-page text-ink px-3.5 text-sm outline-none focus:border-cobalt';
  const surahQueryTrimmed = surahIndexQuery.trim();
  const jumpMatch = surahQueryTrimmed.match(/^(\d{1,3}):(\d{1,3})$/);

  return (
    <div suppressHydrationWarning className="min-h-screen bg-page text-ink">
      <AppShell
        active="quran"
        dark={dark}
        onToggleDark={() => setDark((value) => !value)}
      >
        <main className="z-content-wrap py-5 pb-12 sm:py-7 space-y-4">
          {/* Top Page Header matching 06-quran mockup */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none truncate">
                {currentSurah?.englishName ?? 'Qur’ān'}
              </h1>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-ink-2" suppressHydrationWarning>
                Juz’ {settings.viewMode === 'mushaf' ? currentJuz : getJuzForPage(visibleChapter?.verses[0]?.page ?? 1)} ·{' '}
                {mounted && progress.lastRead && lastReadSurah
                  ? `Continue from ${lastReadSurah.englishName}, verse ${progress.lastRead.ayah}`
                  : 'Read, listen, and tap any word for meaning'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (settings.viewMode === 'reader' && typeof window !== 'undefined' && window.innerWidth >= 1024) {
                    setSurahIndexOpen(true);
                    document.getElementById('surah-index-search')?.focus();
                  } else {
                    setSurahIndexOpen((prev) => !prev);
                  }
                }}
                aria-expanded={surahIndexOpen}
                aria-controls="surah-index-panel"
                data-testid="toggle-surah-index-btn"
                title="Browse Sūrah Index"
                className={`z-pill h-9 px-3.5 text-xs ${
                  surahIndexOpen ? 'z-pill-primary lg:z-pill-ghost' : 'z-pill-ghost'
                }`}
              >
                <List className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sūrahs</span>
              </button>

              {OFFLINE_QURAN_ENABLED && (
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(true)}
                  data-testid="quran-offline-header-btn"
                  className={`z-pill h-9 px-3.5 text-xs ${
                    isCurrentOffline
                      ? 'bg-cobalt-soft border-cobalt/35 text-cobalt'
                      : 'z-pill-ghost'
                  }`}
                  title={isCurrentOffline ? 'Surah available offline (Text + Audio)' : 'Download Surahs & Audio offline'}
                  aria-label="Offline Quran Packages"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Offline</span>
                  {isCurrentOffline && <KhatamStar state="qibla" size={12} />}
                </button>
              )}

              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                className="z-pill z-pill-primary h-9 px-4 text-xs"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Track reading</span>
              </button>

              {mounted && progress.lastRead && (
                <button
                  type="button"
                  onClick={() => {
                    if (progress.lastRead) openLocation(progress.lastRead);
                  }}
                  className="hidden sm:inline-flex z-pill z-pill-ghost h-9 px-3.5 text-xs"
                >
                  Continue
                </button>
              )}

              <button
                type="button"
                ref={settingsButtonRef}
                onClick={() => setSettingsOpen(true)}
                aria-label="Open Quran settings"
                title="Quran settings"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-tile text-ink-2 hover:text-cobalt hover:border-cobalt shrink-0 cursor-pointer transition-colors"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {isOfflineNetwork && (
            <div role="status" className="flex items-center gap-2 rounded-[16px] border border-saffron/45 bg-saffron-soft px-4 py-2.5 text-xs font-medium text-ink">
              <WifiOff className="h-4 w-4 shrink-0 text-on-saffron" aria-hidden="true" />
              <span>Offline mode. Downloaded sūrahs and audio play from device storage.</span>
            </div>
          )}

          {catalogError && (
            <div role="alert" className="rounded-[16px] border border-garnet/35 bg-garnet-soft p-4 text-sm text-garnet">
              {catalogError}
            </div>
          )}

          {/* ── Two-Column Zellige Reader Workspace (Full width by default in Muṣḥaf view) ── */}
          <div
            className={`grid grid-cols-1 gap-4 items-start ${
              settings.viewMode === 'mushaf' && !surahIndexOpen
                ? 'lg:grid-cols-1'
                : 'lg:grid-cols-[276px_minmax(0,1fr)]'
            }`}
          >
            {/* Left Sūrah / Juz’ / Saved Index Column */}
            <aside
              id="surah-index-panel"
              aria-label="Qur’ān index"
              className={`z-tile p-4 space-y-3 lg:sticky lg:top-6 ${
                surahIndexOpen
                  ? 'block'
                  : settings.viewMode === 'mushaf'
                    ? 'hidden'
                    : 'hidden lg:block'
              }`}
            >
              <div className="relative">
                <input
                  id="surah-index-search"
                  type="search"
                  value={surahIndexQuery}
                  onChange={(e) => setSurahIndexQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && jumpMatch) {
                      const s = Math.min(114, Math.max(1, Number(jumpMatch[1])));
                      const a = Math.max(1, Number(jumpMatch[2]));
                      openLocation({ surah: s, ayah: a });
                      setSurahIndexOpen(false);
                    }
                  }}
                  placeholder="Sūrah or verse (e.g. 18:45)"
                  aria-label="Filter Surah index"
                  className="h-10 w-full rounded-[12px] border border-hairline bg-page px-3.5 text-[13px] text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
                />
                {jumpMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      const s = Math.min(114, Math.max(1, Number(jumpMatch[1])));
                      const a = Math.max(1, Number(jumpMatch[2]));
                      openLocation({ surah: s, ayah: a });
                      setSurahIndexOpen(false);
                    }}
                    className="mt-2 w-full z-pill z-pill-primary h-8 text-[12px] justify-center"
                  >
                    Jump to Sūrah {jumpMatch[1]}, verse {jumpMatch[2]}
                  </button>
                )}
              </div>

              <div className="z-seg w-full grid grid-cols-3" role="group" aria-label="Index sections">
                <button
                  type="button"
                  aria-pressed={indexTab === 'surah'}
                  onClick={() => setIndexTab('surah')}
                  className="!px-2 !py-1.5 text-[12px]"
                >
                  Sūrah
                </button>
                <button
                  type="button"
                  aria-pressed={indexTab === 'juz'}
                  onClick={() => setIndexTab('juz')}
                  className="!px-2 !py-1.5 text-[12px]"
                >
                  Juz’
                </button>
                <button
                  type="button"
                  aria-pressed={indexTab === 'saved'}
                  onClick={() => setIndexTab('saved')}
                  className="!px-2 !py-1.5 text-[12px]"
                >
                  Saved
                </button>
              </div>

              <div className="max-h-[34rem] overflow-y-auto overscroll-contain divide-y divide-hairline pr-0.5">
                {indexTab === 'surah' &&
                  surahs
                    .filter((s) => {
                      const q = surahQueryTrimmed.toLowerCase();
                      if (!q || jumpMatch) return true;
                      return (
                        String(s.number).includes(q) ||
                        s.englishName.toLowerCase().includes(q) ||
                        s.name.includes(surahQueryTrimmed)
                      );
                    })
                    .map((surah) => {
                      const isSelected = settings.surah === surah.number;
                      const isDownloaded = downloadedSurahs.has(surah.number);
                      return (
                        <button
                          key={surah.number}
                          type="button"
                          data-testid={`surah-index-item-${surah.number}`}
                          onClick={() => {
                            jumpToSurah(surah.number);
                            setSurahIndexOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2.5 rounded-[12px] text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-cobalt-soft text-cobalt'
                              : 'hover:bg-page text-ink'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <KhatamStar state={isSelected ? 'prayed' : 'later'} size={24}>
                              {surah.number}
                            </KhatamStar>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold leading-tight">
                                {surah.englishName}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-3 tabular-nums">
                                <span>{surah.numberOfAyahs} verses</span>
                                {isDownloaded && (
                                  <span
                                    data-testid={`surah-index-badge-${surah.number}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-1.5 py-0 text-[10px] font-semibold text-mint-ink"
                                  >
                                    Offline
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="font-quran text-[17px] text-ink-2 shrink-0" dir="rtl" lang="ar">
                            {surah.name.replace(/^سُورَةُ\s*/u, '')}
                          </span>
                        </button>
                      );
                    })}

                {indexTab === 'juz' &&
                  JUZ_START_LOCATIONS.map((entry) => {
                    const meta = surahs.find((s) => s.number === entry.surah);
                    return (
                      <button
                        key={entry.juz}
                        type="button"
                        onClick={() => {
                          if (settings.viewMode === 'mushaf') {
                            pendingSurahJump.current = true;
                            stopPlayback();
                            updateSetting('surah', entry.surah);
                            setMushafPageNumber(JUZ_START_PAGES[entry.juz - 1] ?? getSurahStartPage(entry.surah));
                          } else {
                            openLocation({ surah: entry.surah, ayah: entry.ayah });
                          }
                          setSurahIndexOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-[12px] text-left hover:bg-page text-ink cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <KhatamStar state="later" size={24}>{entry.juz}</KhatamStar>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold">Juz’ {entry.juz}</div>
                            <div className="text-[11px] text-ink-3 truncate">
                              {meta?.englishName ?? `Sūrah ${entry.surah}`} · Verse {entry.ayah}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                {indexTab === 'saved' &&
                  (bookmarks.length === 0 ? (
                    <div className="py-8 text-center space-y-1.5 px-2">
                      <Bookmark className="mx-auto h-5 w-5 text-ink-3" aria-hidden="true" />
                      <p className="text-[13px] font-semibold text-ink">No saved verses yet</p>
                      <p className="text-[12px] text-ink-2">Bookmark any verse while reading.</p>
                    </div>
                  ) : (
                    bookmarks.map((item) => {
                      const sMeta = surahs.find((s) => s.number === item.surah);
                      return (
                        <div
                          key={`${item.surah}:${item.ayah}`}
                          className="flex items-center justify-between gap-2 px-2.5 py-2.5 hover:bg-page rounded-[12px]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              openLocation(item);
                              setSurahIndexOpen(false);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-[13px] font-semibold text-ink truncate">
                              {sMeta?.englishName ?? `Sūrah ${item.surah}`}
                            </div>
                            <div className="text-[11px] text-ink-3">Verse {item.ayah}</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(item)}
                            aria-label={`Remove bookmark ${item.surah}:${item.ayah}`}
                            className="grid h-7 w-7 place-items-center rounded-full text-ink-3 hover:text-garnet cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })
                  ))}
              </div>
            </aside>

            {/* Right Main Reader Column */}
            <section className="min-w-0 space-y-4" aria-label="Quran reader">
              {/* Compact Reader Controls + Goal Bar */}
              <div className="z-tile p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1 rounded-[14px] border border-hairline bg-page p-1" role="group" aria-label="Quran reading view">
                    <button
                      type="button"
                      aria-pressed={settings.viewMode === 'reader'}
                      className={`min-h-9 rounded-[10px] px-3.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        settings.viewMode === 'reader'
                          ? 'bg-cobalt text-on-cobalt'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                      onClick={() => selectViewMode('reader')}
                    >
                      <BookOpenText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Verse reader</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={settings.viewMode === 'mushaf'}
                      className={`min-h-9 rounded-[10px] px-3.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        settings.viewMode === 'mushaf'
                          ? 'bg-cobalt text-on-cobalt'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                      onClick={() => selectViewMode('mushaf')}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Muṣḥaf pages</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !hifzMode;
                        setHifzMode(next);
                        if (next) hideAllVerses();
                      }}
                      className={`z-pill h-9 px-3.5 text-xs ${
                        hifzMode ? 'z-pill-primary' : 'z-pill-ghost'
                      }`}
                      title="Toggle Hifz Mode to veil upcoming verses"
                    >
                      {hifzMode ? <EyeOff className="h-3.5 w-3.5 shrink-0" /> : <Eye className="h-3.5 w-3.5 shrink-0" />}
                      <span>Hifz mode</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRepeatModalOpen(true)}
                      className={`z-pill h-9 px-3.5 text-xs ${
                        rangeLoopActive || repeatCountTarget > 1 || repeatCountTarget === -1
                          ? 'z-pill-primary'
                          : 'z-pill-ghost'
                      }`}
                      title="Configure Ayah repeat and range looping"
                    >
                      <Repeat2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {rangeLoopActive
                          ? `Loop ${rangeStartAyah}–${rangeEndAyah}`
                          : repeatCountTarget > 1
                            ? `Repeat ${repeatCountTarget}×`
                            : repeatCountTarget === -1
                              ? 'Repeat ∞'
                              : 'Loop'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label="Previous surah"
                      className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink hover:border-cobalt cursor-pointer disabled:opacity-40"
                      onClick={() => moveSurah(-1)}
                      disabled={settings.surah <= 1}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next surah"
                      className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink hover:border-cobalt cursor-pointer disabled:opacity-40"
                      onClick={() => moveSurah(1)}
                      disabled={settings.surah >= 114}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Daily Progress Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline text-xs">
                  <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                    <span className="font-semibold text-ink whitespace-nowrap">Today’s goal</span>
                    <div
                      suppressHydrationWarning
                      className="z-bar flex-1 max-w-xs"
                      role="progressbar"
                      aria-label="Daily verse goal progress"
                      aria-valuemin={0}
                      aria-valuemax={dailyGoal}
                      aria-valuenow={mounted ? Math.min(todayVerseCount, dailyGoal) : 0}
                    >
                      <span suppressHydrationWarning style={{ width: `${mounted ? goalProgress : 0}%` }} />
                    </div>
                    <span className="text-ink-2 tabular-nums whitespace-nowrap" suppressHydrationWarning>
                      {mounted ? `${todayVerseCount}/${dailyGoal}` : `0/${dailyGoal}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTrackerOpen(true)}
                      className="text-xs font-semibold text-cobalt hover:underline cursor-pointer"
                    >
                      + Log verses
                    </button>
                    <span className="text-ink-3">·</span>
                    <Link href="/insights" className="text-xs font-semibold text-cobalt hover:underline no-underline">
                      Insights
                    </Link>
                  </div>
                </div>
              </div>

              {hifzMode && (
                <div className="rounded-[18px] border border-cobalt/30 bg-cobalt-soft p-4 text-xs text-ink flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-ink">Hifz Memorization Active</p>
                    <p className="text-ink-2">Verses are veiled. Recite from memory, then tap to verify.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={revealNextAyah} className="z-pill z-pill-primary h-8 px-3 text-xs">
                      Reveal Next
                    </button>
                    <button type="button" onClick={revealAllVerses} className="z-pill z-pill-ghost h-8 px-3 text-xs">
                      Reveal All
                    </button>
                    <button type="button" onClick={hideAllVerses} className="z-pill z-pill-ghost h-8 px-3 text-xs">
                      Hide All
                    </button>
                    <button type="button" onClick={() => setHifzMode(false)} className="z-pill z-pill-ghost h-8 px-3 text-xs">
                      Exit
                    </button>
                  </div>
                </div>
              )}

              {/* Muṣḥaf Mode Controls */}
              {settings.viewMode === 'mushaf' && (
                <div
                  className="z-tile p-3 sm:px-4 sm:py-3 space-y-2.5"
                  aria-label={`Mushaf page navigation, page ${mushafPageNumber} of ${TOTAL_MUSHAF_PAGES}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-ink">
                        Muṣḥaf · Juz’ {currentJuz}
                      </span>
                      <label className="inline-flex items-center">
                        <span className="sr-only">Select Surah in Mushaf</span>
                        <select
                          aria-label="Select Surah in Mushaf"
                          data-testid="mushaf-surah-select"
                          value={settings.surah}
                          onChange={(e) => jumpToSurah(Number(e.target.value))}
                          className="h-8 max-w-[220px] rounded-[10px] border border-hairline bg-page px-2.5 text-xs font-semibold text-ink outline-none focus:border-cobalt cursor-pointer"
                        >
                          {surahs.map((s) => (
                            <option className="bg-tile text-ink" key={s.number} value={s.number}>
                              {s.number}. {s.englishName}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      {mushafPage && mushafPage.verses.length > 0 && (
                        <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-semibold text-cobalt tabular-nums">
                          {mushafPage.verses.length} āyāt visible
                        </span>
                      )}
                      <span className="text-ink-2 tabular-nums">
                        {mushafPage && mushafPage.endPage > mushafPage.page
                          ? `Pages ${mushafPage.page}–${mushafPage.endPage} of ${TOTAL_MUSHAF_PAGES}`
                          : `Page ${mushafPageNumber} of ${TOTAL_MUSHAF_PAGES}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                      <button
                        type="button"
                        aria-label="Previous Mushaf page"
                        onClick={() => turnMushafPage(-1)}
                        disabled={mushafPageNumber <= 1}
                        className="z-pill z-pill-ghost h-9 px-3 text-xs disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Prev</span>
                      </button>

                      <div className="flex-1 max-w-xs flex items-center gap-2">
                        <input
                          className="h-8 w-16 rounded-[10px] border border-hairline bg-page text-center text-xs font-bold tabular-nums text-ink outline-none focus:border-cobalt"
                          type="number"
                          min={1}
                          max={TOTAL_MUSHAF_PAGES}
                          value={mushafPageNumber}
                          aria-label="Mushaf page number"
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isInteger(val) && val >= 1 && val <= TOTAL_MUSHAF_PAGES) {
                              goToMushafPage(val);
                            }
                          }}
                        />
                        <input
                          type="range"
                          min={1}
                          max={TOTAL_MUSHAF_PAGES}
                          value={mushafPageNumber}
                          aria-label="Quran page scrubber"
                          onChange={(e) => goToMushafPage(Number(e.target.value))}
                          className="w-full cursor-pointer accent-cobalt"
                        />
                      </div>

                      <button
                        type="button"
                        aria-label="Next Mushaf page"
                        onClick={() => turnMushafPage(1)}
                        disabled={(mushafPage?.endPage ?? mushafPageNumber) >= TOTAL_MUSHAF_PAGES}
                        className="z-pill z-pill-ghost h-9 px-3 text-xs disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="mushaf-continuous-toggle"
                        aria-pressed={settings.playbackMode === 'surah'}
                        onClick={() => {
                          const nextMode = settings.playbackMode === 'surah' ? 'verse' : 'surah';
                          updateSetting('playbackMode', nextMode);
                          updateSetting('autoPlayNext', nextMode === 'surah');
                          if (nextMode === 'surah') setContinuousSurah(true);
                        }}
                        title="Continuous recitation across ayahs and Mushaf pages"
                        className={`z-pill h-9 px-3 text-xs ${
                          settings.playbackMode === 'surah' ? 'bg-cobalt-soft border-cobalt/35 text-cobalt' : 'z-pill-ghost'
                        }`}
                      >
                        <Repeat2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Continuous</span>
                      </button>

                      <button
                        type="button"
                        onClick={playMushafPage}
                        disabled={!mushafPage?.verses.length}
                        data-testid="mushaf-recite-page-btn"
                        className="z-pill z-pill-primary h-9 px-4 text-xs disabled:opacity-40"
                      >
                        {shouldPlay &&
                        mushafPage?.verses.some(
                          (v) => v.surahNumber === activeSurah && v.number === activeAyah,
                        ) ? (
                          <>
                            <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Pause page</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Recite page</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="z-bar">
                    <span style={{ width: `${((mushafPage?.endPage ?? mushafPageNumber) / TOTAL_MUSHAF_PAGES) * 100}%` }} />
                  </div>
                </div>
              )}

              {/* Muṣḥaf Page Reader (Continuous Script Sheet showing >=10 Āyāt cleanly + smooth flip) */}
              {settings.viewMode === 'mushaf' && (
                <section
                  ref={mushafContainerRef}
                  className="z-tile min-h-[420px] p-4 sm:p-5 touch-pan-y overflow-hidden"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  aria-label={`Mushaf page ${mushafPageNumber}`}
                >
                  {mushafPageLoading && !mushafPage && (
                    <div className="mb-6" role="status">
                      <MushafPageSkeleton />
                    </div>
                  )}
                  {mushafPageError && (
                    <div className="rounded-[16px] border border-garnet/35 bg-garnet-soft px-5 py-6 text-center text-sm text-garnet" role="alert">
                      {mushafPageError}
                    </div>
                  )}
                  {!mushafPageError &&
                    mushafPage &&
                    mushafPage.verses.length > 0 && (
                      <div
                        className={`space-y-5 transition-opacity duration-200 ${
                          mushafPageLoading || mushafPage.page !== mushafPageNumber
                            ? 'opacity-65'
                            : 'opacity-100'
                        }`}
                      >
                        <article
                          key={`${mushafPage.page}-${pageFlipDirection}`}
                          className={`mx-auto max-w-4xl space-y-3 ${
                            pageFlipDirection === 'next' ? 'z-mushaf-flip-next' : 'z-mushaf-flip-prev'
                          }`}
                        >
                          <div className="flex items-center justify-between border-b border-hairline pb-2 text-xs font-semibold text-ink-3">
                            <span>{mushafPage.verses[0]?.surahName ?? 'Al-Qur’ān'}</span>
                            <span className="text-cobalt">
                              Juz’ {currentJuz} ·{' '}
                              {mushafPage.endPage > mushafPage.page
                                ? `Pages ${mushafPage.page}–${mushafPage.endPage}`
                                : `Page ${mushafPage.page}`}
                            </span>
                            <span className="font-quran text-base text-ink" dir="rtl" lang="ar">
                              {mushafPage.verses[0]?.surahArabicName ?? 'القرآن الكريم'}
                            </span>
                          </div>

                          <div className="divide-y divide-hairline">
                            {mushafPage.verses.map((verse, idx) => {
                              const surahNumber = verse.surahNumber ?? settings.surah;
                              const prevVerse = idx > 0 ? mushafPage.verses[idx - 1] : null;
                              const pageChanged =
                                prevVerse?.page && verse.page && prevVerse.page !== verse.page;
                              const isActiveAyah = activeSurah === surahNumber && activeAyah === verse.number;
                              const arabicWords = tokenizeArabicWords(verse.arabic);
                              const startsSurah = verse.number === 1;
                              const showBismillah = startsSurah && surahNumber !== 1 && surahNumber !== 9;
                              const sName =
                                surahs.find((item) => item.number === surahNumber)?.name ??
                                verse.surahArabicName ??
                                '';
                              const showUrdu = (settings.showDualTranslation ?? true) && Boolean(verse.translationUrdu);
                              const isVeiled = hifzMode && !isVerseRevealed(surahNumber, verse.number);
                              return (
                                <div key={`${surahNumber}:${verse.number}`} className="py-5 first:pt-2 last:pb-2 space-y-3">
                                  {pageChanged && (
                                    <div
                                      className="my-1.5 border-t border-dashed border-hairline pt-2 text-center font-sans text-[10px] font-medium text-ink-3"
                                      dir="ltr"
                                    >
                                      Page {verse.page}
                                    </div>
                                  )}
                                  {startsSurah && (
                                    <div className="my-2 rounded-[14px] z-pattern-cobalt px-3 py-1.5 text-center">
                                      <div className="mx-auto inline-block rounded-[10px] bg-cobalt-deep px-4 py-1 text-white">
                                        <h3 className="font-quran text-lg sm:text-xl font-normal leading-tight" lang="ar">
                                          {sName}
                                        </h3>
                                      </div>
                                    </div>
                                  )}
                                  {showBismillah && (
                                    <div className="my-1 text-center font-quran text-lg text-ink" dir="rtl" lang="ar">
                                      بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                                    </div>
                                  )}

                                  <div
                                    className={`scroll-my-[40vh] rounded-[14px] px-3.5 py-3 transition-colors space-y-3 ${
                                      isActiveAyah ? 'bg-cobalt-soft/55 ring-1 ring-cobalt/35' : ''
                                    }`}
                                    data-ayah-key={`${surahNumber}:${verse.number}`}
                                    data-ayah={verse.number}
                                    data-surah={surahNumber}
                                    aria-current={isActiveAyah ? 'true' : undefined}
                                  >
                                    {isVeiled ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleRevealVerse(surahNumber, verse.number)}
                                        className="inline-flex items-center gap-1 rounded-[10px] border border-dashed border-cobalt/40 bg-cobalt-soft px-3 py-1 font-sans text-xs font-semibold text-cobalt cursor-pointer"
                                      >
                                        <Eye className="h-3.5 w-3.5 shrink-0" />
                                        <span>Ayah {surahNumber}:{verse.number} · Tap to reveal</span>
                                      </button>
                                    ) : (
                                      <>
                                        <div className="flex items-start justify-between gap-3">
                                          <button
                                            type="button"
                                            onClick={() => playVerse(verse, true)}
                                            aria-label={`Play ${verse.surahName ?? 'surah'} verse ${verse.number}`}
                                            className={`mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums cursor-pointer ${
                                              isActiveAyah
                                                ? 'bg-cobalt text-on-cobalt'
                                                : 'bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-on-cobalt'
                                            }`}
                                          >
                                            {surahNumber}:{verse.number}
                                          </button>
                                          <p
                                            className="flex-1 font-quran text-right leading-[2.45] text-ink [overflow-wrap:anywhere]"
                                            dir="rtl"
                                            lang="ar"
                                            style={{ fontSize: `${settings.arabicFontSize}px` }}
                                          >
                                            {arabicWords.map((word, wordIndex) => (
                                              <span
                                                key={`${surahNumber}:${verse.number}:${wordIndex}`}
                                                data-word-index={wordIndex}
                                                data-word-key={`${surahNumber}:${verse.number}:${wordIndex}`}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  void handleWordClick(surahNumber, verse.number, wordIndex, arabicWords, word);
                                                }}
                                                title="Tap for root meaning & pronunciation"
                                                className={`inline-block cursor-pointer rounded-[6px] px-0.5 hover:bg-cobalt-soft ${
                                                  isActiveAyah && activeWordIndex === wordIndex && activeAudio
                                                    ? 'bg-saffron text-on-saffron'
                                                    : ''
                                                }`}
                                              >
                                                {word}{' '}
                                              </span>
                                            ))}
                                            <span className="font-display text-[0.6em] text-cobalt mx-1">
                                              ۝{verse.number}
                                            </span>
                                          </p>
                                        </div>

                                        {(settings.showTransliteration ?? true) && verse.transliteration && (
                                          <p
                                            data-testid={`mushaf-translit-${surahNumber}-${verse.number}`}
                                            className="pt-0.5 italic leading-[1.85] text-cobalt"
                                            dir="ltr"
                                            style={{ fontSize: `${translitFontSize}px` }}
                                          >
                                            {verse.transliteration}
                                          </p>
                                        )}

                                        {settings.showTranslation && (
                                          <div className="space-y-2">
                                            <p
                                              data-testid={`mushaf-translation-en-${surahNumber}-${verse.number}`}
                                              className="leading-[1.8] text-ink-2"
                                              dir="ltr"
                                              lang={settings.translation.startsWith('ur.') ? 'en' : settings.language}
                                              style={{ fontSize: `${translationFontSize}px` }}
                                            >
                                              {verse.translation || 'Translation unavailable.'}
                                            </p>
                                            {showUrdu && (
                                              <p
                                                data-testid={`mushaf-translation-ur-${surahNumber}-${verse.number}`}
                                                className="border-t border-hairline/60 pt-2 font-quran text-right leading-[2.2] text-ink-2"
                                                dir="rtl"
                                                lang="ur"
                                                style={{ fontSize: `${urduFontSize}px` }}
                                              >
                                                {verse.translationUrdu}
                                              </p>
                                            )}
                                          </div>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </article>
                      </div>
                    )}
                </section>
              )}

              {/* Verse Reader Card matching 06-quran mockup */}
              {settings.viewMode === 'reader' && (
                <div className="z-tile p-5 sm:p-7 space-y-6">
                  {visibleChapter && (
                    <>
                      {/* Tiled Zellige Sūrah Banner */}
                      <div className="rounded-[18px] z-pattern-cobalt p-4 sm:p-5 text-center">
                        <div className="mx-auto inline-block rounded-[14px] bg-cobalt-deep px-6 py-2 text-white">
                          <h2 className="font-quran text-2xl sm:text-3xl font-normal leading-[1.55] text-white" dir="rtl" lang="ar">
                            {visibleChapter.surah?.name ?? ''}
                          </h2>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-lg font-bold text-ink">
                              {visibleChapter.surah?.englishName ?? ''} · {visibleChapter.surah?.englishNameTranslation ?? ''}
                            </span>
                            {OFFLINE_QURAN_ENABLED && isCurrentOffline && (
                              <span
                                data-testid="active-surah-offline-badge"
                                className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-semibold text-mint-ink"
                              >
                                <KhatamStar state="qibla" size={11} />
                                <span>Offline Ready</span>
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-3">
                            Sūrah {visibleChapter.surah?.number ?? settings.surah} · {visibleChapter.surah?.revelationType ?? ''} · {visibleChapter.surah?.numberOfAyahs ?? ''} verses
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={playFullSurah}
                          className="z-pill z-pill-primary h-10 px-5 text-xs shrink-0 self-start sm:self-auto"
                        >
                          {continuousSurah && shouldPlay ? (
                            <>
                              <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Playing full sūrah</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Play full sūrah</span>
                            </>
                          )}
                        </button>
                      </div>

                      {settings.surah !== 1 && settings.surah !== 9 && !chapterLoading && (
                        <div className="flex items-center justify-center gap-4 py-1 text-center">
                          <span className="h-px flex-1 max-w-20 bg-hairline" aria-hidden="true" />
                          <p className="font-quran text-2xl sm:text-[28px] text-ink" dir="rtl" lang="ar">
                            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                          </p>
                          <span className="h-px flex-1 max-w-20 bg-hairline" aria-hidden="true" />
                        </div>
                      )}
                    </>
                  )}

                  {chapterLoading && (
                    <div role="status">
                      <AyahReaderSkeleton count={5} />
                    </div>
                  )}

                  {chapterError && (
                    <div role="status" className="rounded-[16px] border border-garnet/35 bg-garnet-soft p-4 text-sm text-garnet">
                      {chapterError}
                    </div>
                  )}

                  {visibleChapter && !chapterLoading && (
                    <div className="divide-y divide-hairline">
                      {visibleChapter.verses.map((verse) => {
                        const isBookmarked = bookmarks.some(
                          (item) => item.surah === settings.surah && item.ayah === verse.number,
                        );
                        const isPlaying = activeAyah === verse.number && shouldPlay;
                        const isActiveAyah =
                          activeSurah === (verse.surahNumber ?? settings.surah) &&
                          activeAyah === verse.number &&
                          Boolean(activeAudio);
                        const arabicWords = tokenizeArabicWords(verse.arabic);
                        const isVeiled = hifzMode && !isVerseRevealed(settings.surah, verse.number);

                        if (isVeiled) {
                          return (
                            <article
                              id={`quran-ayah-${verse.number}`}
                              data-ayah={verse.number}
                              data-surah={settings.surah}
                              data-ayah-key={`${settings.surah}:${verse.number}`}
                              key={verse.number}
                              className="py-5 space-y-3"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <KhatamStar state="later" size={30}>{verse.number}</KhatamStar>
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-cobalt">
                                  Hifz Recite · Veiled
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleRevealVerse(settings.surah, verse.number)}
                                className="w-full rounded-[16px] border border-dashed border-cobalt/40 bg-page p-6 text-center hover:bg-cobalt-soft transition-colors cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-2 z-pill z-pill-primary h-9 px-4 text-xs">
                                  <Eye className="h-3.5 w-3.5 shrink-0" />
                                  <span>Ayah {verse.number} Hidden · Tap to Reveal</span>
                                </span>
                              </button>
                            </article>
                          );
                        }

                        return (
                          <article
                            id={`quran-ayah-${verse.number}`}
                            data-ayah={verse.number}
                            data-surah={settings.surah}
                            data-ayah-key={`${settings.surah}:${verse.number}`}
                            key={verse.number}
                            aria-current={isActiveAyah ? 'true' : undefined}
                            className={`py-6 first:pt-2 last:pb-2 rounded-[14px] transition-colors ${
                              isActiveAyah ? 'bg-cobalt-soft/45 px-4 -mx-4' : ''
                            }`}
                          >
                            <div className="mb-4 flex items-center justify-between gap-3">
                              <KhatamStar state={isActiveAyah ? 'next' : isBookmarked ? 'prayed' : 'later'} size={30}>
                                {verse.number}
                              </KhatamStar>

                              <div className="flex items-center gap-2">
                                {hifzMode && (
                                  <button
                                    type="button"
                                    onClick={() => toggleRevealVerse(settings.surah, verse.number)}
                                    className="z-pill z-pill-ghost h-8 px-3 text-xs"
                                    title="Hide verse again"
                                  >
                                    <EyeOff className="h-3.5 w-3.5 shrink-0" />
                                    <span>Hide</span>
                                  </button>
                                )}
                                {verse.audio && (
                                  <button
                                    type="button"
                                    onClick={() => playVerse(verse)}
                                    className={`z-pill h-8 px-3.5 text-xs ${
                                      isPlaying ? 'z-pill-primary' : 'z-pill-ghost'
                                    }`}
                                    aria-label={`${isPlaying ? 'Pause' : 'Play'} verse ${verse.number}`}
                                  >
                                    {isPlaying ? (
                                      <>
                                        <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>Pause</span>
                                      </>
                                    ) : (
                                      <>
                                        <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>Listen</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => saveBookmark(verse.number)}
                                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}
                                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}
                                  className={`grid h-8 w-8 place-items-center rounded-full border cursor-pointer transition-colors ${
                                    isBookmarked
                                      ? 'border-saffron bg-saffron text-on-saffron'
                                      : 'border-hairline bg-page text-ink-2 hover:text-cobalt'
                                  }`}
                                >
                                  <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            <p
                              className="scroll-mt-6 [overflow-wrap:anywhere] font-quran text-right leading-[2.25] text-ink"
                              dir="rtl"
                              lang="ar"
                              style={{ fontSize: `${settings.arabicFontSize}px` }}
                            >
                              {arabicWords.map((word, index) => (
                                <span
                                  key={`${verse.number}-${index}`}
                                  data-word-key={`${settings.surah}:${verse.number}:${index}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleWordClick(settings.surah, verse.number, index, arabicWords, word);
                                  }}
                                  title="Tap for root meaning & pronunciation"
                                  className={`cursor-pointer rounded-[6px] px-1 hover:bg-cobalt-soft ${
                                    isActiveAyah && activeWordIndex === index && activeAudio
                                      ? 'bg-saffron text-on-saffron'
                                      : ''
                                  }`}
                                >
                                  {word}
                                  {index < arabicWords.length - 1 ? ' ' : ''}
                                </span>
                              ))}{' '}
                              <span className="font-display text-sm text-cobalt">
                                ﴿{verse.number}﴾
                              </span>
                            </p>

                            {(settings.showTransliteration ?? true) && verse.transliteration && (
                              <p
                                data-testid={`reader-translit-${settings.surah}-${verse.number}`}
                                className="mt-3 italic leading-relaxed text-cobalt"
                                style={{ fontSize: `${translitFontSize}px` }}
                              >
                                {verse.transliteration}
                              </p>
                            )}

                            {settings.showTranslation && (
                              <div className="mt-4 space-y-2.5">
                                <p
                                  data-testid={`reader-translation-en-${settings.surah}-${verse.number}`}
                                  className="leading-relaxed text-ink-2"
                                  style={{ fontSize: `${translationFontSize}px` }}
                                >
                                  <span className="font-semibold text-ink mr-1.5 tabular-nums">{verse.number}.</span>
                                  {verse.translation || 'No translation is available for this verse.'}
                                </p>
                                {(settings.showDualTranslation ?? true) && verse.translationUrdu && (
                                  <p
                                    data-testid={`reader-translation-ur-${settings.surah}-${verse.number}`}
                                    className="font-quran text-right leading-[1.95] text-ink-2 border-t border-hairline/70 pt-2"
                                    dir="rtl"
                                    lang="ur"
                                    style={{ fontSize: `${urduFontSize}px` }}
                                  >
                                    {verse.translationUrdu}
                                  </p>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <QuranTrackerModal
                dark={dark}
                isOpen={trackerOpen}
                onClose={() => setTrackerOpen(false)}
                initialSurahNumber={settings.surah}
              />

              {settingsOpen && (
                <div
                  className="fixed inset-0 z-[60] flex items-end bg-[var(--cobalt-deep)]/45 min-[900px]:items-stretch min-[900px]:justify-end"
                  onClick={(event) => {
                    if (event.target === event.currentTarget) setSettingsOpen(false);
                  }}
                >
                  <aside
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="quran-settings-title"
                    className="max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] border border-hairline bg-tile text-ink p-5 shadow-dialog min-[900px]:h-full min-[900px]:max-h-none min-[900px]:w-[26rem] min-[900px]:rounded-none min-[900px]:rounded-l-[22px]"
                  >
                    <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-5 flex items-center justify-between border-b border-hairline bg-tile px-5 py-4">
                      <div>
                        <h2 id="quran-settings-title" className="font-display text-base font-bold text-ink">
                          Reader settings
                        </h2>
                        <p className="mt-0.5 text-xs text-ink-2">Personalize reading and recitation</p>
                      </div>
                      <button
                        type="button"
                        ref={settingsCloseButtonRef}
                        aria-label="Close Quran settings"
                        onClick={() => setSettingsOpen(false)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-ink cursor-pointer"
                      >
                        ×
                      </button>
                    </div>

                    <section className="mb-5 rounded-[16px] border border-hairline bg-page p-4">
                      <label className="block text-xs font-semibold text-ink">
                        Daily verse goal
                        <span className="mt-1 block text-[11px] font-normal text-ink-2">
                          Choose how many verses you want to read each day.
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={dailyGoal}
                          aria-label="Daily verse goal"
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            if (Number.isInteger(value) && value >= 1 && value <= 500) {
                              setDailyGoal(value);
                            }
                          }}
                          className={`${selectClass} mt-2`}
                        />
                      </label>
                    </section>

                    <section aria-label="Saved Quran bookmarks" className="mb-5">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-ink">Bookmarks</h2>
                        <span className="text-xs text-ink-3 tabular-nums">{bookmarks.length}</span>
                      </div>
                      {bookmarks.length === 0 ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-2">
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> Save a verse to find it here.
                        </p>
                      ) : (
                        <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                          {bookmarks.map((item) => {
                            const sItem = surahs.find((entry) => entry.number === item.surah);
                            return (
                              <li
                                key={`${item.surah}:${item.ayah}`}
                                className="flex items-center gap-2 rounded-[12px] border border-hairline bg-page p-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    openLocation(item);
                                    setSettingsOpen(false);
                                  }}
                                  className="min-h-8 min-w-0 flex-1 text-left text-xs font-semibold text-ink cursor-pointer"
                                >
                                  {sItem?.englishName ?? `Surah ${item.surah}`} · Verse {item.ayah}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(item)}
                                  aria-label={`Remove bookmark for ${sItem?.englishName ?? `Surah ${item.surah}`} verse ${item.ayah}`}
                                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 hover:text-garnet cursor-pointer"
                                >
                                  ×
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>

                    <div className="my-4 border-t border-hairline" />

                    <section className="quran-settings space-y-4" aria-labelledby="quran-preferences-title">
                      <div>
                        <h2 id="quran-preferences-title" className="font-display text-sm font-bold text-ink">
                          Reading preferences
                        </h2>
                        <p className="mt-1 text-xs text-ink-2">
                          Set up your translation, recitation, and display.
                        </p>
                      </div>

                      <label className="block text-xs font-semibold text-ink">
                        Translation language
                        <select
                          className={`${selectClass} mt-1.5`}
                          value={settings.language}
                          onChange={(event) => {
                            updateSetting('language', event.target.value);
                            stopPlayback();
                          }}
                          disabled={catalogLoading || languageOptions.length === 0}
                        >
                          {languageOptions.map((language) => (
                            <option className="bg-tile text-ink" key={language} value={language}>
                              {languageName(language)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Translation
                        <select
                          className={`${selectClass} mt-1.5`}
                          value={settings.translation}
                          onChange={(event) => {
                            updateSetting('translation', event.target.value);
                            stopPlayback();
                          }}
                          disabled={translationsLanguage !== settings.language || translations.length === 0}
                        >
                          {translations.map((edition) => (
                            <option className="bg-tile text-ink" key={edition.identifier} value={edition.identifier}>
                              {labelForEdition(edition)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Reciter
                        <select
                          className={`${selectClass} mt-1.5`}
                          value={settings.reciter}
                          onChange={(event) => {
                            updateSetting('reciter', event.target.value);
                            stopPlayback();
                          }}
                        >
                          {reciters.map((edition) => (
                            <option className="bg-tile text-ink" key={edition.identifier} value={edition.identifier}>
                              {labelForEdition(edition)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Recitation mode
                        <select
                          className={`${selectClass} mt-1.5`}
                          value={settings.playbackMode}
                          onChange={(event) =>
                            updateSetting(
                              'playbackMode',
                              event.target.value === 'surah' ? 'surah' : 'verse',
                            )
                          }
                        >
                          <option className="bg-tile text-ink" value="verse">Single verse</option>
                          <option className="bg-tile text-ink" value="surah">Continuous full surah</option>
                        </select>
                      </label>

                      <label className="flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-3 text-sm text-ink">
                        Repeat current verse
                        <input
                          type="checkbox"
                          checked={settings.repeatVerse}
                          onChange={(event) => updateSetting('repeatVerse', event.target.checked)}
                          className="h-4 w-4 accent-cobalt"
                        />
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Arabic text size
                        <span className="mt-1 flex items-center gap-3 text-xs text-ink-2">
                          <input
                            data-testid="arabic-font-size-slider"
                            type="range"
                            min={24}
                            max={48}
                            step={2}
                            value={settings.arabicFontSize}
                            onChange={(event) => updateSetting('arabicFontSize', Number(event.target.value))}
                            className="w-full accent-cobalt"
                          />
                          {settings.arabicFontSize}px
                        </span>
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Transliteration text size
                        <span className="mt-1 flex items-center gap-3 text-xs text-ink-2">
                          <input
                            data-testid="transliteration-font-size-slider"
                            type="range"
                            min={11}
                            max={22}
                            step={1}
                            value={translitFontSize}
                            onChange={(event) => updateSetting('transliterationFontSize', Number(event.target.value))}
                            className="w-full accent-cobalt"
                          />
                          {translitFontSize}px
                        </span>
                      </label>

                      <label className="block text-xs font-semibold text-ink">
                        Translation text size (English &amp; Urdu)
                        <span className="mt-1 flex items-center gap-3 text-xs text-ink-2">
                          <input
                            data-testid="translation-font-size-slider"
                            type="range"
                            min={12}
                            max={26}
                            step={1}
                            value={translationFontSize}
                            onChange={(event) => updateSetting('translationFontSize', Number(event.target.value))}
                            className="w-full accent-cobalt"
                          />
                          {translationFontSize}px
                        </span>
                      </label>

                      <label className="flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-3 text-sm text-ink">
                        Show translation
                        <input
                          type="checkbox"
                          checked={settings.showTranslation}
                          onChange={(event) => updateSetting('showTranslation', event.target.checked)}
                          className="h-4 w-4 accent-cobalt"
                        />
                      </label>
                      <label className="flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-3 text-sm text-ink">
                        Show English &amp; Urdu together
                        <input
                          type="checkbox"
                          checked={settings.showDualTranslation ?? true}
                          onChange={(event) => updateSetting('showDualTranslation', event.target.checked)}
                          className="h-4 w-4 accent-cobalt"
                        />
                      </label>
                      <label className="flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-3 text-sm text-ink">
                        Show transliteration
                        <input
                          type="checkbox"
                          checked={settings.showTransliteration ?? true}
                          onChange={(event) => updateSetting('showTransliteration', event.target.checked)}
                          className="h-4 w-4 accent-cobalt"
                        />
                      </label>
                      <label className="flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-3 text-sm text-ink">
                        Play next verse
                        <input
                          type="checkbox"
                          checked={settings.autoPlayNext}
                          onChange={(event) => updateSetting('autoPlayNext', event.target.checked)}
                          className="h-4 w-4 accent-cobalt"
                        />
                      </label>

                      {OFFLINE_QURAN_ENABLED && (
                        <div className="border-t border-hairline pt-3 space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold text-ink">Offline Storage</div>
                              <div className="text-[11px] text-ink-2">
                                Download Surahs, Juz &amp; Qāri audio for offline travel.
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSettingsOpen(false);
                                setOfflineModalOpen(true);
                              }}
                              className="z-pill z-pill-primary h-9 px-3.5 text-xs shrink-0"
                            >
                              <Download className="h-3.5 w-3.5 shrink-0" />
                              <span>Manage</span>
                            </button>
                          </div>
                          <Link
                            href="/settings?tab=offline-quran"
                            className="inline-block text-xs font-semibold text-cobalt hover:underline"
                          >
                            Open Full Storage Inspector in Settings →
                          </Link>
                        </div>
                      )}
                    </section>

                    {catalogLoading && <p className="mt-4 text-xs text-ink-2">Loading reciters and translations…</p>}
                    {!catalogError && !catalogLoading && translationsLanguage === settings.language && translations.length === 0 && (
                      <p role="status" className="mt-4 text-xs text-cobalt">
                        No text translations were found for this language.
                      </p>
                    )}
                    <p className="mt-5 border-t border-hairline pt-4 text-xs leading-5 text-ink-3">
                      Quran text, translations, and verse recitations provided by{' '}
                      <a
                        className="underline underline-offset-2 text-cobalt"
                        href="https://alquran.cloud/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        AlQuran Cloud
                      </a>
                      .
                    </p>
                  </aside>
                </div>
              )}
            </section>
          </div>
        </main>
        {activeAudio && activeAyah !== null && (
          <>
          <section
            className="fixed inset-x-3 bottom-[calc(5.2rem+env(safe-area-inset-bottom))] z-[50] grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-[22px] bg-cobalt-deep text-white p-3.5 shadow-dialog min-[900px]:bottom-5 min-[900px]:left-1/2 min-[900px]:right-auto min-[900px]:w-[min(calc(100vw-4rem),58rem)] min-[900px]:-translate-x-1/2 lg:left-[264px] lg:right-6 lg:mx-auto lg:w-auto lg:max-w-[900px] lg:translate-x-0 min-[900px]:grid-cols-[minmax(0,1fr)_auto_auto_minmax(12rem,0.9fr)] min-[900px]:gap-4"
            aria-label="Quran audio player"
          >
            <audio
              className="hidden"
              ref={audioRef}
              preload="metadata"
              src={activeAudio}
              onEnded={handleAudioEnded}
              onTimeUpdate={updatePlaybackPosition}
              onLoadedMetadata={updatePlaybackPosition}
              onDurationChange={updatePlaybackPosition}
              onPlay={() => setShouldPlay(true)}
              onError={() => {
                if (typeof navigator !== 'undefined' && !navigator.onLine && !isCurrentOffline) {
                  setAudioError('You are offline and this Surah is not downloaded yet. Open Offline Packages to download.');
                } else {
                  setAudioError('This recitation could not be loaded. Try another reciter or check your connection.');
                }
              }}
            />
            <div className="col-span-1 grid min-w-0 gap-0.5 min-[900px]:col-span-1">
              <span className="overflow-hidden text-ellipsis whitespace-nowrap text-xs sm:text-sm font-semibold text-white">
                {surahs.find((item) => item.number === activeSurah)?.englishName ?? 'The Noble Qur’ān'}
              </span>
              <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-white/75">
                Verse {activeAyah} · {reciters.find((item) => item.identifier === settings.reciter)?.englishName ?? 'Selected reciter'}
              </span>
            </div>
            <label className="col-span-1 flex items-center justify-self-end gap-1.5 whitespace-nowrap text-[11px] text-white/75 min-[900px]:col-span-1 min-[900px]:justify-self-start">
              <span className="hidden sm:inline">Speed</span>
              <select
                className="min-h-8 rounded-[10px] border border-white/20 bg-cobalt-deep px-2 text-xs text-white"
                aria-label="Playback speed"
                value={settings.playbackRate}
                onChange={(event) => updateSetting('playbackRate', Number(event.target.value))}
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option className="bg-cobalt-deep text-white" key={rate} value={rate}>{rate}×</option>
                ))}
              </select>
            </label>
            <div className="col-span-2 flex items-center justify-center gap-2 min-[900px]:col-span-1 min-[900px]:justify-start">
              <button
                type="button"
                className={`flex h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  settings.repeatVerse || repeatCountTarget > 1 || repeatCountTarget === -1 || rangeLoopActive
                    ? 'bg-saffron text-on-saffron'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
                aria-label="Loop & Repeat options"
                title="Loop & Repeat options"
                onClick={() => setRepeatModalOpen(true)}
              >
                <Repeat2 className="h-4 w-4" aria-hidden="true" />
                {rangeLoopActive ? (
                  <span className="text-[10px] tabular-nums font-mono">
                    {rangeStartAyah}–{rangeEndAyah}
                  </span>
                ) : repeatCountTarget > 1 ? (
                  <span className="text-[10px] tabular-nums font-mono">{repeatCountTarget}×</span>
                ) : repeatCountTarget === -1 || settings.repeatVerse ? (
                  <span className="text-[10px] tabular-nums">∞</span>
                ) : null}
              </button>
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-full text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                aria-label="Previous verse"
                onClick={() => playAdjacentVerse(-1)}
                disabled={playbackVerseIndex <= 0}
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="grid h-10 w-10 place-items-center rounded-full bg-saffron text-on-saffron cursor-pointer"
                aria-label={shouldPlay ? 'Pause recitation' : 'Play recitation'}
                onClick={() => {
                  if (shouldPlay) {
                    audioRef.current?.pause();
                    setShouldPlay(false);
                  } else {
                    setAudioError('');
                    setShouldPlay(true);
                  }
                }}
              >
                {shouldPlay ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-full text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                aria-label="Next verse"
                onClick={() => playAdjacentVerse(1)}
                disabled={playbackVerseIndex < 0 || playbackVerseIndex >= playbackVerses.length - 1}
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-[11px] tabular-nums text-white/75 min-[900px]:col-span-1">
              <span>{formatTime(playbackTime)}</span>
              <input
                className="w-full cursor-pointer accent-saffron disabled:cursor-wait"
                type="range"
                min={0}
                max={playbackDuration || 0}
                step={0.1}
                value={Math.min(playbackTime, playbackDuration || 0)}
                aria-label="Seek recitation"
                disabled={!playbackDuration}
                onChange={(event) => seekPlayback(Number(event.target.value))}
              />
              <span>{formatTime(playbackDuration)}</span>
            </div>
            {audioError && <p role="alert" className="col-span-2 m-0 text-xs text-saffron">{audioError}</p>}
          </section>
          <div aria-hidden="true" className="h-40 min-[900px]:h-24" />
          </>
        )}

        <QuranWordModal
          dark={dark}
          word={selectedWord}
          surahNumber={wordModalLocation?.surah ?? settings.surah}
          ayahNumber={wordModalLocation?.ayah ?? 1}
          onClose={() => {
            setSelectedWord(null);
            setWordModalLocation(null);
          }}
        />

        <QuranLoopModal
          dark={dark}
          isOpen={repeatModalOpen}
          onClose={() => setRepeatModalOpen(false)}
          surahNumber={settings.surah}
          surahName={currentSurah?.englishName ?? 'Surah'}
          totalVerses={currentSurah?.numberOfAyahs ?? visibleChapter?.verses.length ?? 7}
          activeAyah={activeAyah}
          repeatCountTarget={repeatCountTarget}
          onSetRepeatCountTarget={(cnt) => {
            setRepeatCountTarget(cnt);
            updateSetting('repeatVerse', cnt === -1);
          }}
          rangeLoopActive={rangeLoopActive}
          rangeStartAyah={rangeStartAyah}
          rangeEndAyah={rangeEndAyah}
          rangeLoopTarget={rangeLoopTarget}
          onStartRangeLoop={startRangeLoop}
          onStopRangeLoop={stopRangeLoop}
        />

        {OFFLINE_QURAN_ENABLED && (
          <QuranOfflineModal
            isOpen={offlineModalOpen}
            onClose={handleCloseOfflineModal}
            currentSurahNumber={settings.surah}
            currentReciterId={settings.reciter}
            currentTranslationId={settings.translation}
            reciters={reciters}
            onSurahSelect={handleSurahSelectFromOffline}
          />
        )}
      </AppShell>
    </div>
  );
}
