import { beforeEach, describe, expect, it, vi } from 'vitest';
import surahsData from '@/data/surahs.json';
import {
  JUZ_CATALOG,
  LEGACY_V1_META_KEY,
  OFFLINE_PACK_VERSION,
  OFFLINE_QURAN_AUDIO_CACHE,
  OFFLINE_SCHEMA_VERSION,
  OfflineQuranDownloadManager,
  QuotaExceededDownloadError,
  buildStorageInspectorSnapshot,
  calculateBackoffDelayMs,
  computeStorageInspector,
  createMemoryKeyValBackend,
  downloadAudioResumable,
  estimateDownloadSizeBytes,
  formatBytes,
  getAllAudioManifests,
  getAllSurahTextPacks,
  getAudioManifest,
  getCachedAudioBlob,
  getGlobalAyahNumber,
  getJuzInfo,
  getSurahTextPack,
  isBackgroundFetchSupported,
  loadPersistedJobs,
  migrateOfflineSchema,
  putCachedAudioBlob,
  resetMigrationLockForTests,
  retryWithBackoff,
  saveAudioManifest,
  savePersistedJobs,
  setCustomKeyValBackend,
  validateAudioBlob,
  verifyOfflineIntegrity,
  type DownloadJobRecord,
  type DownloadManagerSnapshot,
  type LegacyV1Source,
  type SurahAudioManifestV2,
} from './index';
import { DEFAULT_RECITERS } from '@/lib/quran';

/* ── Helpers for Valid Mock Audio & In-Memory CacheStorage / Storage APIs ── */

function createValidMp3Bytes(size = 512, seedByte = 0x11): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(Math.max(256, size)));
  // Valid MPEG Audio Frame Sync (0xFF 0xFB 0x90 0x00)
  bytes[0] = 0xff;
  bytes[1] = 0xfb;
  bytes[2] = 0x90;
  bytes[3] = 0x00;
  for (let i = 4; i < bytes.length; i++) {
    bytes[i] = (seedByte + i) & 0xff;
  }
  return bytes;
}

function createId3Mp3Bytes(size = 512): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(Math.max(256, size)));
  bytes[0] = 0x49; // 'I'
  bytes[1] = 0x44; // 'D'
  bytes[2] = 0x33; // '3'
  bytes[3] = 0x03;
  return bytes;
}

class MemoryCache {
  private entries = new Map<string, Response>();

  private keyOf(req: RequestInfo | URL): string {
    return typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url;
  }

  async put(req: RequestInfo | URL, res: Response): Promise<void> {
    this.entries.set(this.keyOf(req), res.clone());
  }

  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    const found = this.entries.get(this.keyOf(req));
    return found ? found.clone() : undefined;
  }

  async delete(req: RequestInfo | URL): Promise<boolean> {
    return this.entries.delete(this.keyOf(req));
  }

  async keys(): Promise<readonly Request[]> {
    return Array.from(this.entries.keys()).map((u) => new Request(u));
  }
}

class MemoryCacheStorage {
  public buckets = new Map<string, MemoryCache>();

  async open(name: string): Promise<Cache> {
    let bucket = this.buckets.get(name);
    if (!bucket) {
      bucket = new MemoryCache();
      this.buckets.set(name, bucket);
    }
    return bucket as unknown as Cache;
  }

  async has(name: string): Promise<boolean> {
    return this.buckets.has(name);
  }

  async delete(name: string): Promise<boolean> {
    return this.buckets.delete(name);
  }

  async keys(): Promise<string[]> {
    return Array.from(this.buckets.keys());
  }

  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    for (const bucket of this.buckets.values()) {
      const m = await bucket.match(req);
      if (m) return m;
    }
    return undefined;
  }
}

function installBrowserEnvironmentMocks() {
  const cacheStorage = new MemoryCacheStorage();
  const localMap = new Map<string, string>();
  let mockOnline = true;
  let mockUsage = 0;
  let mockQuota = 250 * 1024 * 1024;
  let mockPersisted = true;

  const globalRecord = globalThis as unknown as Record<string, unknown>;
  globalRecord.window = globalThis;
  globalRecord.caches = cacheStorage as unknown as CacheStorage;
  globalRecord.localStorage = {
    getItem: (k: string) => localMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      localMap.set(k, String(v));
    },
    removeItem: (k: string) => {
      localMap.delete(k);
    },
    clear: () => {
      localMap.clear();
    },
  };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      get onLine() {
        return mockOnline;
      },
      storage: {
        estimate: async () => ({ usage: mockUsage, quota: mockQuota }),
        persist: async () => mockPersisted,
        persisted: async () => mockPersisted,
      },
    },
  });

  return {
    cacheStorage,
    localMap,
    setOnline: (v: boolean) => {
      mockOnline = v;
    },
    setStorageEstimate: (usage: number, quota: number, persisted = true) => {
      mockUsage = usage;
      mockQuota = quota;
      mockPersisted = persisted;
    },
  };
}

function buildMockChapterPayload(surahNumber: number, reciterId: string, delayMs = 0) {
  const meta = surahsData.find((s) => s.number === surahNumber) ?? surahsData[107];
  const ayahs = Array.from({ length: meta.numberOfAyahs }, (_, idx) => {
    const numInSurah = idx + 1;
    const globalNum = getGlobalAyahNumber(surahNumber, numInSurah);
    return {
      number: globalNum,
      numberInSurah: numInSurah,
      text: `آية ${numInSurah} من سورة ${meta.name}`,
      audio: `https://cdn.islamic.network/quran/audio/128/${reciterId}/${globalNum}.mp3`,
      page: 600,
    };
  });

  const payload = [
    { edition: { identifier: 'quran-uthmani' }, ayahs },
    {
      edition: { identifier: 'en.sahih' },
      ayahs: ayahs.map((a) => ({ ...a, text: `English translation ${a.numberInSurah}` })),
    },
    {
      edition: { identifier: reciterId },
      ayahs,
    },
    {
      edition: { identifier: 'en.transliteration' },
      ayahs: ayahs.map((a) => ({ ...a, text: `Translit ${a.numberInSurah}` })),
    },
  ];

  const wbw = {
    verses: ayahs.map((a) => ({
      verse_key: `${surahNumber}:${a.numberInSurah}`,
      words: [
        {
          id: a.number * 10 + 1,
          position: 1,
          text_uthmani: 'بِسْمِ',
          char_type_name: 'word',
          translation: { text: 'In the name' },
          transliteration: { text: 'Bismi' },
        },
      ],
    })),
  };

  return { payload, wbw, delayMs };
}

describe('Offline Qur’an Engine V2 (lib/offline)', () => {
  let kvBackend: ReturnType<typeof createMemoryKeyValBackend>;
  let env: ReturnType<typeof installBrowserEnvironmentMocks>;

  beforeEach(() => {
    vi.restoreAllMocks();
    kvBackend = createMemoryKeyValBackend();
    setCustomKeyValBackend(kvBackend);
    resetMigrationLockForTests();
    env = installBrowserEnvironmentMocks();
  });

  /* ── 1. Juz Catalog & Canonical Bounds ── */
  describe('JUZ_CATALOG & size estimation math', () => {
    it('covers all 30 Juz cleanly from 1:1 to 114:6 summing to 6,236 ayahs with no gaps', () => {
      expect(JUZ_CATALOG).toHaveLength(30);
      expect(JUZ_CATALOG[0].segments[0]).toEqual({ surah: 1, startAyah: 1, endAyah: 7 });
      const lastJuz = JUZ_CATALOG[29];
      const lastSegment = lastJuz.segments[lastJuz.segments.length - 1];
      expect(lastSegment).toEqual({ surah: 114, startAyah: 1, endAyah: 6 });

      const expectedTotal = surahsData.reduce((acc, s) => acc + s.numberOfAyahs, 0);
      expect(expectedTotal).toBe(6236);

      const juzTotal = JUZ_CATALOG.reduce((acc, j) => acc + j.totalAyahs, 0);
      expect(juzTotal).toBe(6236);
    });

    it('computes global ayah offsets and byte estimates accurately', () => {
      expect(getGlobalAyahNumber(1, 1)).toBe(1);
      expect(getGlobalAyahNumber(2, 1)).toBe(8);
      expect(getGlobalAyahNumber(114, 6)).toBe(6236);

      // Surah 108 has 3 ayahs: 3 * (78_000 + 1_200)
      expect(estimateDownloadSizeBytes(3, true)).toBe(237_600);
      expect(estimateDownloadSizeBytes(3, false)).toBe(234_000);
      expect(formatBytes(estimateDownloadSizeBytes(6236, true))).toContain('MB');
    });
  });

  /* ── 2. Retry with Exponential Backoff & Jitter ── */
  describe('retryWithBackoff & calculateBackoffDelayMs', () => {
    it('computes exponential backoff within equal-jitter bounds', () => {
      expect(calculateBackoffDelayMs(0, { baseDelayMs: 100, random: () => 0 })).toBe(50);
      expect(calculateBackoffDelayMs(0, { baseDelayMs: 100, random: () => 1 })).toBe(100);
      expect(calculateBackoffDelayMs(2, { baseDelayMs: 100, random: () => 1 })).toBe(400);
      expect(
        calculateBackoffDelayMs(10, { baseDelayMs: 400, maxDelayMs: 2000, random: () => 1 }),
      ).toBe(2000);
    });

    it('retries transient HTTP 503 failures and succeeds once recovered', async () => {
      let attempts = 0;
      const result = await retryWithBackoff(
        async () => {
          attempts++;
          if (attempts < 3) throw new Error('HTTP 503 service unavailable');
          return 'ok';
        },
        { maxRetries: 3, baseDelayMs: 1 },
      );

      expect(result).toBe('ok');
      expect(attempts).toBe(3);
    });

    it('does NOT retry AbortError, QuotaExceededError, or HTTP 404 (removed upstream)', async () => {
      let abortedCalls = 0;
      await expect(
        retryWithBackoff(
          async () => {
            abortedCalls++;
            throw new DOMException('Aborted', 'AbortError');
          },
          { maxRetries: 3, baseDelayMs: 1 },
        ),
      ).rejects.toThrow();
      expect(abortedCalls).toBe(1);

      let quotaCalls = 0;
      await expect(
        retryWithBackoff(
          async () => {
            quotaCalls++;
            throw new QuotaExceededDownloadError();
          },
          { maxRetries: 3, baseDelayMs: 1 },
        ),
      ).rejects.toThrow(/quota/i);
      expect(quotaCalls).toBe(1);

      let notFoundCalls = 0;
      await expect(
        retryWithBackoff(
          async () => {
            notFoundCalls++;
            throw new Error('HTTP 404 reciter track removed');
          },
          { maxRetries: 3, baseDelayMs: 1 },
        ),
      ).rejects.toThrow(/404/);
      expect(notFoundCalls).toBe(1);
    });
  });

  /* ── 3. Audio Blob Validation ── */
  describe('validateAudioBlob integrity checks', () => {
    it('rejects empty, tiny, HTML, JSON, or size-mismatched payloads', async () => {
      expect((await validateAudioBlob(new Blob([new Uint8Array(64)]))).valid).toBe(false);

      const htmlBytes = new TextEncoder().encode('<!DOCTYPE html><html>404</html>'.padEnd(320, ' '));
      expect((await validateAudioBlob(new Blob([htmlBytes], { type: 'text/html' }))).valid).toBe(false);

      const jsonBytes = new TextEncoder().encode(JSON.stringify({ error: 'rate limit' }).padEnd(320, ' '));
      expect((await validateAudioBlob(new Blob([jsonBytes]))).valid).toBe(false);

      const validMp3 = new Blob([createValidMp3Bytes(512)], { type: 'audio/mpeg' });
      expect((await validateAudioBlob(validMp3, 1024)).valid).toBe(false);
    });

    it('accepts valid MPEG frame sync and ID3 audio blobs', async () => {
      const mpeg = new Blob([createValidMp3Bytes(512)], { type: 'audio/mpeg' });
      expect((await validateAudioBlob(mpeg, 512)).valid).toBe(true);

      const id3 = new Blob([createId3Mp3Bytes(512)], { type: 'audio/mpeg' });
      expect((await validateAudioBlob(id3, 512)).valid).toBe(true);
    });
  });

  /* ── 4. Resumable Chunked HTTP Range Downloads ── */
  describe('downloadAudioResumable (HTTP 206 / 416 Range fallback)', () => {
    it('persists partial chunks across abort and resumes from saved byte offset using Range + If-Range', async () => {
      const fullData = createValidMp3Bytes(900);
      const url = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6204.mp3';
      const seenRanges: (string | null)[] = [];
      const seenIfRanges: (string | null)[] = [];

      const abortCtrl1 = new AbortController();
      let requestCount = 0;

      const fakeFetch: typeof fetch = async (_input, init) => {
        const headers = new Headers(init?.headers);
        seenRanges.push(headers.get('Range'));
        seenIfRanges.push(headers.get('If-Range'));
        requestCount++;

        if (requestCount === 1) {
          // Deliver first 400 bytes, then caller aborts before second chunk
          abortCtrl1.abort();
          return new Response(fullData.slice(0, 400), {
            status: 206,
            headers: {
              'Content-Range': 'bytes 0-399/900',
              'Content-Type': 'audio/mpeg',
              ETag: '"etag-ayah-6204"',
            },
          });
        }

        // Second session resumes at bytes=400-799 and 800-899
        const range = headers.get('Range') || '';
        const match = range.match(/bytes=(\d+)-(\d+)/);
        const start = match ? Number(match[1]) : 0;
        const end = match ? Math.min(fullData.length - 1, Number(match[2])) : fullData.length - 1;
        return new Response(fullData.slice(start, end + 1), {
          status: 206,
          headers: {
            'Content-Range': `bytes ${start}-${end}/${fullData.length}`,
            'Content-Type': 'audio/mpeg',
            ETag: '"etag-ayah-6204"',
          },
        });
      };

      // Run 1: paused/aborted right after receiving chunk 0-399
      await expect(
        downloadAudioResumable({
          canonicalUrl: url,
          reciterId: 'ar.alafasy',
          surahNumber: 108,
          ayahNumber: 1,
          chunkSizeBytes: 400,
          maxRetries: 0,
          baseDelayMs: 1,
          signal: abortCtrl1.signal,
          fetchImpl: fakeFetch,
        }),
      ).rejects.toThrow();

      // Run 2: resumes automatically from offset 400 with If-Range ETag!
      const res = await downloadAudioResumable({
        canonicalUrl: url,
        reciterId: 'ar.alafasy',
        surahNumber: 108,
        ayahNumber: 1,
        chunkSizeBytes: 400,
        maxRetries: 1,
        baseDelayMs: 1,
        fetchImpl: fakeFetch,
      });

      expect(res.byteLength).toBe(900);
      expect(seenRanges).toEqual(['bytes=0-399', 'bytes=400-799', 'bytes=800-1199']);
      expect(seenIfRanges[1]).toBe('"etag-ayah-6204"');

      const cached = await getCachedAudioBlob(url);
      expect(cached?.size).toBe(900);
    });

    it('recovers from HTTP 416 Range Not Satisfiable by resetting state cleanly', async () => {
      const fullData = createValidMp3Bytes(600);
      const url = 'https://cdn.islamic.network/quran/audio/128/ar.husary/6205.mp3';
      let calls = 0;

      const fakeFetch: typeof fetch = async () => {
        calls++;
        if (calls === 1) {
          return new Response(null, { status: 416 });
        }
        return new Response(fullData, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(fullData.length),
          },
        });
      };

      const res = await downloadAudioResumable({
        canonicalUrl: url,
        reciterId: 'ar.husary',
        surahNumber: 108,
        ayahNumber: 2,
        chunkSizeBytes: 512,
        maxRetries: 1,
        baseDelayMs: 1,
        fetchImpl: fakeFetch,
      });

      expect(res.byteLength).toBe(600);
      expect(calls).toBe(2);
    });
  });

  /* ── 5. Schema Migration (V1 -> V2 & Idempotency) ── */
  describe('migrateOfflineSchema', () => {
    it('migrates legacy V1 IDB surahs + localStorage registry to V2 and remains idempotent', async () => {
      const surah108 = surahsData.find((s) => s.number === 108)!;
      const legacySource: LegacyV1Source = {
        surahs: [
          {
            surahNumber: 108,
            surah: {
              number: surah108.number,
              name: surah108.name,
              englishName: surah108.englishName,
              englishNameTranslation: surah108.englishNameTranslation,
              numberOfAyahs: surah108.numberOfAyahs,
              revelationType: surah108.revelationType as 'Meccan' | 'Medinan',
            },
            verses: [
              {
                number: 1,
                arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
                translation: 'Indeed, We have granted you al-Kawthar.',
                audio: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6205.mp3',
              },
            ],
            savedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        metaRegistry: {
          '108:ar.alafasy': {
            surahNumber: 108,
            surahName: surah108.name,
            surahEnglishName: surah108.englishName,
            numberOfAyahs: 3,
            reciterId: 'ar.alafasy',
            reciterName: 'Mishary Rashid Alafasy',
            textDownloaded: true,
            audioDownloaded: true,
            sizeBytes: 120_000,
            downloadedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      };

      const firstRun = await migrateOfflineSchema(legacySource);
      expect(firstRun.migrated).toBe(true);
      expect(firstRun.fromVersion).toBe(1);
      expect(firstRun.toVersion).toBe(OFFLINE_SCHEMA_VERSION);

      const textPack = await getSurahTextPack(108);
      expect(textPack?.surahNumber).toBe(108);
      expect(textPack?.verses).toHaveLength(1);

      const manifest = await getAudioManifest(108, 'ar.alafasy');
      expect(manifest?.complete).toBe(true);
      expect(manifest?.updateAvailable).toBe(true);

      // Re-running without override must be a no-op
      const secondRun = await migrateOfflineSchema();
      expect(secondRun.migrated).toBe(false);
      expect(secondRun.fromVersion).toBe(OFFLINE_SCHEMA_VERSION);
    });

    it('initializes clean V2 schema even when no legacy data exists', async () => {
      const res = await migrateOfflineSchema({ surahs: [], metaRegistry: {} });
      expect(res).toEqual({
        migrated: true,
        fromVersion: 0,
        toVersion: OFFLINE_SCHEMA_VERSION,
      });
    });
  });

  /* ── 6. Queue Concurrency, Pause/Resume/Cancel, Interrupted Job Restore, Purge ── */
  describe('OfflineQuranDownloadManager queue, concurrency & purge lifecycle', () => {
    it('enforces concurrency limit (default 3) while downloading multiple ayahs in parallel', async () => {
      let inFlightAudio = 0;
      let maxInFlightAudio = 0;

      const fakeFetch: typeof fetch = async (input) => {
        const url = String(input);
        if (url.includes('resource=chapter')) {
          const num = Number(new URL(url, 'http://localhost').searchParams.get('number') || 110);
          return new Response(JSON.stringify(buildMockChapterPayload(num, 'ar.alafasy').payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('resource=wbw')) {
          return new Response(JSON.stringify(buildMockChapterPayload(110, 'ar.alafasy').wbw), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        inFlightAudio++;
        maxInFlightAudio = Math.max(maxInFlightAudio, inFlightAudio);
        await new Promise((r) => setTimeout(r, 15));
        inFlightAudio--;

        const audioBytes = createValidMp3Bytes(512);
        return new Response(audioBytes, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(audioBytes.length),
          },
        });
      };

      const manager = new OfflineQuranDownloadManager({
        fetchImpl: fakeFetch,
        concurrency: 3,
        baseDelayMs: 1,
      });

      // Surah 1 (7 ayahs) -> with concurrency 3 we expect parallel workers capped cleanly at 3
      await manager.queueSurah(1, 'ar.alafasy', 'en.sahih');
      await new Promise((r) => setTimeout(r, 150));

      expect(maxInFlightAudio).toBeLessThanOrEqual(3);
      expect(maxInFlightAudio).toBeGreaterThanOrEqual(2);

      const state = manager.getSurahDownloadState(1, 'ar.alafasy');
      expect(state.state).toBe('downloaded');
      expect(state.manifest?.packVersion).toBe(OFFLINE_PACK_VERSION);
      expect(state.manifest?.completedAyahNumbers).toHaveLength(7);

      const tp = await getSurahTextPack(1);
      expect(tp?.wbw?.[1]?.[0]?.translation).toBe('In the name');
    });

    it('supports Pause -> Resume -> Cancel for Surah and preserves completed ayah progress', async () => {
      let releaseAyahGate: (() => void) | null = null;
      let ayahFetchCount = 0;

      const fakeFetch: typeof fetch = async (input, init) => {
        const url = String(input);
        if (url.includes('resource=chapter')) {
          return new Response(JSON.stringify(buildMockChapterPayload(108, 'ar.minshawi').payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('resource=wbw')) {
          return new Response(JSON.stringify(buildMockChapterPayload(108, 'ar.minshawi').wbw), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        ayahFetchCount++;
        if (ayahFetchCount >= 2 && !releaseAyahGate) {
          // Hold on 2nd ayah until paused or aborted
          await new Promise<void>((resolve, reject) => {
            releaseAyahGate = resolve;
            init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
          });
        }

        const audioBytes = createValidMp3Bytes(512);
        return new Response(audioBytes, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(audioBytes.length),
          },
        });
      };

      const manager = new OfflineQuranDownloadManager({
        fetchImpl: fakeFetch,
        concurrency: 1,
        baseDelayMs: 1,
      });

      const job = await manager.queueSurah(108, 'ar.minshawi', 'en.sahih');
      await new Promise((r) => setTimeout(r, 40));

      // Pause mid-download after Ayah 1 completed
      await manager.pauseJob(job.id);
      let status = manager.getSurahDownloadState(108, 'ar.minshawi');
      expect(status.state).toBe('paused');
      expect(status.manifest?.completedAyahNumbers).toContain(1);

      // Resume and let remaining ayahs complete cleanly
      releaseAyahGate = () => {};
      await manager.resumeJob(job.id);
      await new Promise((r) => setTimeout(r, 60));

      status = manager.getSurahDownloadState(108, 'ar.minshawi');
      expect(status.state).toBe('downloaded');
      expect(status.manifest?.completedAyahNumbers).toEqual([1, 2, 3]);

      // Queue another Surah & cancel immediately -> orphaned text pack must also be cleaned up
      const secondJob = await manager.queueSurah(112, 'ar.minshawi', 'en.sahih');
      await manager.cancelJob(secondJob.id);
      const snap = await manager.getSnapshot();
      expect(snap.jobs.some((j) => j.id === secondJob.id)).toBe(false);
      expect(await getSurahTextPack(112)).toBeNull();
    });

    it('runs the same download + offline resolution path in Electron desktop runtime without Service Worker / Background Fetch', async () => {
      const win = window as unknown as {
        dhikrlyDesktop?: { isDesktop?: boolean };
        BackgroundFetchManager?: unknown;
      };
      const prevDesktop = win.dhikrlyDesktop;
      const prevBgFetch = win.BackgroundFetchManager;

      try {
        // Even if Chromium exposes BackgroundFetchManager, Electron disables SW/BackgroundFetch
        win.dhikrlyDesktop = { isDesktop: true };
        win.BackgroundFetchManager = function MockBgFetch() {};
        expect(isBackgroundFetchSupported()).toBe(false);

        const fakeFetch: typeof fetch = async (input) => {
          const url = String(input);
          if (url.includes('resource=chapter')) {
            return new Response(
              JSON.stringify(buildMockChapterPayload(114, 'ar.alafasy').payload),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          if (url.includes('resource=wbw')) {
            return new Response(JSON.stringify({ verses: [] }), { status: 200 });
          }
          const bytes = createValidMp3Bytes(512);
          return new Response(bytes, {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(bytes.length) },
          });
        };

        const manager = new OfflineQuranDownloadManager({
          fetchImpl: fakeFetch,
          concurrency: 2,
          baseDelayMs: 1,
        });

        await manager.queueSurah(114, 'ar.alafasy', 'en.sahih');
        for (let i = 0; i < 30; i++) {
          if (manager.getSurahDownloadState(114, 'ar.alafasy').state === 'downloaded') break;
          await new Promise((r) => setTimeout(r, 15));
        }

        const state = manager.getSurahDownloadState(114, 'ar.alafasy');
        expect(state.state).toBe('downloaded');

        // Verify offline resolution without Service Worker
        env.setOnline(false);
        const ayahUrl = state.manifest?.audioUrls[1];
        expect(ayahUrl).toBeTruthy();
        const blob = await getCachedAudioBlob(ayahUrl!);
        expect(blob).not.toBeNull();
        expect(blob!.size).toBe(512);
      } finally {
        win.dhikrlyDesktop = prevDesktop;
        win.BackgroundFetchManager = prevBgFetch;
      }
    });

    it('refuses starting new downloads when device is offline and pauses interrupted jobs on init()', async () => {
      env.setOnline(false);

      // Simulate an active downloading job persisted from an abruptly closed browser tab
      const interruptedJob: DownloadJobRecord = {
        id: 'surah:108:ar.alafasy',
        unitType: 'surah',
        targetNumber: 108,
        label: 'Surah 108 · Al-Kawthar',
        reciterId: 'ar.alafasy',
        reciterName: 'Mishary Rashid Alafasy',
        translationId: 'en.sahih',
        status: 'downloading',
        surahNumbers: [108],
        totalAyahs: 3,
        completedAyahs: 1,
        bytesDownloaded: 512,
        estimatedTotalBytes: 237_600,
        percent: 33,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await savePersistedJobs([interruptedJob]);

      const manager = new OfflineQuranDownloadManager({ baseDelayMs: 1 });
      await expect(manager.queueSurah(112, 'ar.alafasy', 'en.sahih')).rejects.toThrow(/offline/i);

      const restoredJobs = await loadPersistedJobs();
      expect(restoredJobs[0].status).toBe('paused');
      expect(restoredJobs[0].error).toMatch(/offline/i);
    });

    it('downloads by Juz unit (filter segments) cleanly', async () => {
      const fakeFetch: typeof fetch = async (input) => {
        const url = String(input);
        if (url.includes('resource=chapter')) {
          const num = Number(new URL(url, 'http://localhost').searchParams.get('number') || 1);
          return new Response(JSON.stringify(buildMockChapterPayload(num, 'ar.husary').payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('resource=wbw')) {
          return new Response(JSON.stringify({ verses: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        const bytes = createValidMp3Bytes(320);
        return new Response(bytes, {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(bytes.length) },
        });
      };

      const manager = new OfflineQuranDownloadManager({
        fetchImpl: fakeFetch,
        concurrency: 3,
        baseDelayMs: 1,
      });

      const juz30 = getJuzInfo(30)!;
      const job = await manager.queueJuz(30, 'ar.husary', 'en.sahih');
      expect(job.unitType).toBe('juz');
      expect(job.totalAyahs).toBe(juz30.totalAyahs);

      // Wait briefly for all 37 short Surahs of Juz 30 to complete
      for (let i = 0; i < 40; i++) {
        const st = manager.getJuzDownloadState(30, 'ar.husary');
        if (st.state === 'downloaded') break;
        await new Promise((r) => setTimeout(r, 25));
      }

      const juzState = manager.getJuzDownloadState(30, 'ar.husary');
      expect(juzState.state).toBe('downloaded');
      expect(juzState.completedAyahs).toBe(juz30.totalAyahs);
    });

    it('detects CacheStorage eviction (iOS Safari) and re-marks Surah as not downloaded', async () => {
      const audio1 = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6205.mp3';
      const audio2 = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6206.mp3';
      const blob = new Blob([createValidMp3Bytes(512)], { type: 'audio/mpeg' });
      await putCachedAudioBlob(audio1, blob);
      await putCachedAudioBlob(audio2, blob);

      const manifest: SurahAudioManifestV2 = {
        schemaVersion: OFFLINE_SCHEMA_VERSION,
        packVersion: OFFLINE_PACK_VERSION,
        surahNumber: 108,
        surahName: 'الكوثر',
        surahEnglishName: 'Al-Kawthar',
        numberOfAyahs: 3,
        reciterId: 'ar.alafasy',
        reciterName: 'Mishary Rashid Alafasy',
        completedAyahNumbers: [1, 2],
        audioUrls: { 1: audio1, 2: audio2 },
        totalBytes: 1024,
        complete: false,
        downloadedAt: new Date().toISOString(),
      };
      await saveAudioManifest({ ...manifest, numberOfAyahs: 2, complete: true });

      // Simulate OS evicting all cached audio entries for this reciter
      await env.cacheStorage.delete(OFFLINE_QURAN_AUDIO_CACHE);

      const check = await verifyOfflineIntegrity();
      expect(check.evictedCount).toBe(2);
      expect(await getAudioManifest(108, 'ar.alafasy')).toBeNull();
    });

    it('computes accurate storage inspector stats, handles upstream reciter removals, and purges cleanly', async () => {
      const fakeFetch: typeof fetch = async (input) => {
        const url = String(input);
        if (url.includes('resource=chapter')) {
          const params = new URL(url, 'http://localhost').searchParams;
          const num = Number(params.get('number') || 108);
          const reciter = params.get('reciter') || 'ar.alafasy';
          return new Response(JSON.stringify(buildMockChapterPayload(num, reciter).payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('resource=wbw')) {
          return new Response(JSON.stringify({ verses: [] }), { status: 200 });
        }
        const bytes = createValidMp3Bytes(512);
        return new Response(bytes, {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(bytes.length) },
        });
      };

      const manager = new OfflineQuranDownloadManager({
        fetchImpl: fakeFetch,
        concurrency: 3,
        baseDelayMs: 1,
      });

      // Download Surah 108 for TWO reciters
      await manager.queueSurah(108, 'ar.alafasy', 'en.sahih');
      await manager.queueSurah(108, 'ar.retired_reciter', 'en.sahih');
      await new Promise((r) => setTimeout(r, 120));

      env.setStorageEstimate(4096, 100 * 1024 * 1024, true);
      const snapWithActiveCatalog = await computeStorageInspector([
        {
          identifier: 'ar.alafasy',
          language: 'ar',
          name: 'Alafasy',
          englishName: 'Mishary Rashid Alafasy',
          format: 'audio',
          type: 'versebyverse',
        },
      ]);

      expect(snapWithActiveCatalog.estimateUsageBytes).toBe(4096);
      expect(snapWithActiveCatalog.estimateQuotaBytes).toBe(100 * 1024 * 1024);
      expect(snapWithActiveCatalog.isPersisted).toBe(true);
      expect(snapWithActiveCatalog.completeSurahsCount).toBe(2);

      const retiredBucket = snapWithActiveCatalog.byReciter.find(
        (r) => r.reciterId === 'ar.retired_reciter',
      );
      expect(retiredBucket?.unavailableUpstream).toBe(true);

      // Purge ONLY ar.retired_reciter -> Surah 108 text pack MUST remain because ar.alafasy still uses it
      await manager.purgeSurah(108, 'ar.retired_reciter');
      expect(await getAudioManifest(108, 'ar.retired_reciter')).toBeNull();
      expect(await getSurahTextPack(108)).not.toBeNull();

      // Now purge ar.alafasy too -> unreferenced text pack MUST also be deleted!
      await manager.purgeSurah(108, 'ar.alafasy');
      expect(await getAudioManifest(108, 'ar.alafasy')).toBeNull();
      expect(await getSurahTextPack(108)).toBeNull();

      // Purge all cleanup check
      await manager.queueSurah(112, 'ar.husary', 'en.sahih');
      await new Promise((r) => setTimeout(r, 80));
      await manager.purgeAll();

      expect(await getAllAudioManifests()).toHaveLength(0);
      expect(await getAllSurahTextPacks()).toHaveLength(0);
      expect(localStorage.getItem(LEGACY_V1_META_KEY)).toBeNull();
    });

    it('updateUpstreamReciters is idempotent and skips writes/broadcasts when unchanged', async () => {
      const manager = new OfflineQuranDownloadManager({ baseDelayMs: 1 });
      await manager.init();

      let callbackCount = 0;
      const unsubscribe = manager.subscribe(() => {
        callbackCount++;
      });
      await new Promise((r) => setTimeout(r, 20));
      expect(callbackCount).toBe(1); // initial subscribe delivery only

      const setSpy = vi.spyOn(kvBackend, 'set');
      const changedDefault = await manager.updateUpstreamReciters([...DEFAULT_RECITERS]);
      expect(changedDefault).toBe(false);
      expect(setSpy).not.toHaveBeenCalled();
      expect(callbackCount).toBe(1);

      const extendedCatalog = [
        ...DEFAULT_RECITERS,
        {
          identifier: 'ar.hudhaify',
          language: 'ar',
          name: 'علي الحذيفي',
          englishName: 'Ali Al-Hudhaify',
          format: 'audio',
          type: 'versebyverse',
        },
      ];
      const changedAdded = await manager.updateUpstreamReciters(extendedCatalog);
      expect(changedAdded).toBe(true);
      expect(setSpy).toHaveBeenCalledWith('catalog:reciters', expect.any(Array));
      expect(callbackCount).toBe(2);

      // Calling again with identical values must no-op
      setSpy.mockClear();
      const changedRepeat = await manager.updateUpstreamReciters([...extendedCatalog]);
      expect(changedRepeat).toBe(false);
      expect(setSpy).not.toHaveBeenCalled();
      expect(callbackCount).toBe(2);

      unsubscribe();
    });

    it('suppresses stale out-of-order snapshot broadcasts when storage estimate resolves late', async () => {
      const estimateGate = { release: () => {} };
      let estimateCall = 0;
      const origEstimate = navigator.storage.estimate.bind(navigator.storage);
      vi.spyOn(navigator.storage, 'estimate').mockImplementation(async () => {
        estimateCall++;
        if (estimateCall === 2) {
          // Hold the authoritative snapshot triggered when the job starts downloading
          await new Promise<void>((resolve) => {
            estimateGate.release = resolve;
          });
        }
        return origEstimate();
      });

      const fakeFetch: typeof fetch = async (input, init) => {
        const url = String(input);
        if (url.includes('resource=chapter')) {
          return new Response(JSON.stringify(buildMockChapterPayload(108, 'ar.alafasy').payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('resource=wbw')) {
          return new Response(JSON.stringify({ verses: [] }), { status: 200 });
        }
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      };

      const manager = new OfflineQuranDownloadManager({
        fetchImpl: fakeFetch,
        concurrency: 1,
        baseDelayMs: 1,
      });
      await manager.init();

      const observedStatuses: string[] = [];
      const unsubscribe = manager.subscribe((snap: DownloadManagerSnapshot) => {
        observedStatuses.push(snap.jobs[0]?.status ?? 'none');
      });
      await new Promise((r) => setTimeout(r, 20));
      observedStatuses.length = 0;

      // enqueueUnit -> emitSnapshot(true) triggers estimateCall === 2 which hangs in-flight
      const queuePromise = manager.queueSurah(108, 'ar.alafasy', 'en.sahih');
      await new Promise((r) => setTimeout(r, 20));

      // Pause immediately while earlier snapshot's storage estimate is still resolving!
      await manager.pauseJob('surah:108:ar.alafasy');
      expect(observedStatuses[observedStatuses.length - 1]).toBe('paused');

      // Now unblock the stale earlier estimate promise
      estimateGate.release();
      await queuePromise;
      await new Promise((r) => setTimeout(r, 30));

      // Listener must never revert to 'queued'/'downloading' after 'paused'
      expect(observedStatuses[observedStatuses.length - 1]).toBe('paused');
      expect(observedStatuses.filter((s) => s !== 'paused')).toEqual([]);

      unsubscribe();
    });

    it('buildStorageInspectorSnapshot preserves explicit estimate usage and aggregates breakdown', () => {
      const explicitSnap = buildStorageInspectorSnapshot({
        textPacks: [
          {
            schemaVersion: OFFLINE_SCHEMA_VERSION,
            packVersion: OFFLINE_PACK_VERSION,
            surahNumber: 1,
            surah: surahsData[0],
            verses: [],
            translationId: 'en.sahih',
            sizeBytes: 1200,
            downloadedAt: '2026-11-09T00:00:00.000Z',
          },
        ],
        audioManifests: [
          {
            schemaVersion: OFFLINE_SCHEMA_VERSION,
            packVersion: OFFLINE_PACK_VERSION,
            surahNumber: 1,
            surahName: 'الفاتحة',
            surahEnglishName: 'Al-Fatihah',
            numberOfAyahs: 7,
            reciterId: 'ar.alafasy',
            reciterName: 'Mishary Rashid Alafasy',
            completedAyahNumbers: [1, 2, 3, 4, 5, 6, 7],
            audioUrls: {},
            totalBytes: 2400,
            complete: true,
            downloadedAt: '2026-11-09T00:00:00.000Z',
          },
        ],
        catalog: [...DEFAULT_RECITERS],
        upstreamReciters: [...DEFAULT_RECITERS],
        estimateOverride: { usage: 4096, quota: 100_000, persisted: true },
      });

      expect(explicitSnap.textBytes).toBe(1200);
      expect(explicitSnap.audioBytes).toBe(2400);
      expect(explicitSnap.totalOfflineQuranBytes).toBe(3600);
      expect(explicitSnap.estimateUsageBytes).toBe(4096);
      expect(explicitSnap.freeBytes).toBe(95904);
      expect(explicitSnap.completeSurahsCount).toBe(1);

      const fallbackSnap = buildStorageInspectorSnapshot({
        textPacks: [],
        audioManifests: [
          {
            schemaVersion: OFFLINE_SCHEMA_VERSION,
            packVersion: OFFLINE_PACK_VERSION,
            surahNumber: 108,
            surahName: 'الكوثر',
            surahEnglishName: 'Al-Kawthar',
            numberOfAyahs: 3,
            reciterId: 'ar.retired',
            reciterName: 'Retired Qari',
            completedAyahNumbers: [1, 2, 3],
            audioUrls: {},
            totalBytes: 900,
            complete: true,
            downloadedAt: '2026-11-09T00:00:00.000Z',
          },
        ],
        catalog: [...DEFAULT_RECITERS],
        upstreamReciters: [...DEFAULT_RECITERS],
        estimateOverride: { persisted: false },
      });

      expect(fallbackSnap.estimateUsageBytes).toBe(900);
      expect(fallbackSnap.byReciter[0]?.unavailableUpstream).toBe(true);
    });
  });
});

