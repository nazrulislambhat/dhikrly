'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronLeft, ChevronRight, Pause, Play, Repeat2, SkipBack, SkipForward } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { List, ListItem } from '@astryxdesign/core/List';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Slider } from '@astryxdesign/core/Slider';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import PageHeader from '@/components/sanctuary/PageHeader';
import surahsData from '@/data/surahs.json';
import AppShell from '@/components/AppShell';
import QuranTrackerModal from '@/components/QuranTrackerModal';
import QuranWordModal from '@/components/QuranWordModal';
import QuranLoopModal from '@/components/QuranLoopModal';
import QuranOfflineModal from '@/components/QuranOfflineModal';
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
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import {
  DEFAULT_QURAN_SETTINGS,
  DEFAULT_QURAN_DAILY_GOAL,
  DEFAULT_RECITERS,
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
import SanctuaryIcon from '@/components/SanctuaryIcon';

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
  translation: string;
  reciter: string;
  verses: QuranVerse[];
}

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

const ARABIC = 'font-[family-name:var(--dhikrly-font-arabic)]';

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
  const [surahIndexQuery, setSurahIndexQuery] = useState('');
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
  const pendingSurahJump = useRef(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);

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
      setSettings((prev) => ({
        ...prev,
        ...saved,
        playbackRate:
          PLAYBACK_RATES.find((rate) => rate === saved.playbackRate) ??
          prev.playbackRate,
        viewMode: saved.viewMode === 'mushaf' ? 'mushaf' : 'reader',
      }));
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
        const includeTranslitParam = settings.showTransliteration ? '&includeTransliteration=true' : '';
        const editions = await fetchQuran<QuranEditionSurah[]>(
          `resource=chapter&number=${settings.surah}&translation=${encodeURIComponent(settings.translation)}&reciter=${encodeURIComponent(settings.reciter)}${includeTranslitParam}`,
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
        if (!arabic || !translated || !recitation) {
          throw new Error('The selected Quran text, translation, or recitation is unavailable.');
        }

        const activeSurah = surahsRef.current.find((item) => item.number === settings.surah);
        if (!activeSurah) throw new Error('This surah is not in the Quran catalogue.');
        const verses = arabic.ayahs.map((ayah, index) => ({
          number: ayah.numberInSurah,
          arabic: ayah.text,
          translation: translated.ayahs[index]?.text ?? '',
          transliteration: translitEdition?.ayahs[index]?.text,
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
          arabicScript: 'indopak',
          verses,
        };
        setChapter(loadedChapter);
        save(QURAN_CACHE_KEY, loadedChapter);
        if (verses[0]?.page) {
          if (settings.viewMode !== 'mushaf' || pendingSurahJump.current) {
            setMushafPageNumber(verses[0].page);
            pendingSurahJump.current = false;
          }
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
    settings.showTransliteration,
    settings.surah,
    settings.translation,
    translationsLanguage,
  ]);

  useEffect(() => {
    if (settings.viewMode !== 'mushaf' || catalogLoading) return;
    const controller = new AbortController();
    setMushafPageLoading(true);
    setMushafPageError('');

    async function loadMushafPage() {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const offlinePageVerses = await getMushafPageFromOfflinePacks(
          mushafPageNumber,
          settings.reciter,
        ).catch(() => []);
        if (offlinePageVerses.length > 0) {
          setMushafPage({
            page: mushafPageNumber,
            translation: settings.translation,
            reciter: settings.reciter,
            verses: offlinePageVerses,
          });
          setMushafPageLoading(false);
          return;
        }
      }

      try {
        const pageData = await fetchQuran<MushafPageResponse>(
          `resource=page&number=${mushafPageNumber}&translation=${encodeURIComponent(settings.translation)}&reciter=${encodeURIComponent(settings.reciter)}`,
          controller.signal,
        );
        const editions = pageData.editions;
        const arabic = editions.find((item) => item.edition.identifier === 'quran-uthmani');
        const translated = editions.find(
          (item) => item.edition.identifier === settings.translation,
        );
        const recitation = editions.find(
          (item) => item.edition.identifier === settings.reciter,
        );
        if (!arabic || !translated || !recitation) {
          throw new Error('The selected Mushaf page, translation, or recitation is unavailable.');
        }
        const indopakByVerse = new Map(
          pageData.indopak.map((ayah) => [ayah.verse_key, ayah.text_indopak]),
        );
        const verses = arabic.ayahs.map((ayah, index) => {
          const ayahSurahNum =
            ayah.surah?.number ??
            (pageData.indopak[index]?.verse_key
              ? Number(pageData.indopak[index].verse_key.split(':')[0])
              : settings.surah);
          const surahMeta =
            surahs.find((s) => s.number === ayahSurahNum) ?? ayah.surah;
          const indopakText =
            indopakByVerse.get(`${ayahSurahNum}:${ayah.numberInSurah}`) ||
            ayah.text;
          return {
            number: ayah.numberInSurah,
            arabic: indopakText,
            translation: translated.ayahs[index]?.text ?? '',
            audio: recitation.ayahs[index]?.audio,
            page: ayah.page ?? mushafPageNumber,
            surahNumber: ayahSurahNum,
            surahName: surahMeta?.englishName ?? ayah.surah?.englishName ?? '',
            surahArabicName: surahMeta?.name ?? ayah.surah?.name ?? '',
            globalNumber: ayah.number,
          };
        });
        setMushafPage({
          page: mushafPageNumber,
          translation: settings.translation,
          reciter: settings.reciter,
          verses,
        });
        const pageFirstSurah = verses[0]?.surahNumber;
        if (pageFirstSurah && pageFirstSurah !== settings.surah) {
          pendingSurahJump.current = false;
          updateSetting('surah', pageFirstSurah);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const offlinePageVerses = await getMushafPageFromOfflinePacks(
          mushafPageNumber,
          settings.reciter,
        ).catch(() => []);
        if (offlinePageVerses.length > 0) {
          setMushafPage({
            page: mushafPageNumber,
            translation: settings.translation,
            reciter: settings.reciter,
            verses: offlinePageVerses,
          });
          setMushafPageError('');
          return;
        }
        console.warn('Could not load the selected Mushaf page:', error);
        setMushafPageError(
          error instanceof Error ? error.message : 'Could not load this Mushaf page.',
        );
      } finally {
        if (!controller.signal.aborted) setMushafPageLoading(false);
      }
    }
    void loadMushafPage();
    return () => controller.abort();
  }, [
    catalogLoading,
    mushafPageNumber,
    settings.reciter,
    settings.translation,
    settings.viewMode,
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
        { src: '/app-icon/dhikrly-app-icon-square-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/app-icon/dhikrly-app-icon-square-512.png', sizes: '512x512', type: 'image/png' },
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
    if (!shouldPlay || activeAyah === null) return;
    const frame = requestAnimationFrame(() => {
      if (activeSurah === null) return;
      document.querySelector<HTMLElement>(
        `[data-ayah-key="${activeSurah}:${activeAyah}"]`,
      )?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

  const updateSetting = useCallback(
    <K extends keyof QuranSettings>(key: K, value: QuranSettings[K]) => {
      setSettings((current) => ({ ...current, [key]: value }));
    },
    [],
  );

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

  const playVerse = useCallback((verse: QuranVerse, continuous = settings.playbackMode === 'surah') => {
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
  }, [activeAyah, activeSurah, recordRead, revokeActiveBlobUrl, settings.playbackMode, settings.surah, shouldPlay]);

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
    const nextVerse = mushafPage.verses.find(
      (verse) =>
        verse.surahNumber === activeSurah &&
        verse.number > (activeAyah ?? 0),
    );
    setPendingPagePlayback(false);
    if (nextVerse) {
      playVerse(nextVerse, true);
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
    const words = verse.arabic.trim().split(/\s+/);
    const weights = words.map((word) =>
      Math.max(1, Array.from(word.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/gu, '')).length),
    );
    const totalWeight = weights.reduce((total, weight) => total + weight, 0);
    const elapsedWeight = (audio.currentTime / audio.duration) * totalWeight;
    let accumulated = 0;
    const wordIndex = weights.findIndex((weight) => {
      accumulated += weight;
      return elapsedWeight < accumulated;
    });
    setActiveWordIndex(wordIndex < 0 ? words.length - 1 : wordIndex);
  }, [activeAyah, activeSurah, playbackVerses]);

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
      if (timestamp - lastUpdate >= 80) {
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
    if (nextVerse) playVerse(nextVerse);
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
      candidateNextVerse?.surahNumber === activeSurah ? candidateNextVerse : undefined;
    if ((continuousSurah || settings.autoPlayNext) && nextVerse) {
      setCurrentAyahRepeat(1);
      playVerse(nextVerse, continuousSurah);
    } else if (
      settings.viewMode === 'mushaf' &&
      (continuousSurah || settings.autoPlayNext) &&
      mushafPageNumber < 604
    ) {
      setCurrentAyahRepeat(1);
      setPendingPagePlayback(true);
      setPageFlipDirection('next');
      setMushafPageNumber((page) => Math.min(604, page + 1));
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
    async (surahNum: number, ayahNum: number, wordIndex: number, fallbackText: string) => {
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
        const matched =
          words.find((w) => w.position === wordIndex + 1) ||
          words[wordIndex] ||
          words[0];
        setSelectedWord(matched);
      } else {
        setSelectedWord({
          id: wordIndex,
          position: wordIndex + 1,
          text: fallbackText,
          charType: 'word',
          translation: 'Tap audio to listen',
        });
      }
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
      const target = mushafPageNumber + direction;
      if (target < 1 || target > TOTAL_MUSHAF_PAGES) return;
      pendingSurahJump.current = false;
      setPageFlipDirection(direction > 0 ? 'next' : 'previous');
      setPendingPagePlayback(false);
      setMushafPageNumber(target);
    },
    [mushafPageNumber],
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
    if (viewMode === 'mushaf' && visibleChapter?.verses[0]?.page) {
      setMushafPageNumber(visibleChapter.verses[0].page);
      setPageFlipDirection('next');
    }
    updateSetting('viewMode', viewMode);
  };

  const openLocation = (location: QuranLocation) => {
    if (location.surah !== settings.surah) {
      pendingSurahJump.current = true;
      stopPlayback();
      updateSetting('surah', location.surah);
    }
    setJumpToAyah(location);
  };

  const moveSurah = (direction: -1 | 1) => {
    const next = Math.min(114, Math.max(1, settings.surah + direction));
    pendingSurahJump.current = true;
    updateSetting('surah', next);
    stopPlayback();
  };

  const handleCloseOfflineModal = useCallback(() => {
    setOfflineModalOpen(false);
  }, []);

  const handleSurahSelectFromOffline = useCallback(
    (surahNumber: number) => {
      pendingSurahJump.current = true;
      updateSetting('surah', surahNumber);
      stopPlayback();
    },
    [stopPlayback, updateSetting],
  );

  const filteredIndex = surahs.filter((s) => {
    const q = surahIndexQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.number).includes(q) ||
      s.englishName.toLowerCase().includes(q) ||
      s.name.includes(surahIndexQuery.trim())
    );
  });

  const loopLabel = rangeLoopActive
    ? `Looping āyāt ${rangeStartAyah} to ${rangeEndAyah}`
    : repeatCountTarget > 1
      ? `Repeat each āyah ${repeatCountTarget} times`
      : repeatCountTarget === -1
        ? 'Repeat each āyah without end'
        : 'Repeat and loop';

  return (
    <AppShell active="quran" dark={dark} onToggleDark={() => setDark((value) => !value)}>
      <VStack gap={5} className="mx-auto w-full max-w-5xl px-5 pb-12 pt-5 md:px-8 md:pt-8">
        <PageHeader
          title={currentSurah?.englishName ?? 'Qurʾān'}
          className="mb-0"
          description={
            <span suppressHydrationWarning>
              {mounted && progress.lastRead && lastReadSurah
                ? `Last read ${lastReadSurah.englishName}, āyah ${progress.lastRead.ayah}`
                : 'Read and listen, with word-by-word meaning and memorisation tools'}
            </span>
          }
        >
          <HStack gap={2} vAlign="center" wrap="wrap">
            {mounted && progress.lastRead && (
              <Button
                label="Continue reading"
                variant="secondary"
                onClick={() => {
                  if (progress.lastRead) openLocation(progress.lastRead);
                }}
              />
            )}
            <Button
              label="Log reading"
              variant="primary"
              icon={<SanctuaryIcon glyph="plus" size={16} />}
              onClick={() => setTrackerOpen(true)}
            />
            {OFFLINE_QURAN_ENABLED && (
              <IconButton
                label={isCurrentOffline ? 'Offline downloads (this surah is saved)' : 'Offline downloads'}
                tooltip={isCurrentOffline ? 'This surah is saved for offline use' : 'Download surahs and audio'}
                data-testid="quran-offline-header-btn"
                icon={<SanctuaryIcon glyph="download" size={16} />}
                onClick={() => setOfflineModalOpen(true)}
              />
            )}
            <IconButton
              label="Reading settings"
              icon={<SanctuaryIcon glyph="settings" size={16} />}
              onClick={() => setSettingsOpen(true)}
            />
          </HStack>
        </PageHeader>

        <Card>
          <VStack gap={3}>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={2} className="text-base">
                  Today&rsquo;s reading
                </Heading>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  <span suppressHydrationWarning>
                    {mounted ? todayVerseCount : 0} of {dailyGoal} āyāt
                  </span>
                </Text>
              </VStack>
              <Button label="See your progress" variant="ghost" size="sm" href="/insights" />
            </HStack>
            <ProgressBar
              label="Daily āyāt goal"
              isLabelHidden
              value={mounted ? Math.min(todayVerseCount, dailyGoal) : 0}
              max={dailyGoal}
            />
          </VStack>
        </Card>

        {isOfflineNetwork && (
          <Banner
            status="info"
            collapsible={false}
            title="You're offline"
            description="Downloaded surahs, translations and saved audio still play."
          />
        )}

        {catalogError && <Banner status="error" collapsible={false} title={catalogError} />}

        <VStack as="section" aria-label="Qurʾān reader" gap={4} className="min-w-0">
          <VStack gap={3}>
            <HStack gap={2} vAlign="end">
              <VStack className="min-w-0 flex-1">
                <Selector
                  label="Surah"
                  isLabelHidden
                  hasSearch
                  searchPlaceholder="Name or number"
                  isDisabled={catalogLoading || surahs.length === 0}
                  value={String(settings.surah)}
                  options={surahs.map((surah) => ({
                    value: String(surah.number),
                    label: `${surah.number}. ${surah.englishName}`,
                    description:
                      OFFLINE_QURAN_ENABLED && downloadedSurahs.has(surah.number)
                        ? `${surah.numberOfAyahs} āyāt, saved offline`
                        : `${surah.numberOfAyahs} āyāt`,
                  }))}
                  onChange={(value) => {
                    pendingSurahJump.current = true;
                    updateSetting('surah', Number(value));
                    stopPlayback();
                  }}
                />
              </VStack>
              {OFFLINE_QURAN_ENABLED && (
                <Button
                  label={surahIndexOpen ? 'Hide index' : 'Index'}
                  variant="secondary"
                  data-testid="toggle-surah-index-btn"
                  onClick={() => setSurahIndexOpen((prev) => !prev)}
                />
              )}
              <IconButton
                label="Previous surah"
                icon={<Icon icon={ChevronLeft} size="sm" className="rtl:-scale-x-100" />}
                isDisabled={settings.surah <= 1}
                onClick={() => moveSurah(-1)}
              />
              <IconButton
                label="Next surah"
                icon={<Icon icon={ChevronRight} size="sm" className="rtl:-scale-x-100" />}
                isDisabled={settings.surah >= 114}
                onClick={() => moveSurah(1)}
              />
            </HStack>

            {OFFLINE_QURAN_ENABLED && surahIndexOpen && (
              <Card>
                <VStack gap={3} id="surah-index-panel">
                  <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                    <VStack className="min-w-48 flex-1">
                      <TextInput
                        label="Filter surahs"
                        isLabelHidden
                        placeholder="Name or number"
                        startIcon="search"
                        value={surahIndexQuery}
                        onChange={setSurahIndexQuery}
                      />
                    </VStack>
                    <Text type="supporting" color="secondary">
                      {downloadedSurahs.size} saved for this reciter
                    </Text>
                  </HStack>
                  <VStack isScrollable className="max-h-80 overscroll-contain">
                    <List hasDividers density="compact" edge="flush">
                      {filteredIndex.map((surah) => {
                        const isDownloaded = downloadedSurahs.has(surah.number);
                        return (
                          <ListItem
                            key={surah.number}
                            data-testid={`surah-index-item-${surah.number}`}
                            isSelected={settings.surah === surah.number}
                            label={`${surah.number}. ${surah.englishName}`}
                            description={`${surah.numberOfAyahs} āyāt, ${surah.revelationType}${
                              isDownloaded ? ', saved offline' : ''
                            }`}
                            endContent={
                              <Text className={`${ARABIC} text-lg`}>
                                <span lang="ar" dir="rtl">
                                  {surah.name}
                                </span>
                              </Text>
                            }
                            onClick={() => {
                              pendingSurahJump.current = true;
                              updateSetting('surah', surah.number);
                              stopPlayback();
                              setSurahIndexOpen(false);
                            }}
                          />
                        );
                      })}
                    </List>
                  </VStack>
                </VStack>
              </Card>
            )}
          </VStack>

          <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
            <SegmentedControl
              label="Reading view"
              value={settings.viewMode}
              onChange={(value) => selectViewMode(value as typeof settings.viewMode)}
            >
              <SegmentedControlItem value="reader" label="Āyah by āyah" />
              <SegmentedControlItem value="mushaf" label="Muṣḥaf pages" />
            </SegmentedControl>
            <HStack gap={2} wrap="wrap">
              <Switch
                label="Hifẓ mode"
                value={hifzMode}
                onChange={(next) => {
                  setHifzMode(next);
                  if (next) hideAllVerses();
                }}
              />
              <Button
                label={loopLabel}
                variant={rangeLoopActive || repeatCountTarget !== 1 ? 'primary' : 'secondary'}
                size="sm"
                icon={<Icon icon={Repeat2} size="sm" />}
                onClick={() => setRepeatModalOpen(true)}
              />
            </HStack>
          </HStack>

          {hifzMode ? (
            <Card variant="muted">
              <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                <VStack gap={0.5}>
                  <Text weight="semibold">Āyāt are hidden</Text>
                  <Text type="supporting" color="secondary">
                    Recite from memory, then tap an āyah to check it.
                  </Text>
                </VStack>
                <HStack gap={2} wrap="wrap">
                  <Button label="Show next āyah" variant="primary" size="sm" onClick={revealNextAyah} />
                  <Button label="Show all" variant="secondary" size="sm" onClick={revealAllVerses} />
                  <Button label="Hide all" variant="secondary" size="sm" onClick={hideAllVerses} />
                </HStack>
              </HStack>
            </Card>
          ) : (
            <Text type="supporting" color="secondary">
              Tap an Arabic word to hear it and see its meaning.
            </Text>
          )}

          {settings.viewMode === 'mushaf' && (
            <Card>
              <VStack gap={3} aria-label={`Muṣḥaf page ${mushafPageNumber} of ${TOTAL_MUSHAF_PAGES}`}>
                <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                  <Text color="secondary">
                    Juzʾ {currentJuz}, {mushafPage?.verses[0]?.surahName ?? currentSurah?.englishName ?? 'Qurʾān'}
                  </Text>
                  <Text color="secondary" hasTabularNumbers>
                    Madinah muṣḥaf, page {mushafPageNumber} of {TOTAL_MUSHAF_PAGES}
                  </Text>
                </HStack>
                <HStack gap={3} vAlign="center">
                  <IconButton
                    label="Previous page"
                    tooltip="Previous page (Left arrow)"
                    icon={<Icon icon={ChevronLeft} size="sm" />}
                    isDisabled={mushafPageLoading || mushafPageNumber <= 1}
                    onClick={() => turnMushafPage(-1)}
                  />
                  <VStack className="min-w-0 flex-1">
                    <Slider
                      label="Muṣḥaf page"
                      isLabelHidden
                      min={1}
                      max={TOTAL_MUSHAF_PAGES}
                      value={mushafPageNumber}
                      valueDisplay="tooltip"
                      isDisabled={mushafPageLoading}
                      onChange={(value: number) => goToMushafPage(value)}
                    />
                  </VStack>
                  <NumberInput
                    label="Page"
                    isLabelHidden
                    width={88}
                    min={1}
                    max={TOTAL_MUSHAF_PAGES}
                    isIntegerOnly
                    isDisabled={mushafPageLoading}
                    value={mushafPageNumber}
                    onChange={(value) => {
                      if (Number.isInteger(value) && value >= 1 && value <= TOTAL_MUSHAF_PAGES) goToMushafPage(value);
                    }}
                  />
                  <IconButton
                    label="Next page"
                    tooltip="Next page (Right arrow)"
                    icon={<Icon icon={ChevronRight} size="sm" />}
                    isDisabled={mushafPageLoading || mushafPageNumber >= TOTAL_MUSHAF_PAGES}
                    onClick={() => turnMushafPage(1)}
                  />
                </HStack>
                <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                  <HStack gap={1} vAlign="center">
                    <IconButton
                      label="Smaller Arabic text"
                      size="sm"
                      variant="ghost"
                      icon={<Text weight="semibold">A−</Text>}
                      isDisabled={settings.arabicFontSize <= 22}
                      onClick={() => updateSetting('arabicFontSize', Math.max(22, settings.arabicFontSize - 2))}
                    />
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {settings.arabicFontSize}
                    </Text>
                    <IconButton
                      label="Larger Arabic text"
                      size="sm"
                      variant="ghost"
                      icon={<Text weight="semibold">A+</Text>}
                      isDisabled={settings.arabicFontSize >= 52}
                      onClick={() => updateSetting('arabicFontSize', Math.min(52, settings.arabicFontSize + 2))}
                    />
                  </HStack>
                  <Switch
                    label="Translation"
                    size="sm"
                    value={settings.showTranslation}
                    onChange={(checked) => updateSetting('showTranslation', checked)}
                  />
                </HStack>
              </VStack>
            </Card>
          )}

          {visibleChapter && settings.viewMode === 'reader' && (
            <VStack gap={2} hAlign="center" className="py-4 text-center">
              <Text className={`${ARABIC} text-4xl leading-tight`}>
                <span lang="ar" dir="rtl">
                  {visibleChapter.surah?.name ?? ''}
                </span>
              </Text>
              <Text color="secondary">
                {visibleChapter.surah?.englishNameTranslation ?? ''}. Surah {visibleChapter.surah?.number ?? settings.surah},{' '}
                {visibleChapter.surah?.revelationType ?? ''}, {visibleChapter.surah?.numberOfAyahs ?? ''} āyāt
                {OFFLINE_QURAN_ENABLED && isCurrentOffline ? (
                  <span data-testid="active-surah-offline-badge">, saved offline</span>
                ) : null}
              </Text>
              <Button
                label={continuousSurah && shouldPlay ? 'Pause surah' : 'Play surah'}
                variant="secondary"
                icon={<Icon icon={continuousSurah && shouldPlay ? Pause : Play} size="sm" />}
                onClick={playFullSurah}
              />
            </VStack>
          )}

          {settings.viewMode === 'reader' && chapterLoading && (
            <VStack role="status">
              <AyahReaderSkeleton count={5} />
            </VStack>
          )}
          {settings.viewMode === 'reader' && chapterError && (
            <Banner status="warning" collapsible={false} title={chapterError} />
          )}

              {settings.viewMode === 'mushaf' && (
                <section
                  className="relative min-w-0 touch-pan-y [perspective:1600px]"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  aria-label={`Mushaf page ${mushafPageNumber}`}
                >
                  {mushafPageLoading && (
                    <div className="mb-6" role="status">
                      <MushafPageSkeleton />
                    </div>
                  )}
                  {mushafPageError && (
                    <Banner status="error" collapsible={false} title={mushafPageError} />
                  )}
                  {!mushafPageLoading &&
                    !mushafPageError &&
                    mushafPage?.page === mushafPageNumber &&
                    mushafPage.translation === settings.translation &&
                    mushafPage.reciter === settings.reciter && (
                      <article
                        key={mushafPage.page}
                        className={`relative isolate mx-auto min-h-[min(72vh,58rem)] w-[min(100%,46rem)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-background-card)] px-4 pb-20 pt-7 text-[var(--color-text-primary)] shadow-sm [transform-origin:left_center] sm:px-10 sm:pb-24 sm:pt-10 ${
                          pageFlipDirection === 'next'
                            ? 'animate-[mushaf-page-turn-next_420ms_cubic-bezier(0.2,0.75,0.2,1)_both]'
                            : 'animate-[mushaf-page-turn-previous_420ms_cubic-bezier(0.2,0.75,0.2,1)_both]'
                        }`}
                        aria-label={`Mushaf page ${mushafPage.page}`}
                      >

                        {/* Top Page Header */}
                        <div className="relative mb-6 flex items-center justify-between border-b border-[var(--color-border)] pb-3 text-xs text-[var(--color-text-secondary)]">
                          <span className="max-w-[38%] truncate">
                            {mushafPage.verses[0]?.surahName ?? 'Al-Qur’an'}
                          </span>
                          <span className="tabular-nums">Juzʾ {currentJuz}, page {mushafPage.page}</span>
                          <span
                            className={`max-w-[38%] truncate ${ARABIC} text-base`}
                            dir="rtl"
                            lang="ar"
                          >
                            {mushafPage.verses[0]?.surahArabicName ?? 'القرآن الكريم'}
                          </span>
                        </div>

                        {/* Verses Container */}
                        <div
                          className="relative px-1 py-1 font-[family-name:var(--dhikrly-font-arabic)] leading-[2.6] sm:leading-[2.8] text-justify [text-align-last:center] [text-justify:inter-word] select-none sm:select-auto sm:px-2"
                          dir="rtl"
                          lang="ar"
                          style={{ fontSize: `${settings.arabicFontSize}px` }}
                        >
                          {mushafPage.verses.map((verse) => {
                            const surahNumber = verse.surahNumber ?? settings.surah;
                            const isActiveAyah =
                              activeSurah === surahNumber && activeAyah === verse.number;
                            const arabicWords = verse.arabic.trim().split(/\s+/);
                            const startsSurah = verse.number === 1;
                            const showBismillah =
                              startsSurah && surahNumber !== 1 && surahNumber !== 9;
                            const surahName =
                              surahs.find((item) => item.number === surahNumber)?.name ??
                              verse.surahArabicName ??
                              '';
                            return (
                              <span key={`${surahNumber}:${verse.number}`} className="contents">
                                {startsSurah && (
                                  <div className="my-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-background-muted)] p-3 text-center">
                                    <div dir="ltr" className="flex items-center justify-between px-2 font-sans text-xs text-[var(--color-text-secondary)]">
                                      <span>Surah {surahNumber}</span>
                                      <span>
                                        {surahs.find((s) => s.number === surahNumber)
                                          ?.revelationType ?? 'Meccan'}
                                      </span>
                                    </div>
                                    <h3 className="my-1 text-2xl sm:text-3xl" lang="ar">
                                      سُورَةُ {surahName}
                                    </h3>
                                    <p dir="ltr" className="font-sans text-xs text-[var(--color-text-secondary)]">
                                      {surahs.find((s) => s.number === surahNumber)?.englishNameTranslation ?? ''},{' '}
                                      {surahs.find((s) => s.number === surahNumber)?.numberOfAyahs ?? ''} āyāt
                                    </p>
                                  </div>
                                )}
                                {showBismillah && (
                                  <div className="my-5 flex items-center justify-center gap-3 text-center">
                                    <span className="text-xl sm:text-2xl" lang="ar">
                                      بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                                    </span>
                                  </div>
                                )}
                                <span
                                  className="scroll-my-[40vh]"
                                  data-ayah-key={`${surahNumber}:${verse.number}`}
                                  data-ayah={verse.number}
                                  data-surah={surahNumber}
                                  aria-current={isActiveAyah ? 'true' : undefined}
                                >
                                  {hifzMode && !isVerseRevealed(surahNumber, verse.number) ? (
                                    <button
                                      type="button"
                                      onClick={() => toggleRevealVerse(surahNumber, verse.number)}
                                      dir="ltr"
                                      className="mx-1 inline-flex items-center rounded-lg border border-dashed border-[var(--color-border-emphasized)] px-2 py-0.5 font-sans text-[0.5em] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-muted)]"
                                    >
                                      Show āyah {verse.number}
                                    </button>
                                  ) : (
                                    arabicWords.map((word, wordIndex) => (
                                      <span
                                        key={`${surahNumber}:${verse.number}:${wordIndex}`}
                                        data-word-index={wordIndex}
                                        data-word-key={`${surahNumber}:${verse.number}:${wordIndex}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void handleWordClick(surahNumber, verse.number, wordIndex, word);
                                        }}
                                        className={`inline-block cursor-pointer rounded px-0.5 transition-colors hover:bg-[var(--color-accent-muted)] ${
                                          isActiveAyah && activeWordIndex === wordIndex && activeAudio
                                            ? 'bg-[var(--color-accent-muted)] text-[var(--color-text-accent)]'
                                            : ''
                                        }`}
                                      >
                                        {word}{' '}
                                      </span>
                                    ))
                                  )}
                                  <button
                                    type="button"
                                    className={`mx-1 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 align-[0.18em] text-[0.52em] transition-colors hover:bg-[var(--color-accent-muted)] ${
                                      isActiveAyah
                                        ? 'bg-[var(--color-accent-muted)] text-[var(--color-text-accent)]'
                                        : 'text-[var(--color-text-secondary)]'
                                    }`}
                                    aria-label={`Play ${verse.surahName ?? 'surah'} verse ${verse.number}`}
                                    onClick={() => playVerse(verse, false)}
                                  >
                                    ۝{verse.number}
                                  </button>
                                </span>{' '}
                                {settings.showTranslation && (!hifzMode || isVerseRevealed(surahNumber, verse.number)) && (
                                  <span
                                    className={`my-2 block rounded-lg px-3 py-2 text-start font-sans text-sm leading-relaxed ${
                                      isActiveAyah
                                        ? 'bg-[var(--color-accent-muted)] text-[var(--color-text-primary)]'
                                        : 'bg-[var(--color-background-muted)] text-[var(--color-text-secondary)]'
                                    }`}
                                    dir="ltr"
                                    lang={settings.language}
                                  >
                                    <span className="me-1.5 tabular-nums text-[var(--color-text-secondary)]">
                                      {surahNumber}:{verse.number}
                                    </span>
                                    {verse.translation || 'Translation unavailable.'}
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>

                        {/* Bottom Footer */}
                        <footer className="absolute inset-x-6 bottom-4 text-center text-sm tabular-nums text-[var(--color-text-secondary)] sm:inset-x-10">
                          {mushafPage.page}
                        </footer>
                      </article>
                    )}
                </section>
              )}

          {visibleChapter && !chapterLoading && settings.viewMode === 'reader' && (
            <VStack gap={0}>
              {visibleChapter.verses.map((verse) => {
                const isBookmarked = bookmarks.some(
                  (item) => item.surah === settings.surah && item.ayah === verse.number,
                );
                const isPlaying = activeAyah === verse.number && shouldPlay;
                const isActiveAyah =
                  activeSurah === (verse.surahNumber ?? settings.surah) &&
                  activeAyah === verse.number &&
                  Boolean(activeAudio);
                const arabicWords = verse.arabic.trim().split(/\s+/);
                const isVeiled = hifzMode && !isVerseRevealed(settings.surah, verse.number);

                return (
                  <article
                    id={`quran-ayah-${verse.number}`}
                    data-ayah={verse.number}
                    data-surah={settings.surah}
                    data-ayah-key={`${settings.surah}:${verse.number}`}
                    key={verse.number}
                    aria-current={isActiveAyah ? 'true' : undefined}
                    className={`border-b border-[var(--color-border)] px-2 py-6 transition-colors sm:px-4 ${
                      isActiveAyah ? 'bg-[var(--color-accent-muted)]' : ''
                    }`}
                  >
                    <VStack gap={4}>
                      <HStack gap={2} hAlign="between" vAlign="center">
                        <Text color="secondary" hasTabularNumbers>
                          {settings.surah}:{verse.number}
                        </Text>
                        <HStack gap={1} vAlign="center">
                          {hifzMode && !isVeiled && (
                            <Button
                              label={`Hide āyah ${verse.number}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleRevealVerse(settings.surah, verse.number)}
                            >
                              Hide
                            </Button>
                          )}
                          {verse.audio && !isVeiled && (
                            <IconButton
                              label={`${isPlaying ? 'Pause' : 'Play'} āyah ${verse.number}`}
                              variant="ghost"
                              size="sm"
                              icon={<Icon icon={isPlaying ? Pause : Play} size="sm" />}
                              onClick={() => playVerse(verse)}
                            />
                          )}
                          <ToggleButton
                            label={isBookmarked ? `Remove bookmark from āyah ${verse.number}` : `Bookmark āyah ${verse.number}`}
                            isIconOnly
                            size="sm"
                            isPressed={isBookmarked}
                            icon={<Icon icon={Bookmark} size="sm" />}
                            pressedIcon={<Icon icon={Bookmark} size="sm" className="fill-current" />}
                            onPressedChange={() => saveBookmark(verse.number)}
                          />
                        </HStack>
                      </HStack>

                      {isVeiled ? (
                        <Button
                          label={`Show āyah ${verse.number}`}
                          variant="secondary"
                          width="100%"
                          onClick={() => toggleRevealVerse(settings.surah, verse.number)}
                        />
                      ) : (
                        <>
                          <p
                            className={`scroll-mt-6 text-right leading-[2.15] [overflow-wrap:anywhere] ${ARABIC}`}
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
                                  void handleWordClick(settings.surah, verse.number, index, word);
                                }}
                                className={`cursor-pointer rounded px-0.5 transition-colors hover:bg-[var(--color-accent-muted)] ${
                                  isActiveAyah && activeWordIndex === index && activeAudio
                                    ? 'bg-[var(--color-accent-muted)] text-[var(--color-text-accent)]'
                                    : ''
                                }`}
                              >
                                {word}
                                {index < arabicWords.length - 1 ? ' ' : ''}
                              </span>
                            ))}{' '}
                            <span className="text-[0.6em] text-[var(--color-text-secondary)]">۝{verse.number}</span>
                          </p>

                          {settings.showTransliteration && verse.transliteration && (
                            <Text as="p" color="secondary">
                              {verse.transliteration}
                            </Text>
                          )}

                          {settings.showTranslation && (
                            <Text as="p" type="large" className="leading-7">
                              <span lang={settings.language}>
                                {verse.translation || 'No translation is available for this āyah.'}
                              </span>
                            </Text>
                          )}
                        </>
                      )}
                    </VStack>
                  </article>
                );
              })}
            </VStack>
          )}
        </VStack>

            <QuranTrackerModal
              dark={dark}
              isOpen={trackerOpen}
              onClose={() => setTrackerOpen(false)}
              initialSurahNumber={settings.surah}
            />

          <Drawer
            isOpen={settingsOpen}
            onOpenChange={setSettingsOpen}
            label="Reading settings"
            width={432}
          >
            <Layout
              header={
                <DrawerHeader
                  title="Reading settings"
                  subtitle="Translation, recitation and display"
                  onOpenChange={setSettingsOpen}
                />
              }
              content={
                <LayoutContent>
                  <VStack gap={6}>
                    <NumberInput
                      label="Daily goal"
                      description="Āyāt to read each day"
                      units="āyāt"
                      min={1}
                      max={500}
                      isIntegerOnly
                      value={dailyGoal}
                      onChange={(value) => {
                        if (Number.isInteger(value) && value >= 1 && value <= 500) setDailyGoal(value);
                      }}
                    />

                    <VStack gap={2}>
                      <HStack hAlign="between" vAlign="center">
                        <Heading level={3} className="text-base">
                          Bookmarks
                        </Heading>
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {bookmarks.length}
                        </Text>
                      </HStack>
                      {bookmarks.length === 0 ? (
                        <Text color="secondary">Bookmark an āyah to find it here.</Text>
                      ) : (
                        <VStack isScrollable className="max-h-56">
                          <List hasDividers density="compact" edge="flush">
                            {bookmarks.map((item) => {
                              const surah = surahs.find((entry) => entry.number === item.surah);
                              const name = surah?.englishName ?? `Surah ${item.surah}`;
                              return (
                                <ListItem
                                  key={`${item.surah}:${item.ayah}`}
                                  label={`${name}, āyah ${item.ayah}`}
                                  onClick={() => {
                                    openLocation(item);
                                    setSettingsOpen(false);
                                  }}
                                  endContent={
                                    <IconButton
                                      label={`Remove bookmark for ${name} āyah ${item.ayah}`}
                                      variant="ghost"
                                      size="sm"
                                      icon={<SanctuaryIcon glyph="close" size={16} />}
                                      onClick={() => toggleBookmark(item)}
                                    />
                                  }
                                />
                              );
                            })}
                          </List>
                        </VStack>
                      )}
                    </VStack>

                    <VStack gap={4} className="quran-settings">
                      <Heading level={3} className="text-base">
                        Translation and recitation
                      </Heading>
                      <Selector
                        label="Translation language"
                        hasSearch
                        isDisabled={catalogLoading || languageOptions.length === 0}
                        value={settings.language}
                        options={languageOptions.map((language) => ({ value: language, label: languageName(language) }))}
                        onChange={(value) => {
                          updateSetting('language', value);
                          stopPlayback();
                        }}
                      />
                      <Selector
                        label="Translation"
                        isDisabled={translationsLanguage !== settings.language || translations.length === 0}
                        value={settings.translation}
                        options={translations.map((edition) => ({
                          value: edition.identifier,
                          label: labelForEdition(edition),
                        }))}
                        onChange={(value) => {
                          updateSetting('translation', value);
                          stopPlayback();
                        }}
                      />
                      {!catalogError &&
                        !catalogLoading &&
                        translationsLanguage === settings.language &&
                        translations.length === 0 && (
                          <Text type="supporting" color="secondary" role="status">
                            No translations found for this language.
                          </Text>
                        )}
                      <Selector
                        label="Reciter"
                        hasSearch
                        value={settings.reciter}
                        options={reciters.map((edition) => ({ value: edition.identifier, label: labelForEdition(edition) }))}
                        onChange={(value) => {
                          updateSetting('reciter', value);
                          stopPlayback();
                        }}
                      />
                      <Selector
                        label="Play"
                        description="A whole surah plays from the chosen āyah to its end"
                        value={settings.playbackMode}
                        options={[
                          { value: 'verse', label: 'One āyah at a time' },
                          { value: 'surah', label: 'The whole surah' },
                        ]}
                        onChange={(value) => updateSetting('playbackMode', value === 'surah' ? 'surah' : 'verse')}
                      />
                      {catalogLoading && (
                        <Text type="supporting" color="secondary">
                          Loading reciters and translations
                        </Text>
                      )}
                    </VStack>

                    <VStack gap={4}>
                      <Heading level={3} className="text-base">
                        Display and playback
                      </Heading>
                      <Slider
                        label="Arabic text size"
                        min={24}
                        max={48}
                        step={2}
                        value={settings.arabicFontSize}
                        valueDisplay="text"
                        formatValue={(v) => `${v} px`}
                        onChange={(value: number) => updateSetting('arabicFontSize', value)}
                      />
                      {(
                        [
                          ['showTranslation', 'Show translation'],
                          ['showTransliteration', 'Show transliteration'],
                          ['autoPlayNext', 'Play the next āyah'],
                          ['repeatVerse', 'Repeat the current āyah'],
                        ] as const
                      ).map(([key, label]) => (
                        <Switch
                          key={key}
                          label={label}
                          labelPosition="start"
                          labelSpacing="spread"
                          value={Boolean(settings[key])}
                          onChange={(checked) => updateSetting(key, checked)}
                        />
                      ))}
                    </VStack>

                    {OFFLINE_QURAN_ENABLED && (
                      <VStack gap={2}>
                        <Heading level={3} className="text-base">
                          Offline
                        </Heading>
                        <Text color="secondary">Download surahs, ajzāʾ and recitations to read and listen without a connection.</Text>
                        <HStack gap={2} wrap="wrap">
                          <Button
                            label="Manage downloads"
                            variant="secondary"
                            onClick={() => {
                              setSettingsOpen(false);
                              setOfflineModalOpen(true);
                            }}
                          />
                          <Button label="Storage in Settings" variant="ghost" href="/settings?tab=offline-quran" />
                        </HStack>
                      </VStack>
                    )}

                    <Text as="p" type="supporting" color="secondary">
                      Qurʾān text, translations and recitations from{' '}
                      <Link href="https://alquran.cloud/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        AlQuran Cloud
                      </Link>
                      .
                    </Text>
                  </VStack>
                </LayoutContent>
              }
            />
          </Drawer>
        </VStack>

        {activeAudio && activeAyah !== null && (
          <>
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
                  setAudioError('You’re offline and this surah isn’t downloaded. Download it from Offline downloads.');
                } else {
                  setAudioError('This recitation couldn’t load. Try another reciter or check your connection.');
                }
              }}
            />
            <VStack
              as="section"
              aria-label="Recitation player"
              className="fixed inset-x-3 bottom-[calc(5.2rem+env(safe-area-inset-bottom))] z-50 min-[900px]:bottom-5 min-[900px]:left-1/2 min-[900px]:right-auto min-[900px]:w-[min(calc(100vw-4rem),56rem)] min-[900px]:-translate-x-1/2"
            >
              <Card elevation="high" padding={3}>
                <VStack gap={2}>
                  <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                    <VStack gap={0} className="min-w-0 flex-1">
                      <Text weight="semibold" maxLines={1}>
                        {surahs.find((item) => item.number === activeSurah)?.englishName ?? 'Qurʾān'}, āyah {activeAyah}
                      </Text>
                      <Text type="supporting" color="secondary" maxLines={1}>
                        {reciters.find((item) => item.identifier === settings.reciter)?.englishName ?? 'Selected reciter'}
                      </Text>
                    </VStack>
                    <HStack gap={1} vAlign="center">
                      <IconButton
                        label={loopLabel}
                        variant={settings.repeatVerse || rangeLoopActive || repeatCountTarget !== 1 ? 'secondary' : 'ghost'}
                        icon={<Icon icon={Repeat2} size="sm" />}
                        onClick={() => setRepeatModalOpen(true)}
                      />
                      <IconButton
                        label="Previous āyah"
                        variant="ghost"
                        icon={<Icon icon={SkipBack} size="sm" />}
                        isDisabled={playbackVerseIndex <= 0}
                        onClick={() => playAdjacentVerse(-1)}
                      />
                      <IconButton
                        label={shouldPlay ? 'Pause recitation' : 'Play recitation'}
                        variant="primary"
                        icon={<Icon icon={shouldPlay ? Pause : Play} size="sm" />}
                        onClick={() => {
                          if (shouldPlay) {
                            audioRef.current?.pause();
                            setShouldPlay(false);
                          } else {
                            setAudioError('');
                            setShouldPlay(true);
                          }
                        }}
                      />
                      <IconButton
                        label="Next āyah"
                        variant="ghost"
                        icon={<Icon icon={SkipForward} size="sm" />}
                        isDisabled={playbackVerseIndex < 0 || playbackVerseIndex >= playbackVerses.length - 1}
                        onClick={() => playAdjacentVerse(1)}
                      />
                      <Selector
                        label="Playback speed"
                        isLabelHidden
                        size="sm"
                        variant="ghost"
                        value={String(settings.playbackRate)}
                        options={PLAYBACK_RATES.map((rate) => ({ value: String(rate), label: `${rate}×` }))}
                        onChange={(value) => updateSetting('playbackRate', Number(value))}
                      />
                    </HStack>
                  </HStack>
                  <HStack gap={2} vAlign="center">
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {formatTime(playbackTime)}
                    </Text>
                    <VStack className="min-w-0 flex-1">
                      <Slider
                        label="Seek"
                        isLabelHidden
                        min={0}
                        max={playbackDuration || 1}
                        step={0.1}
                        valueDisplay="none"
                        isDisabled={!playbackDuration}
                        value={Math.min(playbackTime, playbackDuration || 0)}
                        onChange={(value: number) => seekPlayback(value)}
                      />
                    </VStack>
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {formatTime(playbackDuration)}
                    </Text>
                  </HStack>
                  {audioError && <Banner status="error" collapsible={false} title={audioError} />}
                </VStack>
              </Card>
            </VStack>
            <VStack aria-hidden="true" className="h-40 min-[900px]:h-24" />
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
  );
}
