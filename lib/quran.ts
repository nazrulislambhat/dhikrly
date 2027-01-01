export interface QuranEdition {
  identifier: string;
  name: string;
  englishName: string;
  language: string;
  type: string;
  format: string;
}

export interface QuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  audio?: string;
  page?: number;
  surah?: QuranSurah;
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan' | string;
  edition?: QuranEdition;
  ayahs?: QuranAyah[];
}

export interface QuranVerse {
  number: number;
  arabic: string;
  translation: string;
  translationUrdu?: string;
  transliteration?: string;
  audio?: string;
  page?: number;
  surahNumber?: number;
  surahName?: string;
  surahArabicName?: string;
  globalNumber?: number;
}

export interface QuranSettings {
  language: string;
  translation: string;
  reciter: string;
  arabicFontSize: number;
  translationFontSize?: number;
  transliterationFontSize?: number;
  showTranslation: boolean;
  showDualTranslation?: boolean;
  showTransliteration?: boolean;
  /** Each word's meaning under it. */
  showWordByWord?: boolean;
  /** The word being recited is marked. */
  highlightWords?: boolean;
  /** The reader scrolls to the verse being recited. */
  followRecitation?: boolean;
  autoPlayNext: boolean;
  playbackMode: 'verse' | 'surah';
  playbackRate: number;
  repeatVerse: boolean;
  surah: number;
  viewMode: 'reader' | 'mushaf';
  /** Page of the Madīnah muṣḥaf last open in the page view. */
  mushafPage?: number;
  /** Each verse's translation under it in the page view. Off keeps pages Arabic only. */
  mushafTranslation?: boolean;
  /** Each verse's transliteration under it in the page view. */
  mushafTransliteration?: boolean;
  /** Size of that text in the page view, 12 to 18px. */
  mushafNoteSize?: number;
  continuousRecitationDefaulted?: boolean;
  inlineLayoutDefaulted?: boolean;
}

export interface QuranLocation {
  surah: number;
  ayah: number;
}

export interface QuranBookmark extends QuranLocation {
  createdAt: string;
}

export interface QuranReadingProgress {
  lastRead: QuranLocation | null;
  dailyVerses: Record<string, string[]>;
}

export const QURAN_SETTINGS_KEY = 'quran_settings_v1';
export const QURAN_CACHE_KEY = 'quran_chapter_cache_v1';
export const QURAN_BOOKMARK_KEY = 'quran_bookmark_v1';
export const QURAN_BOOKMARKS_KEY = 'quran_bookmarks_v1';
export const QURAN_PROGRESS_KEY = 'quran_reading_progress_v1';
export const QURAN_DAILY_GOAL_KEY = 'quran_daily_goal_v1';
export const DEFAULT_QURAN_DAILY_GOAL = 10;

export const DEFAULT_QURAN_SETTINGS: QuranSettings = {
  language: 'en',
  translation: 'en.sahih',
  reciter: 'ar.alafasy',
  arabicFontSize: 32,
  translationFontSize: 15,
  transliterationFontSize: 13,
  showTranslation: true,
  showDualTranslation: true,
  showTransliteration: true,
  showWordByWord: true,
  highlightWords: true,
  followRecitation: true,
  autoPlayNext: true,
  playbackMode: 'surah',
  playbackRate: 1,
  repeatVerse: false,
  surah: 1,
  viewMode: 'reader',
  continuousRecitationDefaulted: true,
  inlineLayoutDefaulted: true,
};

export const DEFAULT_RECITERS: QuranEdition[] = [
  {
    identifier: 'ar.alafasy',
    name: 'Alafasy',
    englishName: 'Mishary Rashid Alafasy',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
  {
    identifier: 'ar.abdurrahmaansudais',
    name: 'As-Sudais',
    englishName: 'Abdurrahmaan As-Sudais',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
  {
    identifier: 'ar.husary',
    name: 'Husary',
    englishName: 'Mahmoud Khalil Al-Husary',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
  {
    identifier: 'ar.minshawi',
    name: 'Al-Minshawi',
    englishName: 'Muhammad Siddiq Al-Minshawi',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
  {
    identifier: 'ar.abdulbasitmurattal',
    name: 'Abdul Basit',
    englishName: 'Abdul Basit',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
  {
    identifier: 'ar.mahermuaiqly',
    name: 'Maher Al Muaiqly',
    englishName: 'Maher Al Muaiqly',
    language: 'ar',
    type: 'versebyverse',
    format: 'audio',
  },
];

// Standard Madani Mushaf start pages for Surahs 1..114
export const SURAH_START_PAGES: readonly number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458,
  467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542,
  545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580,
  582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597,
  598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604,
];

export function getSurahStartPage(surahNumber: number): number {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return 1;
  }
  return SURAH_START_PAGES[surahNumber - 1] ?? 1;
}

export function isOfflineQuranEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FF_OFFLINE_QURAN !== 'false';
}
