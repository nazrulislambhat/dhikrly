/**
 * Backward-compatible facade over `@/lib/offline` V2 engine.
 */
import type { QuranSurah, QuranVerse } from '@/lib/quran';
import {
  computeStorageInspector,
  formatBytes,
  getAllAudioManifests,
  getAudioManifest,
  getCachedAudioBlobUrl,
  getCachedReciterCatalog,
  getMushafPageFromOfflinePacks,
  getSurahTextPack,
  isAudioCached,
  makeRegistryKey,
  offlineDownloadManager,
  purgeAllOfflineQuran,
  purgeSurahOfflineData,
  type DownloadJobRecord,
  type StorageInspectorSnapshot,
} from '@/lib/offline';

export {
  formatBytes,
  getAllAudioManifests,
  getAudioManifest,
  getCachedAudioBlobUrl,
  getCachedReciterCatalog,
  getMushafPageFromOfflinePacks,
  getSurahTextPack,
  isAudioCached,
  makeRegistryKey,
  offlineDownloadManager,
};

export const OFFLINE_QURAN_META_KEY = 'dhikrly_offline_quran_meta_v1';

export interface DownloadedSurahMeta {
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  numberOfAyahs: number;
  reciterId: string;
  reciterName: string;
  textDownloaded: boolean;
  audioDownloaded: boolean;
  sizeBytes: number;
  downloadedAt: string;
}

export interface StorageQuotaInfo {
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  downloadedSurahsCount: number;
  downloadedAudioCount: number;
}

export async function getSurahTextFromIDB(
  surahNumber: number,
  reciterId?: string,
): Promise<{ surah: QuranSurah; verses: QuranVerse[] } | null> {
  const pack = await getSurahTextPack(surahNumber);
  if (!pack) return null;

  let verses = pack.verses;
  if (reciterId) {
    const manifest = await getAudioManifest(surahNumber, reciterId);
    if (manifest?.audioUrls) {
      verses = verses.map((v) => ({
        ...v,
        audio: manifest.audioUrls[v.number] ?? v.audio,
      }));
    }
  }
  return { surah: pack.surah, verses };
}

export function getOfflineRegistry(): Record<string, DownloadedSurahMeta> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(OFFLINE_QURAN_META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveOfflineRegistry(registry: Record<string, DownloadedSurahMeta>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(OFFLINE_QURAN_META_KEY, JSON.stringify(registry));
  } catch {
    // ignore
  }
}

export function isSurahOfflineReady(surahNumber: number, reciterId: string): boolean {
  const reg = getOfflineRegistry();
  const key = makeRegistryKey(surahNumber, reciterId);
  return !!(reg[key]?.textDownloaded && reg[key]?.audioDownloaded);
}

export async function isSurahOfflineReadyAsync(
  surahNumber: number,
  reciterId: string,
): Promise<boolean> {
  const manifest = await getAudioManifest(surahNumber, reciterId);
  if (manifest?.complete) return true;
  return isSurahOfflineReady(surahNumber, reciterId);
}

export async function getDownloadedSurahNumbersAsync(reciterId: string): Promise<Set<number>> {
  const manifests = await getAllAudioManifests();
  const set = new Set<number>();
  for (const m of manifests) {
    if (m.reciterId === reciterId && m.complete) {
      set.add(m.surahNumber);
    }
  }
  return set;
}

export async function deleteSurahPackage(surahNumber: number, reciterId: string): Promise<void> {
  await offlineDownloadManager.purgeSurah(surahNumber, reciterId);
  await purgeSurahOfflineData(surahNumber, reciterId, true);
  const reg = getOfflineRegistry();
  delete reg[makeRegistryKey(surahNumber, reciterId)];
  saveOfflineRegistry(reg);
}

export async function purgeAllOfflineQuranData(): Promise<void> {
  await offlineDownloadManager.purgeAll();
  await purgeAllOfflineQuran();
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.removeItem(OFFLINE_QURAN_META_KEY);
  }
}

export async function getOfflineStorageQuota(): Promise<StorageQuotaInfo> {
  const snap: StorageInspectorSnapshot = await computeStorageInspector();
  const legacyReg = getOfflineRegistry();
  const legacyMetas = Object.values(legacyReg);
  let legacyTotalBytes = 0;
  for (const m of legacyMetas) legacyTotalBytes += m.sizeBytes || 0;

  return {
    usageBytes: Math.max(snap.estimateUsageBytes, legacyTotalBytes),
    quotaBytes: snap.estimateQuotaBytes,
    percentUsed: snap.percentOfQuotaUsed,
    downloadedSurahsCount: Math.max(snap.textPacksCount, legacyMetas.length),
    downloadedAudioCount: Math.max(
      snap.completeSurahsCount,
      legacyMetas.filter((m) => m.audioDownloaded).length,
    ),
  };
}

export type { DownloadJobRecord, StorageInspectorSnapshot };
