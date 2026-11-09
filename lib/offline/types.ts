import type { QuranEdition, QuranSurah, QuranVerse } from '@/lib/quran';
import type { QuranWord } from '@/lib/quranWbw';

export const OFFLINE_SCHEMA_VERSION = 2;
export const OFFLINE_PACK_VERSION = '2026.11.1';

export const OFFLINE_QURAN_IDB_NAME = 'dhikrly-offline-quran-v2';
export const OFFLINE_QURAN_IDB_STORE = 'kv';
export const OFFLINE_QURAN_AUDIO_CACHE = 'dhikrly-quran-audio-v2';

// Legacy v1 identifiers kept strictly for migration & cleanup
export const LEGACY_V1_IDB_NAME = 'dhikrly_quran_idb';
export const LEGACY_V1_IDB_STORE = 'surahs_text_v1';
export const LEGACY_V1_META_KEY = 'dhikrly_offline_quran_meta_v1';
export const LEGACY_V1_AUDIO_CACHE = 'dhikrly-quran-audio-v1';

export type DownloadUnitType = 'surah' | 'juz' | 'all';

export type SurahDownloadState =
  | 'not_downloaded'
  | 'queued'
  | 'downloading'
  | 'paused'
  | 'downloaded'
  | 'update_available'
  | 'error';

export interface SchemaMetaRecord {
  version: number;
  migratedAt: string;
  history: string[];
}

export interface SurahTextPackV2 {
  schemaVersion: number;
  packVersion: string;
  surahNumber: number;
  surah: QuranSurah;
  translationId: string;
  verses: QuranVerse[];
  wbw?: Record<number, QuranWord[]>; // keyed by numberInSurah
  sizeBytes: number;
  downloadedAt: string;
}

export interface SurahAudioManifestV2 {
  schemaVersion: number;
  packVersion: string;
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  numberOfAyahs: number;
  reciterId: string;
  reciterName: string;
  completedAyahNumbers: number[]; // Ayahs (numberInSurah) confirmed cached in CacheStorage
  audioUrls: Record<number, string>; // numberInSurah -> canonical URL stored in CacheStorage
  totalBytes: number;
  complete: boolean;
  updateAvailable?: boolean;
  downloadedAt: string;
}

export interface ChunkedDownloadState {
  url: string;
  reciterId: string;
  surahNumber: number;
  ayahNumber: number;
  receivedBytes: number;
  totalBytes: number;
  etag?: string;
  contentType: string;
  chunks: Uint8Array[];
  updatedAt: string;
}

export interface DownloadJobRecord {
  id: string; // e.g., "surah:18:ar.alafasy", "juz:30:ar.alafasy", "all:ar.alafasy"
  unitType: DownloadUnitType;
  targetNumber?: number; // surahNumber (1-114) or juzNumber (1-30)
  label: string;
  reciterId: string;
  reciterName: string;
  translationId: string;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'error' | 'cancelled';
  surahNumbers: number[];
  ayahFilter?: Record<number, { startAyah: number; endAyah: number }>; // used for Juz subsets
  totalAyahs: number;
  completedAyahs: number;
  bytesDownloaded: number;
  estimatedTotalBytes: number;
  percent: number;
  backgroundFetchId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JuzSegment {
  surah: number;
  startAyah: number;
  endAyah: number;
}

export interface JuzInfo {
  juz: number;
  name: string;
  arabicName: string;
  segments: JuzSegment[];
  totalAyahs: number;
}

export interface ReciterStorageBreakdown {
  reciterId: string;
  reciterName: string;
  surahCount: number;
  completeSurahCount: number;
  audioAyahCount: number;
  bytesUsed: number;
  unavailableUpstream: boolean;
  surahs: {
    surahNumber: number;
    surahEnglishName: string;
    surahName: string;
    bytesUsed: number;
    completedAyahs: number;
    totalAyahs: number;
    complete: boolean;
    packVersion: string;
    updateAvailable: boolean;
  }[];
}

export interface StorageInspectorSnapshot {
  estimateUsageBytes: number;
  estimateQuotaBytes: number;
  percentOfQuotaUsed: number;
  freeBytes: number;
  isPersisted: boolean;
  textPacksCount: number;
  textBytes: number;
  audioBytes: number;
  totalOfflineQuranBytes: number;
  completeSurahsCount: number;
  byReciter: ReciterStorageBreakdown[];
}

export interface NetworkEnvironmentWarning {
  online: boolean;
  isCellular: boolean;
  saveData: boolean;
  effectiveType?: string;
}

export interface DownloadManagerSnapshot {
  jobs: DownloadJobRecord[];
  manifests: Record<string, SurahAudioManifestV2>; // key `${surahNumber}:${reciterId}`
  textPacks: Record<number, { packVersion: string; sizeBytes: number; hasWbw: boolean }>;
  reciterCatalog: QuranEdition[];
  storage: StorageInspectorSnapshot;
  network: NetworkEnvironmentWarning;
  schemaVersion: number;
}

