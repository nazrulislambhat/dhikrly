import {
  clear as idbClear,
  createStore,
  del as idbDel,
  get as idbGet,
  keys as idbKeys,
  set as idbSet,
  type UseStore,
} from 'idb-keyval';
import surahsData from '@/data/surahs.json';
import {
  DEFAULT_RECITERS,
  type QuranEdition,
  type QuranSurah,
  type QuranVerse,
} from '@/lib/quran';
import type { QuranWord } from '@/lib/quranWbw';
import {
  LEGACY_V1_AUDIO_CACHE,
  LEGACY_V1_IDB_NAME,
  LEGACY_V1_IDB_STORE,
  LEGACY_V1_META_KEY,
  OFFLINE_PACK_VERSION,
  OFFLINE_QURAN_AUDIO_CACHE,
  OFFLINE_QURAN_IDB_NAME,
  OFFLINE_QURAN_IDB_STORE,
  OFFLINE_SCHEMA_VERSION,
  type ChunkedDownloadState,
  type DownloadJobRecord,
  type NetworkEnvironmentWarning,
  type ReciterStorageBreakdown,
  type SchemaMetaRecord,
  type StorageInspectorSnapshot,
  type SurahAudioManifestV2,
  type SurahTextPackV2,
} from './types';

/* ── Key Prefixes ── */
const KEY_SCHEMA_META = 'meta:schema_version';
const KEY_PREFIX_TEXT = 'pack:text:';
const KEY_PREFIX_AUDIO = 'pack:audio:';
const KEY_PREFIX_CHUNK = 'chunk:';
const KEY_JOBS = 'queue:jobs';
const KEY_RECITER_CATALOG = 'catalog:reciters';

/* ── Configurable Store (Supports Node/Vitest in-memory fallback without fake IDB hangs) ── */
let defaultStoreInstance: UseStore | null = null;
let overrideStore: UseStore | null = null;
const fallbackMemoryMap = new Map<string, unknown>();

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

export function createMemoryKeyValBackend() {
  const map = new Map<string, unknown>();
  return {
    map,
    async get<T>(key: string): Promise<T | undefined> {
      return map.get(key) as T | undefined;
    },
    async set(key: string, val: unknown): Promise<void> {
      map.set(key, val);
    },
    async del(key: string): Promise<void> {
      map.delete(key);
    },
    async keys(): Promise<string[]> {
      return Array.from(map.keys());
    },
    async clear(): Promise<void> {
      map.clear();
    },
  };
}

export type KeyValBackend = ReturnType<typeof createMemoryKeyValBackend>;
let customKvBackend: KeyValBackend | null = null;

export function setCustomKeyValBackend(backend: KeyValBackend | null) {
  customKvBackend = backend;
}

function getIdbStore(): UseStore | null {
  if (overrideStore) return overrideStore;
  if (!hasIndexedDb()) return null;
  if (!defaultStoreInstance) {
    defaultStoreInstance = createStore(OFFLINE_QURAN_IDB_NAME, OFFLINE_QURAN_IDB_STORE);
  }
  return defaultStoreInstance;
}

export function setOverrideIdbStore(store: UseStore | null) {
  overrideStore = store;
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  if (customKvBackend) return customKvBackend.get<T>(key);
  const store = getIdbStore();
  if (!store) return fallbackMemoryMap.get(key) as T | undefined;
  try {
    return await idbGet<T>(key, store);
  } catch {
    return undefined;
  }
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  if (customKvBackend) return customKvBackend.set(key, value);
  const store = getIdbStore();
  if (!store) {
    fallbackMemoryMap.set(key, value);
    return;
  }
  await idbSet(key, value, store);
}

export async function kvDel(key: string): Promise<void> {
  if (customKvBackend) return customKvBackend.del(key);
  const store = getIdbStore();
  if (!store) {
    fallbackMemoryMap.delete(key);
    return;
  }
  try {
    await idbDel(key, store);
  } catch {
    // ignore missing
  }
}

export async function kvKeys(): Promise<string[]> {
  if (customKvBackend) return customKvBackend.keys();
  const store = getIdbStore();
  if (!store) return Array.from(fallbackMemoryMap.keys());
  try {
    const all = await idbKeys(store);
    return all.map((k) => String(k));
  } catch {
    return [];
  }
}

export async function kvClear(): Promise<void> {
  if (customKvBackend) return customKvBackend.clear();
  const store = getIdbStore();
  if (!store) {
    fallbackMemoryMap.clear();
    return;
  }
  try {
    await idbClear(store);
  } catch {
    // ignore
  }
}

/* ── Key Builders ── */

export function textPackKey(surahNumber: number): string {
  return `${KEY_PREFIX_TEXT}${surahNumber}`;
}

export function audioManifestKey(surahNumber: number, reciterId: string): string {
  return `${KEY_PREFIX_AUDIO}${surahNumber}:${reciterId}`;
}

export function makeRegistryKey(surahNumber: number, reciterId: string): string {
  return `${surahNumber}:${reciterId}`;
}

export function chunkStateKey(url: string): string {
  // Simple FNV-1a 32-bit hash for safe deterministic key length
  let hash = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${KEY_PREFIX_CHUNK}${(hash >>> 0).toString(16)}`;
}

/* ── Schema Versioning & V1 -> V2 Migration ── */

export interface LegacyV1Source {
  surahs: { surahNumber: number; surah: QuranSurah; verses: QuranVerse[]; savedAt?: string }[];
  metaRegistry: Record<
    string,
    {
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
  >;
}

async function readLegacyV1FromBrowser(): Promise<LegacyV1Source> {
  const result: LegacyV1Source = { surahs: [], metaRegistry: {} };
  if (typeof window === 'undefined') return result;

  try {
    const rawMeta = localStorage.getItem(LEGACY_V1_META_KEY);
    if (rawMeta) {
      result.metaRegistry = JSON.parse(rawMeta) || {};
    }
  } catch {
    // ignore corrupt legacy meta
  }

  if (typeof indexedDB !== 'undefined') {
    try {
      const legacySurahs = await new Promise<LegacyV1Source['surahs']>((resolve) => {
        const openReq = indexedDB.open(LEGACY_V1_IDB_NAME);
        openReq.onerror = () => resolve([]);
        openReq.onsuccess = () => {
          const db = openReq.result;
          if (!db.objectStoreNames.contains(LEGACY_V1_IDB_STORE)) {
            db.close();
            resolve([]);
            return;
          }
          const tx = db.transaction(LEGACY_V1_IDB_STORE, 'readonly');
          const store = tx.objectStore(LEGACY_V1_IDB_STORE);
          const getAllReq = store.getAll();
          getAllReq.onsuccess = () => {
            db.close();
            resolve(Array.isArray(getAllReq.result) ? getAllReq.result : []);
          };
          getAllReq.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      });
      result.surahs = legacySurahs;
    } catch {
      // ignore if legacy IDB doesn't exist
    }
  }

  return result;
}

let migrationPromise: Promise<{ migrated: boolean; fromVersion: number; toVersion: number }> | null =
  null;

export function resetMigrationLockForTests() {
  migrationPromise = null;
}

export async function migrateOfflineSchema(
  legacyOverride?: LegacyV1Source,
): Promise<{ migrated: boolean; fromVersion: number; toVersion: number }> {
  if (migrationPromise && !legacyOverride) return migrationPromise;

  const run = async () => {
    const existingMeta = await kvGet<SchemaMetaRecord>(KEY_SCHEMA_META);
    const currentVersion = existingMeta?.version ?? 0;

    if (currentVersion >= OFFLINE_SCHEMA_VERSION) {
      return {
        migrated: false,
        fromVersion: currentVersion,
        toVersion: OFFLINE_SCHEMA_VERSION,
      };
    }

    const legacy = legacyOverride ?? (await readLegacyV1FromBrowser());
    const hasLegacyData =
      legacy.surahs.length > 0 || Object.keys(legacy.metaRegistry).length > 0;
    const fromVersion = currentVersion > 0 ? currentVersion : hasLegacyData ? 1 : 0;

    // 1. Migrate legacy Surah text rows to SurahTextPackV2
    for (const legacyRow of legacy.surahs) {
      if (!legacyRow || !legacyRow.surahNumber) continue;
      const existingV2 = await kvGet<SurahTextPackV2>(textPackKey(legacyRow.surahNumber));
      if (!existingV2) {
        const serializedSize = new Blob([
          JSON.stringify({ surah: legacyRow.surah, verses: legacyRow.verses || [] }),
        ]).size;
        const pack: SurahTextPackV2 = {
          schemaVersion: OFFLINE_SCHEMA_VERSION,
          packVersion: '1.0.0-migrated',
          surahNumber: legacyRow.surahNumber,
          surah: legacyRow.surah,
          translationId: 'en.sahih',
          verses: legacyRow.verses || [],
          sizeBytes: serializedSize,
          downloadedAt: legacyRow.savedAt || new Date().toISOString(),
        };
        await kvSet(textPackKey(legacyRow.surahNumber), pack);
      }
    }

    // 2. Copy CacheStorage audio entries from v1 cache to v2 cache if running in browser
    if (typeof window !== 'undefined' && 'caches' in window && !legacyOverride) {
      try {
        const hasV1Cache = await caches.has(LEGACY_V1_AUDIO_CACHE);
        if (hasV1Cache) {
          const oldCache = await caches.open(LEGACY_V1_AUDIO_CACHE);
          const newCache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
          const requests = await oldCache.keys();
          for (const req of requests) {
            const match = await oldCache.match(req);
            if (match && !(await newCache.match(req))) {
              await newCache.put(req, match.clone());
            }
          }
          await caches.delete(LEGACY_V1_AUDIO_CACHE);
        }
      } catch {
        // non-fatal
      }
    }

    // 3. Migrate legacy metadata registry entries into SurahAudioManifestV2
    for (const meta of Object.values(legacy.metaRegistry)) {
      if (!meta || !meta.surahNumber || !meta.reciterId) continue;
      const key = audioManifestKey(meta.surahNumber, meta.reciterId);
      const existingManifest = await kvGet<SurahAudioManifestV2>(key);
      if (!existingManifest) {
        const matchingText = await kvGet<SurahTextPackV2>(textPackKey(meta.surahNumber));
        const audioUrls: Record<number, string> = {};
        const completedAyahNumbers: number[] = [];
        if (matchingText?.verses) {
          for (const v of matchingText.verses) {
            if (v.audio) {
              audioUrls[v.number] = v.audio;
              if (meta.audioDownloaded) completedAyahNumbers.push(v.number);
            }
          }
        }
        const manifest: SurahAudioManifestV2 = {
          schemaVersion: OFFLINE_SCHEMA_VERSION,
          packVersion: '1.0.0-migrated',
          surahNumber: meta.surahNumber,
          surahName: meta.surahName,
          surahEnglishName: meta.surahEnglishName,
          numberOfAyahs: meta.numberOfAyahs,
          reciterId: meta.reciterId,
          reciterName: meta.reciterName,
          completedAyahNumbers,
          audioUrls,
          totalBytes: meta.sizeBytes || 0,
          complete: Boolean(meta.audioDownloaded),
          updateAvailable: true, // mark migrated packs eligible for metadata upgrade (WBW + translit)
          downloadedAt: meta.downloadedAt || new Date().toISOString(),
        };
        await kvSet(key, manifest);
      }
    }

    // 4. Clean legacy localStorage marker
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && !legacyOverride) {
      try {
        localStorage.removeItem(LEGACY_V1_META_KEY);
      } catch {
        // ignore
      }
    }

    // 5. Commit new schema version record
    const newSchemaMeta: SchemaMetaRecord = {
      version: OFFLINE_SCHEMA_VERSION,
      migratedAt: new Date().toISOString(),
      history: [
        ...(existingMeta?.history ?? []),
        `v${fromVersion}->v${OFFLINE_SCHEMA_VERSION} (${new Date().toISOString()})`,
      ],
    };
    await kvSet(KEY_SCHEMA_META, newSchemaMeta);

    return {
      migrated: true,
      fromVersion,
      toVersion: OFFLINE_SCHEMA_VERSION,
    };
  };

  if (legacyOverride) return run();
  migrationPromise = run();
  return migrationPromise;
}

/* ── Text & WBW Pack Accessors ── */

export async function saveSurahTextPack(pack: SurahTextPackV2): Promise<void> {
  await migrateOfflineSchema();
  await kvSet(textPackKey(pack.surahNumber), pack);
}

export async function getSurahTextPack(surahNumber: number): Promise<SurahTextPackV2 | null> {
  await migrateOfflineSchema();
  const pack = await kvGet<SurahTextPackV2>(textPackKey(surahNumber));
  return pack ?? null;
}

export async function getAllSurahTextPacks(): Promise<SurahTextPackV2[]> {
  await migrateOfflineSchema();
  const allKeys = await kvKeys();
  const textKeys = allKeys.filter((k) => k.startsWith(KEY_PREFIX_TEXT));
  const packs = await Promise.all(textKeys.map((k) => kvGet<SurahTextPackV2>(k)));
  return packs.filter((p): p is SurahTextPackV2 => Boolean(p));
}

export async function getOfflineVerseWords(
  surahNumber: number,
  ayahNumber: number,
): Promise<QuranWord[] | null> {
  const pack = await getSurahTextPack(surahNumber);
  return pack?.wbw?.[ayahNumber] ?? null;
}

/* ── Audio Manifest Accessors ── */

export async function saveAudioManifest(manifest: SurahAudioManifestV2): Promise<void> {
  await migrateOfflineSchema();
  await kvSet(audioManifestKey(manifest.surahNumber, manifest.reciterId), manifest);
}

export async function getAudioManifest(
  surahNumber: number,
  reciterId: string,
): Promise<SurahAudioManifestV2 | null> {
  await migrateOfflineSchema();
  const manifest = await kvGet<SurahAudioManifestV2>(audioManifestKey(surahNumber, reciterId));
  return manifest ?? null;
}

export async function getAllAudioManifests(): Promise<SurahAudioManifestV2[]> {
  await migrateOfflineSchema();
  const allKeys = await kvKeys();
  const audioKeys = allKeys.filter((k) => k.startsWith(KEY_PREFIX_AUDIO));
  const manifests = await Promise.all(audioKeys.map((k) => kvGet<SurahAudioManifestV2>(k)));
  return manifests.filter((m): m is SurahAudioManifestV2 => Boolean(m));
}

/* ── Reciter Catalog Cache (Handles upstream reciter removals safely) ── */

export async function saveReciterCatalog(reciters: QuranEdition[]): Promise<void> {
  if (!reciters.length) return;
  const existing = (await getCachedReciterCatalog()) ?? [];
  const merged = new Map<string, QuranEdition>();
  for (const r of DEFAULT_RECITERS) merged.set(r.identifier, r);
  for (const r of existing) merged.set(r.identifier, r);
  for (const r of reciters) merged.set(r.identifier, r);
  await kvSet(KEY_RECITER_CATALOG, Array.from(merged.values()));
}

export async function getCachedReciterCatalog(): Promise<QuranEdition[]> {
  const cached = await kvGet<QuranEdition[]>(KEY_RECITER_CATALOG);
  if (!cached || cached.length === 0) return [...DEFAULT_RECITERS];
  const merged = new Map<string, QuranEdition>();
  for (const r of DEFAULT_RECITERS) merged.set(r.identifier, r);
  for (const r of cached) merged.set(r.identifier, r);
  return Array.from(merged.values());
}

/* ── Queue & Chunk State Persistence (Tab Close / Resumable Range) ── */

export async function loadPersistedJobs(): Promise<DownloadJobRecord[]> {
  await migrateOfflineSchema();
  return (await kvGet<DownloadJobRecord[]>(KEY_JOBS)) ?? [];
}

export async function savePersistedJobs(jobs: DownloadJobRecord[]): Promise<void> {
  await kvSet(KEY_JOBS, jobs);
}

export async function loadChunkState(url: string): Promise<ChunkedDownloadState | null> {
  return (await kvGet<ChunkedDownloadState>(chunkStateKey(url))) ?? null;
}

export async function saveChunkState(state: ChunkedDownloadState): Promise<void> {
  await kvSet(chunkStateKey(state.url), state);
}

export async function deleteChunkState(url: string): Promise<void> {
  await kvDel(chunkStateKey(url));
}

/* ── CacheStorage Audio & Validation ── */

export interface AudioValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Validates that a downloaded audio Blob is genuinely non-empty MPEG audio
 * (and matches expected Content-Length when known), rejecting truncated files or HTML errors.
 */
export async function validateAudioBlob(
  blob: Blob,
  expectedBytes?: number | null,
): Promise<AudioValidationResult> {
  if (!blob || blob.size < 256) {
    return { valid: false, reason: `Audio blob too small (${blob?.size ?? 0} bytes)` };
  }

  if (expectedBytes && expectedBytes > 0 && blob.size !== expectedBytes) {
    return {
      valid: false,
      reason: `Byte size mismatch: got ${blob.size}, expected ${expectedBytes}`,
    };
  }

  if (blob.type && blob.type.toLowerCase().includes('text/html')) {
    return { valid: false, reason: 'Server returned HTML instead of MP3 audio' };
  }

  try {
    const headerSlice = await blob.slice(0, Math.min(512, blob.size)).arrayBuffer();
    const bytes = new Uint8Array(headerSlice);

    // Reject obvious HTML/JSON payloads
    const firstChar = bytes[0];
    if (firstChar === 0x3c /* '<' */ || firstChar === 0x7b /* '{' */) {
      return { valid: false, reason: 'Invalid audio payload (HTML/JSON detected)' };
    }

    // Check for ID3 tag ('I','D','3')
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      return { valid: true };
    }

    // Scan first 512 bytes for MPEG Audio Frame Sync (0xFF followed by 0xE0..0xFF)
    for (let i = 0; i < bytes.length - 1; i++) {
      if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
        return { valid: true };
      }
    }

    // Allow Ogg/WAV/AAC headers just in case CDN serves alternate audio container
    if (
      (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67) || // OggS
      (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46) || // RIFF
      (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79) // ftyp
    ) {
      return { valid: true };
    }

    return { valid: false, reason: 'Unrecognized audio binary frame header' };
  } catch {
    return { valid: false, reason: 'Could not read audio blob header' };
  }
}

export async function putCachedAudioBlob(canonicalAudioUrl: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window) || !canonicalAudioUrl) return;
  const cache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
  const response = new Response(blob, {
    status: 200,
    headers: {
      'Content-Type': blob.type || 'audio/mpeg',
      'Content-Length': String(blob.size),
      'X-Dhikrly-Cached-At': new Date().toISOString(),
    },
  });
  await cache.put(canonicalAudioUrl, response);
}

export async function getCachedAudioBlob(audioUrl: string): Promise<Blob | null> {
  if (typeof window === 'undefined' || !('caches' in window) || !audioUrl) return null;
  try {
    const cache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
    const match = await cache.match(audioUrl);
    if (!match) return null;
    const blob = await match.blob();
    if (blob.size < 256) {
      await cache.delete(audioUrl);
      return null;
    }
    return blob;
  } catch {
    return null;
  }
}

export async function getCachedAudioBlobUrl(audioUrl: string): Promise<string | null> {
  const blob = await getCachedAudioBlob(audioUrl);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export async function isAudioCached(audioUrl: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window) || !audioUrl) return false;
  try {
    const cache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
    const match = await cache.match(audioUrl);
    return Boolean(match);
  } catch {
    return false;
  }
}

/**
 * Reconciles IndexedDB audio manifests against actual CacheStorage entries.
 * Detects browser / iOS Safari eviction and immediately re-marks missing packs cleanly.
 */
export async function verifyOfflineIntegrity(): Promise<{
  evictedCount: number;
  verifiedCount: number;
}> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { evictedCount: 0, verifiedCount: 0 };
  }
  const cache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
  const manifests = await getAllAudioManifests();
  let evictedCount = 0;
  let verifiedCount = 0;

  for (const manifest of manifests) {
    const remainingAyahs: number[] = [];
    for (const ayahNum of manifest.completedAyahNumbers) {
      const url = manifest.audioUrls[ayahNum];
      if (!url) continue;
      const match = await cache.match(url);
      if (match) {
        remainingAyahs.push(ayahNum);
      }
    }

    if (remainingAyahs.length < manifest.completedAyahNumbers.length) {
      evictedCount += manifest.completedAyahNumbers.length - remainingAyahs.length;
      const updatedManifest: SurahAudioManifestV2 = {
        ...manifest,
        completedAyahNumbers: remainingAyahs,
        complete:
          remainingAyahs.length >= manifest.numberOfAyahs && manifest.numberOfAyahs > 0,
      };
      if (remainingAyahs.length === 0) {
        await kvDel(audioManifestKey(manifest.surahNumber, manifest.reciterId));
      } else {
        await saveAudioManifest(updatedManifest);
      }
    } else {
      verifiedCount += remainingAyahs.length;
    }
  }

  return { evictedCount, verifiedCount };
}

/* ── Storage Quota & Persistence APIs ── */

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function checkPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) return false;
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

export function getNetworkEnvironment(): NetworkEnvironmentWarning {
  if (typeof navigator === 'undefined') {
    return { online: true, isCellular: false, saveData: false };
  }
  const conn = (navigator as unknown as {
    connection?: {
      type?: string;
      effectiveType?: string;
      saveData?: boolean;
    };
  }).connection;

  const isCellular =
    conn?.type === 'cellular' ||
    conn?.effectiveType === '2g' ||
    conn?.effectiveType === '3g' ||
    conn?.effectiveType === 'slow-2g';

  return {
    online: navigator.onLine !== false,
    isCellular: Boolean(isCellular),
    saveData: Boolean(conn?.saveData),
    effectiveType: conn?.effectiveType,
  };
}

export interface StorageEstimateOverride {
  usage?: number;
  quota?: number;
  persisted?: boolean;
}

export interface BuildStorageInspectorInput {
  textPacks: SurahTextPackV2[];
  audioManifests: SurahAudioManifestV2[];
  catalog: QuranEdition[];
  upstreamReciters?: QuranEdition[];
  estimateOverride?: StorageEstimateOverride;
}

export function buildStorageInspectorSnapshot({
  textPacks,
  audioManifests,
  catalog,
  upstreamReciters,
  estimateOverride,
}: BuildStorageInspectorInput): StorageInspectorSnapshot {
  let textBytes = 0;
  for (const tp of textPacks) {
    textBytes += tp.sizeBytes || 0;
  }

  const upstreamIds = new Set(
    (upstreamReciters && upstreamReciters.length > 0 ? upstreamReciters : catalog).map(
      (r) => r.identifier,
    ),
  );

  const reciterMap = new Map<string, ReciterStorageBreakdown>();
  let audioBytes = 0;
  let completeSurahsCount = 0;

  for (const m of audioManifests) {
    audioBytes += m.totalBytes || 0;
    if (m.complete) completeSurahsCount++;

    let bucket = reciterMap.get(m.reciterId);
    if (!bucket) {
      const catalogMatch =
        upstreamReciters?.find((r) => r.identifier === m.reciterId) ||
        catalog.find((r) => r.identifier === m.reciterId);
      bucket = {
        reciterId: m.reciterId,
        reciterName: catalogMatch?.englishName || m.reciterName || m.reciterId,
        surahCount: 0,
        completeSurahCount: 0,
        audioAyahCount: 0,
        bytesUsed: 0,
        unavailableUpstream:
          upstreamReciters && upstreamReciters.length > 0
            ? !upstreamIds.has(m.reciterId)
            : false,
        surahs: [],
      };
      reciterMap.set(m.reciterId, bucket);
    }

    const metaFromStatic = surahsData.find((s) => s.number === m.surahNumber);
    bucket.surahCount += 1;
    if (m.complete) bucket.completeSurahCount += 1;
    bucket.audioAyahCount += m.completedAyahNumbers.length;
    bucket.bytesUsed += m.totalBytes || 0;
    bucket.surahs.push({
      surahNumber: m.surahNumber,
      surahEnglishName: metaFromStatic?.englishName || m.surahEnglishName,
      surahName: metaFromStatic?.name || m.surahName,
      bytesUsed: m.totalBytes || 0,
      completedAyahs: m.completedAyahNumbers.length,
      totalAyahs: m.numberOfAyahs,
      complete: m.complete,
      packVersion: m.packVersion,
      updateAvailable: Boolean(m.updateAvailable || m.packVersion !== OFFLINE_PACK_VERSION),
    });
  }

  for (const bucket of reciterMap.values()) {
    bucket.surahs.sort((a, b) => a.surahNumber - b.surahNumber);
  }

  const totalOfflineQuranBytes = textBytes + audioBytes;
  let estimateUsageBytes = totalOfflineQuranBytes;
  let estimateQuotaBytes = 500 * 1024 * 1024;
  let isPersisted = false;

  if (estimateOverride) {
    if (typeof estimateOverride.usage === 'number') estimateUsageBytes = estimateOverride.usage;
    if (typeof estimateOverride.quota === 'number') estimateQuotaBytes = estimateOverride.quota;
    if (typeof estimateOverride.persisted === 'boolean') isPersisted = estimateOverride.persisted;
  }

  const freeBytes = Math.max(0, estimateQuotaBytes - estimateUsageBytes);
  const percentOfQuotaUsed =
    estimateQuotaBytes > 0
      ? Math.min(100, Math.round((estimateUsageBytes / estimateQuotaBytes) * 1000) / 10)
      : 0;

  return {
    estimateUsageBytes,
    estimateQuotaBytes,
    percentOfQuotaUsed,
    freeBytes,
    isPersisted,
    textPacksCount: textPacks.length,
    textBytes,
    audioBytes,
    totalOfflineQuranBytes,
    completeSurahsCount,
    byReciter: Array.from(reciterMap.values()),
  };
}

export async function readBrowserStorageEstimate(): Promise<StorageEstimateOverride> {
  let usage: number | undefined;
  let quota: number | undefined;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') usage = est.usage;
      if (typeof est.quota === 'number' && est.quota > 0) quota = est.quota;
    } catch {
      // fallback to tracked totals
    }
  }
  const persisted = await checkPersistentStorage();
  return { usage, quota, persisted };
}

export async function computeStorageInspector(
  upstreamReciters?: QuranEdition[],
  estimateOverride?: StorageEstimateOverride,
): Promise<StorageInspectorSnapshot> {
  const [textPacks, audioManifests, catalog] = await Promise.all([
    getAllSurahTextPacks(),
    getAllAudioManifests(),
    getCachedReciterCatalog(),
  ]);

  const resolvedOverride = estimateOverride ?? (await readBrowserStorageEstimate());

  return buildStorageInspectorSnapshot({
    textPacks,
    audioManifests,
    catalog,
    upstreamReciters,
    estimateOverride: resolvedOverride,
  });
}

/* ── Purge Operations ── */

export async function purgeSurahOfflineData(
  surahNumber: number,
  reciterId: string,
  purgeTextIfUnreferenced = true,
): Promise<void> {
  const manifest = await getAudioManifest(surahNumber, reciterId);
  if (manifest && typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await caches.open(OFFLINE_QURAN_AUDIO_CACHE);
      const urls = Object.values(manifest.audioUrls);
      await Promise.all(urls.map((u) => cache.delete(u)));
      await Promise.all(urls.map((u) => deleteChunkState(u)));
    } catch {
      // continue cleanup
    }
  }

  await kvDel(audioManifestKey(surahNumber, reciterId));

  if (purgeTextIfUnreferenced) {
    const remainingManifests = (await getAllAudioManifests()).filter(
      (m) => m.surahNumber === surahNumber,
    );
    if (remainingManifests.length === 0) {
      await kvDel(textPackKey(surahNumber));
    }
  }
}

export async function purgeReciterOfflineData(reciterId: string): Promise<void> {
  const manifests = (await getAllAudioManifests()).filter((m) => m.reciterId === reciterId);
  for (const m of manifests) {
    await purgeSurahOfflineData(m.surahNumber, reciterId, true);
  }
}

export async function purgeAllOfflineQuran(): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await caches.delete(OFFLINE_QURAN_AUDIO_CACHE);
      await caches.delete(LEGACY_V1_AUDIO_CACHE);
    } catch {
      // ignore
    }
  }

  // Keep schema version marker intact after clearing keys so migration doesn't re-run
  await kvClear();
  await kvSet(KEY_SCHEMA_META, {
    version: OFFLINE_SCHEMA_VERSION,
    migratedAt: new Date().toISOString(),
    history: ['purged'],
  } satisfies SchemaMetaRecord);

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(LEGACY_V1_META_KEY);
    } catch {
      // ignore
    }
  }
}

export async function getMushafPageFromOfflinePacks(
  pageNumber: number,
  reciterId?: string,
): Promise<SurahTextPackV2['verses']> {
  const packs = await getAllSurahTextPacks();
  const matchingVerses: SurahTextPackV2['verses'] = [];
  for (const pack of packs.sort((a, b) => a.surahNumber - b.surahNumber)) {
    const manifest = reciterId ? await getAudioManifest(pack.surahNumber, reciterId) : undefined;
    for (const v of pack.verses) {
      if (v.page === pageNumber) {
        matchingVerses.push({
          ...v,
          surahNumber: v.surahNumber ?? pack.surahNumber,
          surahName: v.surahName ?? pack.surah.englishName,
          surahArabicName: v.surahArabicName ?? pack.surah.name,
          audio: manifest?.audioUrls?.[v.number] ?? v.audio,
        });
      }
    }
  }
  return matchingVerses;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
