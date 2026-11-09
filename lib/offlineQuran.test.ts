import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  makeRegistryKey,
  getOfflineRegistry,
  saveOfflineRegistry,
  isSurahOfflineReady,
  formatBytes,
  deleteSurahPackage,
  purgeAllOfflineQuranData,
  getOfflineStorageQuota,
  OFFLINE_QURAN_META_KEY,
  type DownloadedSurahMeta,
} from './offlineQuran';

describe('offlineQuran storage engine', () => {
  let mockStore: Record<string, string> = {};

  beforeEach(() => {
    mockStore = {};
    (global as any).window = global;
    (global as any).localStorage = {
      getItem: (key: string) => mockStore[key] ?? null,
      setItem: (key: string, val: string) => {
        mockStore[key] = String(val);
      },
      removeItem: (key: string) => {
        delete mockStore[key];
      },
      clear: () => {
        mockStore = {};
      },
    };
    vi.restoreAllMocks();
  });

  it('generates consistent registry keys from surah number and reciter ID', () => {
    expect(makeRegistryKey(1, 'ar.alafasy')).toBe('1:ar.alafasy');
    expect(makeRegistryKey(18, 'ar.husary')).toBe('18:ar.husary');
    expect(makeRegistryKey(114, 'ar.abdulbasitmurattal')).toBe('114:ar.abdulbasitmurattal');
  });

  it('reads and writes to the offline registry in localStorage', () => {
    const meta: DownloadedSurahMeta = {
      surahNumber: 1,
      surahName: 'الفاتحة',
      surahEnglishName: 'Al-Faatiha',
      numberOfAyahs: 7,
      reciterId: 'ar.alafasy',
      reciterName: 'Mishary Rashid Alafasy',
      textDownloaded: true,
      audioDownloaded: true,
      sizeBytes: 1024 * 500, // 500 KB
      downloadedAt: new Date().toISOString(),
    };

    saveOfflineRegistry({ '1:ar.alafasy': meta });
    const registry = getOfflineRegistry();

    expect(registry['1:ar.alafasy']).toBeDefined();
    expect(registry['1:ar.alafasy'].surahEnglishName).toBe('Al-Faatiha');
    expect(registry['1:ar.alafasy'].numberOfAyahs).toBe(7);
  });

  it('correctly determines whether a surah is offline ready', () => {
    expect(isSurahOfflineReady(1, 'ar.alafasy')).toBe(false);

    const partialMeta: DownloadedSurahMeta = {
      surahNumber: 1,
      surahName: 'الفاتحة',
      surahEnglishName: 'Al-Faatiha',
      numberOfAyahs: 7,
      reciterId: 'ar.alafasy',
      reciterName: 'Mishary Rashid Alafasy',
      textDownloaded: true,
      audioDownloaded: false, // only text downloaded
      sizeBytes: 1024 * 10,
      downloadedAt: new Date().toISOString(),
    };

    saveOfflineRegistry({ '1:ar.alafasy': partialMeta });
    expect(isSurahOfflineReady(1, 'ar.alafasy')).toBe(false);

    // Now full download
    saveOfflineRegistry({
      '1:ar.alafasy': { ...partialMeta, audioDownloaded: true },
    });
    expect(isSurahOfflineReady(1, 'ar.alafasy')).toBe(true);
  });

  it('formats byte quantities into readable units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1024 * 1024 * 2.5)).toBe('2.5 MB');
    expect(formatBytes(1024 * 1024 * 1024 * 1.8)).toBe('1.8 GB');
  });

  it('deletes a surah package from the registry', async () => {
    const meta: DownloadedSurahMeta = {
      surahNumber: 18,
      surahName: 'الكهف',
      surahEnglishName: 'Al-Kahf',
      numberOfAyahs: 110,
      reciterId: 'ar.alafasy',
      reciterName: 'Mishary Rashid Alafasy',
      textDownloaded: true,
      audioDownloaded: true,
      sizeBytes: 1024 * 1024 * 15,
      downloadedAt: new Date().toISOString(),
    };

    saveOfflineRegistry({ '18:ar.alafasy': meta });
    expect(getOfflineRegistry()['18:ar.alafasy']).toBeDefined();

    await deleteSurahPackage(18, 'ar.alafasy');
    expect(getOfflineRegistry()['18:ar.alafasy']).toBeUndefined();
  });

  it('purges all offline Quran metadata on demand', async () => {
    const sample = {
      '1:ar.alafasy': { surahNumber: 1 } as DownloadedSurahMeta,
      '2:ar.alafasy': { surahNumber: 2 } as DownloadedSurahMeta,
    };
    saveOfflineRegistry(sample);
    expect(Object.keys(getOfflineRegistry()).length).toBe(2);

    await purgeAllOfflineQuranData();
    expect(Object.keys(getOfflineRegistry()).length).toBe(0);
    expect(localStorage.getItem(OFFLINE_QURAN_META_KEY)).toBeNull();
  });

  it('computes storage quota estimation accurately', async () => {
    const sample = {
      '1:ar.alafasy': {
        surahNumber: 1,
        textDownloaded: true,
        audioDownloaded: true,
        sizeBytes: 2 * 1024 * 1024,
      } as DownloadedSurahMeta,
      '2:ar.alafasy': {
        surahNumber: 2,
        textDownloaded: true,
        audioDownloaded: false,
        sizeBytes: 1 * 1024 * 1024,
      } as DownloadedSurahMeta,
    };
    saveOfflineRegistry(sample);

    const quota = await getOfflineStorageQuota();
    expect(quota.downloadedSurahsCount).toBe(2);
    expect(quota.downloadedAudioCount).toBe(1);
    expect(quota.usageBytes).toBeGreaterThanOrEqual(3 * 1024 * 1024);
  });
});
