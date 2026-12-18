import surahsData from '@/data/surahs.json';
import {
  DEFAULT_QURAN_SETTINGS,
  DEFAULT_RECITERS,
  type QuranEdition,
  type QuranSurah,
  type QuranVerse,
} from '@/lib/quran';
import type { QuranWord } from '@/lib/quranWbw';
import { estimateDownloadSizeBytes, getJuzInfo } from './juzData';
import {
  isAbortError,
  isQuotaExceededError,
  retryWithBackoff,
  downloadAudioResumable,
  tryStartBackgroundFetch,
  toFetchableAudioUrl,
} from './resumableFetch';
import {
  buildStorageInspectorSnapshot,
  computeStorageInspector,
  getAllAudioManifests,
  getAllSurahTextPacks,
  getCachedReciterCatalog,
  getNetworkEnvironment,
  getSurahTextPack,
  isAudioCached,
  loadPersistedJobs,
  makeRegistryKey,
  migrateOfflineSchema,
  purgeAllOfflineQuran,
  purgeReciterOfflineData,
  purgeSurahOfflineData,
  putCachedAudioBlob,
  readBrowserStorageEstimate,
  requestPersistentStorage,
  saveAudioManifest,
  savePersistedJobs,
  saveReciterCatalog,
  saveSurahTextPack,
  verifyOfflineIntegrity,
  type StorageEstimateOverride,
} from './storage';
import {
  OFFLINE_PACK_VERSION,
  OFFLINE_SCHEMA_VERSION,
  type DownloadJobRecord,
  type DownloadManagerSnapshot,
  type DownloadUnitType,
  type JuzSegment,
  type SurahAudioManifestV2,
  type SurahDownloadState,
  type SurahTextPackV2,
} from './types';

interface ChapterApiEdition {
  edition: { identifier: string };
  ayahs: { number: number; numberInSurah: number; text: string; audio?: string; page: number }[];
}

interface WbwApiVerse {
  verse_key: string;
  words?: {
    id: number;
    position: number;
    text_uthmani?: string;
    text?: string;
    audio_url?: string;
    char_type_name?: string;
    translation?: { text?: string };
    transliteration?: { text?: string };
  }[];
}

export interface ManagerDeps {
  fetchImpl?: typeof fetch;
  concurrency?: number;
  maxRetries?: number;
  baseDelayMs?: number;
}

export class OfflineQuranDownloadManager {
  private concurrency: number;
  private maxRetries: number;
  private baseDelayMs: number;
  private fetchImpl: typeof fetch;
  private jobs: DownloadJobRecord[] = [];
  private manifests = new Map<string, SurahAudioManifestV2>();
  private textPacks = new Map<number, SurahTextPackV2>();
  private reciterCatalog: QuranEdition[] = [...DEFAULT_RECITERS];
  private jobAbortControllers = new Map<string, AbortController>();
  private listeners = new Set<(snapshot: DownloadManagerSnapshot) => void>();
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private isProcessingQueue = false;
  private lastEmitTime = 0;
  private pendingEmitTimer: ReturnType<typeof setTimeout> | null = null;
  private emitSequence = 0;
  private lastEmittedSequence = 0;
  private cachedStorageEstimate: (StorageEstimateOverride & { fetchedAt: number }) | null = null;
  private swListenerAttached = false;

  constructor(deps: ManagerDeps = {}) {
    this.concurrency = Math.max(1, deps.concurrency ?? 3);
    this.maxRetries = Math.max(0, deps.maxRetries ?? 3);
    this.baseDelayMs = Math.max(0, deps.baseDelayMs ?? 400);
    this.fetchImpl = deps.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : (() => Promise.reject(new Error('fetch unavailable'))));
  }

  public setConcurrency(limit: number) {
    this.concurrency = Math.max(1, limit);
  }

  public getConcurrency(): number {
    return this.concurrency;
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      await migrateOfflineSchema();
      await verifyOfflineIntegrity();

      const [persistedJobs, allManifests, allTextPacks, catalog] = await Promise.all([
        loadPersistedJobs(),
        getAllAudioManifests(),
        getAllSurahTextPacks(),
        getCachedReciterCatalog(),
      ]);

      this.jobs = persistedJobs;
      this.manifests.clear();
      for (const m of allManifests) {
        this.manifests.set(makeRegistryKey(m.surahNumber, m.reciterId), m);
      }
      this.textPacks.clear();
      for (const tp of allTextPacks) {
        this.textPacks.set(tp.surahNumber, tp);
      }
      this.reciterCatalog = catalog;

      // Resume interrupted downloading/queued jobs automatically if online
      let resumedInterrupted = false;
      for (const job of this.jobs) {
        if (job.status === 'downloading') {
          job.status = getNetworkEnvironment().online ? 'queued' : 'paused';
          if (job.status === 'paused') {
            job.error = 'Paused while offline. Resume when back online.';
          }
          job.updatedAt = new Date().toISOString();
          resumedInterrupted = true;
        }
      }
      if (resumedInterrupted) {
        await savePersistedJobs(this.jobs);
      }

      this.attachServiceWorkerBridge();
      this.initialized = true;
      await this.emitSnapshot(true);

      // Start any queued or resumed jobs
      if (this.jobs.some((j) => j.status === 'queued') && getNetworkEnvironment().online) {
        void this.processQueue();
      }
    })();

    return this.initPromise;
  }

  private attachServiceWorkerBridge() {
    if (this.swListenerAttached || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    this.swListenerAttached = true;

    const handleSwMessage = async (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'BG_FETCH_COMPLETE' && typeof data.jobId === 'string') {
        const job = this.jobs.find((j) => j.id === data.jobId || j.backgroundFetchId === data.id);
        if (job) {
          await verifyOfflineIntegrity();
          const latestManifests = await getAllAudioManifests();
          for (const m of latestManifests) {
            this.manifests.set(makeRegistryKey(m.surahNumber, m.reciterId), m);
          }
          job.status = 'completed';
          job.percent = 100;
          job.completedAyahs = job.totalAyahs;
          job.updatedAt = new Date().toISOString();
          await savePersistedJobs(this.jobs);
          await this.emitSnapshot(true);
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', (e) => {
      void handleSwMessage(e);
    });
  }

  public async updateUpstreamReciters(reciters: QuranEdition[]): Promise<boolean> {
    if (!reciters || reciters.length === 0) return false;
    await this.init();

    const currentById = new Map(this.reciterCatalog.map((r) => [r.identifier, r]));
    let hasChanges = false;
    for (const incoming of reciters) {
      const existing = currentById.get(incoming.identifier);
      if (
        !existing ||
        existing.englishName !== incoming.englishName ||
        existing.name !== incoming.name ||
        existing.language !== incoming.language ||
        existing.format !== incoming.format ||
        existing.type !== incoming.type
      ) {
        hasChanges = true;
        break;
      }
    }

    if (!hasChanges) {
      return false;
    }

    await saveReciterCatalog(reciters);
    this.reciterCatalog = await getCachedReciterCatalog();
    await this.emitSnapshot(true);
    return true;
  }

  public subscribe(listener: (snapshot: DownloadManagerSnapshot) => void): () => void {
    this.listeners.add(listener);
    const observedBroadcastSeq = this.emitSequence;
    void this.getSnapshot({ authoritative: true }).then((snap) => {
      if (!this.listeners.has(listener)) return;
      if (this.lastEmittedSequence > observedBroadcastSeq) return;
      try {
        listener(snap);
      } catch {
        // ignore consumer errors
      }
    });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private async resolveStorageEstimate(authoritative: boolean): Promise<StorageEstimateOverride> {
    const now = Date.now();
    if (!authoritative && this.cachedStorageEstimate && now - this.cachedStorageEstimate.fetchedAt < 1500) {
      return this.cachedStorageEstimate;
    }
    const fresh = await readBrowserStorageEstimate();
    this.cachedStorageEstimate = { ...fresh, fetchedAt: Date.now() };
    return this.cachedStorageEstimate;
  }

  public async getSnapshot(
    options: { authoritative?: boolean } = {},
  ): Promise<DownloadManagerSnapshot> {
    const authoritative = options.authoritative ?? true;
    await this.init();
    const estimate = await this.resolveStorageEstimate(authoritative);
    const storage = authoritative
      ? await computeStorageInspector(this.reciterCatalog, estimate)
      : buildStorageInspectorSnapshot({
          textPacks: Array.from(this.textPacks.values()),
          audioManifests: Array.from(this.manifests.values()),
          catalog: this.reciterCatalog,
          upstreamReciters: this.reciterCatalog,
          estimateOverride: estimate,
        });

    const manifestsRecord: Record<string, SurahAudioManifestV2> = {};
    for (const [k, v] of this.manifests.entries()) {
      manifestsRecord[k] = { ...v, completedAyahNumbers: [...v.completedAyahNumbers] };
    }
    const textPacksRecord: DownloadManagerSnapshot['textPacks'] = {};
    for (const [sNum, tp] of this.textPacks.entries()) {
      textPacksRecord[sNum] = {
        packVersion: tp.packVersion,
        sizeBytes: tp.sizeBytes,
        hasWbw: Boolean(tp.wbw && Object.keys(tp.wbw).length > 0),
      };
    }

    return {
      jobs: this.jobs.map((j) => ({ ...j })),
      manifests: manifestsRecord,
      textPacks: textPacksRecord,
      reciterCatalog: [...this.reciterCatalog],
      storage,
      network: getNetworkEnvironment(),
      schemaVersion: OFFLINE_SCHEMA_VERSION,
    };
  }

  private async flushSnapshot(authoritative: boolean): Promise<void> {
    this.lastEmitTime = Date.now();
    if (this.listeners.size === 0) return;

    const seq = ++this.emitSequence;
    const snapshot = await this.getSnapshot({ authoritative });
    if (seq <= this.lastEmittedSequence || seq < this.emitSequence) {
      return;
    }
    this.lastEmittedSequence = seq;

    for (const listener of [...this.listeners]) {
      if (!this.listeners.has(listener)) continue;
      try {
        listener(snapshot);
      } catch {
        // ignore consumer errors
      }
    }
  }

  private async emitSnapshot(immediate = false) {
    const now = Date.now();
    if (immediate) {
      if (this.pendingEmitTimer) {
        clearTimeout(this.pendingEmitTimer);
        this.pendingEmitTimer = null;
      }
      await this.flushSnapshot(true);
      return;
    }

    const elapsed = now - this.lastEmitTime;
    const throttleMs = 240;
    if (elapsed < throttleMs) {
      if (!this.pendingEmitTimer) {
        this.pendingEmitTimer = setTimeout(() => {
          this.pendingEmitTimer = null;
          void this.flushSnapshot(false);
        }, Math.max(16, throttleMs - elapsed));
      }
      return;
    }

    await this.flushSnapshot(false);
  }

  public getSurahDownloadState(surahNumber: number, reciterId: string): {
    state: SurahDownloadState;
    percent: number;
    job?: DownloadJobRecord;
    manifest?: SurahAudioManifestV2;
  } {
    const activeJob = this.jobs.find(
      (j) =>
        (j.status === 'downloading' || j.status === 'queued' || j.status === 'paused' || j.status === 'error') &&
        j.reciterId === reciterId &&
        j.surahNumbers.includes(surahNumber),
    );
    const manifest = this.manifests.get(makeRegistryKey(surahNumber, reciterId));

    if (activeJob) {
      if (activeJob.status === 'paused') {
        const surahPct = manifest
          ? Math.round((manifest.completedAyahNumbers.length / Math.max(1, manifest.numberOfAyahs)) * 100)
          : activeJob.percent;
        return { state: 'paused', percent: surahPct, job: activeJob, manifest };
      }
      if (activeJob.status === 'error') {
        return { state: 'error', percent: activeJob.percent, job: activeJob, manifest };
      }
      if (activeJob.status === 'downloading') {
        const surahPct =
          activeJob.unitType === 'surah'
            ? activeJob.percent
            : manifest
              ? Math.round((manifest.completedAyahNumbers.length / Math.max(1, manifest.numberOfAyahs)) * 100)
              : activeJob.percent;
        return { state: 'downloading', percent: surahPct, job: activeJob, manifest };
      }
      return { state: 'queued', percent: 0, job: activeJob, manifest };
    }

    if (manifest?.complete) {
      if (manifest.updateAvailable || manifest.packVersion !== OFFLINE_PACK_VERSION) {
        return { state: 'update_available', percent: 100, manifest };
      }
      return { state: 'downloaded', percent: 100, manifest };
    }

    return { state: 'not_downloaded', percent: 0, manifest };
  }

  public getJuzDownloadState(juzNumber: number, reciterId: string): {
    state: SurahDownloadState;
    percent: number;
    completedAyahs: number;
    totalAyahs: number;
    job?: DownloadJobRecord;
  } {
    const juz = getJuzInfo(juzNumber);
    if (!juz) {
      return { state: 'not_downloaded', percent: 0, completedAyahs: 0, totalAyahs: 0 };
    }

    const activeJob = this.jobs.find(
      (j) =>
        j.unitType === 'juz' &&
        j.targetNumber === juzNumber &&
        j.reciterId === reciterId &&
        (j.status === 'downloading' || j.status === 'queued' || j.status === 'paused' || j.status === 'error'),
    );

    let completed = 0;
    let hasUpdate = false;
    for (const seg of juz.segments) {
      const m = this.manifests.get(makeRegistryKey(seg.surah, reciterId));
      if (!m) continue;
      if (m.updateAvailable || m.packVersion !== OFFLINE_PACK_VERSION) hasUpdate = true;
      const doneSet = new Set(m.completedAyahNumbers);
      for (let a = seg.startAyah; a <= seg.endAyah; a++) {
        if (doneSet.has(a)) completed++;
      }
    }

    const percent = juz.totalAyahs > 0 ? Math.round((completed / juz.totalAyahs) * 100) : 0;

    if (activeJob) {
      const state: SurahDownloadState =
        activeJob.status === 'paused'
          ? 'paused'
          : activeJob.status === 'error'
            ? 'error'
            : activeJob.status === 'downloading'
              ? 'downloading'
              : 'queued';
      return {
        state,
        percent: Math.max(percent, activeJob.percent),
        completedAyahs: completed,
        totalAyahs: juz.totalAyahs,
        job: activeJob,
      };
    }

    if (completed >= juz.totalAyahs && juz.totalAyahs > 0) {
      return {
        state: hasUpdate ? 'update_available' : 'downloaded',
        percent: 100,
        completedAyahs: juz.totalAyahs,
        totalAyahs: juz.totalAyahs,
      };
    }

    return {
      state: 'not_downloaded',
      percent,
      completedAyahs: completed,
      totalAyahs: juz.totalAyahs,
    };
  }

  /* ── Enqueue Operations ── */

  public async queueSurah(
    surahNumber: number,
    reciterId: string,
    translationId = DEFAULT_QURAN_SETTINGS.translation,
  ): Promise<DownloadJobRecord> {
    await this.init();
    const surahMeta = surahsData.find((s) => s.number === surahNumber);
    if (!surahMeta) throw new Error(`Invalid Surah number ${surahNumber}`);

    return this.enqueueUnit({
      id: `surah:${surahNumber}:${reciterId}`,
      unitType: 'surah',
      targetNumber: surahNumber,
      label: `Surah ${surahMeta.number} · ${surahMeta.englishName}`,
      reciterId,
      translationId,
      surahNumbers: [surahNumber],
      totalAyahs: surahMeta.numberOfAyahs,
    });
  }

  public async queueJuz(
    juzNumber: number,
    reciterId: string,
    translationId = DEFAULT_QURAN_SETTINGS.translation,
  ): Promise<DownloadJobRecord> {
    await this.init();
    const juz = getJuzInfo(juzNumber);
    if (!juz) throw new Error(`Invalid Juz number ${juzNumber}`);

    const ayahFilter: Record<number, { startAyah: number; endAyah: number }> = {};
    for (const seg of juz.segments) {
      ayahFilter[seg.surah] = { startAyah: seg.startAyah, endAyah: seg.endAyah };
    }

    return this.enqueueUnit({
      id: `juz:${juzNumber}:${reciterId}`,
      unitType: 'juz',
      targetNumber: juzNumber,
      label: `Juz ${juz.juz} · ${juz.name}`,
      reciterId,
      translationId,
      surahNumbers: juz.segments.map((s) => s.surah),
      ayahFilter,
      totalAyahs: juz.totalAyahs,
    });
  }

  public async queueAllQuran(
    reciterId: string,
    translationId = DEFAULT_QURAN_SETTINGS.translation,
  ): Promise<DownloadJobRecord> {
    await this.init();
    const allSurahNumbers = surahsData.map((s) => s.number);
    const totalAyahs = surahsData.reduce((acc, s) => acc + s.numberOfAyahs, 0);

    return this.enqueueUnit({
      id: `all:${reciterId}`,
      unitType: 'all',
      label: `Full Qur’an (114 Surahs)`,
      reciterId,
      translationId,
      surahNumbers: allSurahNumbers,
      totalAyahs,
    });
  }

  private async enqueueUnit(input: {
    id: string;
    unitType: DownloadUnitType;
    targetNumber?: number;
    label: string;
    reciterId: string;
    translationId: string;
    surahNumbers: number[];
    ayahFilter?: Record<number, { startAyah: number; endAyah: number }>;
    totalAyahs: number;
  }): Promise<DownloadJobRecord> {
    const net = getNetworkEnvironment();
    if (!net.online) {
      throw new Error('Device is offline. Connect to a network to start downloading.');
    }

    // Request persistent browser storage proactively so OS does not evict downloaded packs
    void requestPersistentStorage();

    const reciterObj =
      this.reciterCatalog.find((r) => r.identifier === input.reciterId) ??
      DEFAULT_RECITERS.find((r) => r.identifier === input.reciterId);

    const existingIdx = this.jobs.findIndex((j) => j.id === input.id);
    if (existingIdx >= 0) {
      const existing = this.jobs[existingIdx];
      if (existing.status === 'downloading' || existing.status === 'queued') {
        return existing;
      }
      if (existing.status === 'paused' || existing.status === 'error') {
        await this.resumeJob(existing.id);
        return existing;
      }
      // Replace old completed/cancelled record
      this.jobs.splice(existingIdx, 1);
    }

    const now = new Date().toISOString();
    const job: DownloadJobRecord = {
      id: input.id,
      unitType: input.unitType,
      targetNumber: input.targetNumber,
      label: input.label,
      reciterId: input.reciterId,
      reciterName: reciterObj?.englishName ?? input.reciterId,
      translationId: input.translationId,
      status: 'queued',
      surahNumbers: input.surahNumbers,
      ayahFilter: input.ayahFilter,
      totalAyahs: input.totalAyahs,
      completedAyahs: 0,
      bytesDownloaded: 0,
      estimatedTotalBytes: estimateDownloadSizeBytes(input.totalAyahs),
      percent: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.jobs.unshift(job);
    await savePersistedJobs(this.jobs);
    await this.emitSnapshot(true);
    void this.processQueue();
    return job;
  }

  /* ── Queue Controls: Pause / Resume / Cancel ── */

  public async pauseJob(jobId: string): Promise<void> {
    await this.init();
    const job = this.jobs.find((j) => j.id === jobId);
    if (!job) return;
    if (job.status !== 'downloading' && job.status !== 'queued') return;

    job.status = 'paused';
    job.updatedAt = new Date().toISOString();
    const controller = this.jobAbortControllers.get(jobId);
    if (controller) {
      controller.abort();
      this.jobAbortControllers.delete(jobId);
    }
    await savePersistedJobs(this.jobs);
    await this.emitSnapshot(true);
  }

  public async resumeJob(jobId: string): Promise<void> {
    await this.init();
    const job = this.jobs.find((j) => j.id === jobId);
    if (!job) return;
    if (!getNetworkEnvironment().online) {
      job.error = 'Device is offline. Connect to internet and try again.';
      job.updatedAt = new Date().toISOString();
      await savePersistedJobs(this.jobs);
      await this.emitSnapshot(true);
      return;
    }

    job.status = 'queued';
    job.error = undefined;
    job.updatedAt = new Date().toISOString();
    await savePersistedJobs(this.jobs);
    await this.emitSnapshot(true);
    void this.processQueue();
  }

  public async cancelJob(jobId: string): Promise<void> {
    await this.init();
    const idx = this.jobs.findIndex((j) => j.id === jobId);
    if (idx < 0) return;

    const job = this.jobs[idx];
    job.status = 'cancelled';
    const controller = this.jobAbortControllers.get(jobId);
    if (controller) {
      controller.abort();
      this.jobAbortControllers.delete(jobId);
    }

    this.jobs.splice(idx, 1);

    // Clean up incomplete manifests & unreferenced text packs left by this cancelled job
    for (const surahNumber of job.surahNumbers) {
      const mKey = makeRegistryKey(surahNumber, job.reciterId);
      const manifest = this.manifests.get(mKey);
      const referencedByAnotherJob = this.jobs.some(
        (other) =>
          (other.status === 'downloading' ||
            other.status === 'queued' ||
            other.status === 'paused' ||
            other.status === 'error') &&
          other.surahNumbers.includes(surahNumber),
      );

      if (manifest?.complete || referencedByAnotherJob) continue;

      if (manifest || this.textPacks.has(surahNumber)) {
        await purgeSurahOfflineData(surahNumber, job.reciterId, true);
        this.manifests.delete(mKey);
        const remainingText = await getSurahTextPack(surahNumber);
        if (!remainingText) {
          this.textPacks.delete(surahNumber);
        }
      }
    }

    await savePersistedJobs(this.jobs);
    await this.emitSnapshot(true);
  }

  public async pauseAll(): Promise<void> {
    const active = this.jobs.filter((j) => j.status === 'downloading' || j.status === 'queued');
    for (const j of active) {
      await this.pauseJob(j.id);
    }
  }

  /* ── Purge Wrappers ── */

  public async purgeSurah(surahNumber: number, reciterId: string): Promise<void> {
    await this.init();
    const activeJob = this.jobs.find(
      (j) => j.reciterId === reciterId && j.surahNumbers.includes(surahNumber),
    );
    if (activeJob) {
      await this.cancelJob(activeJob.id);
    }
    await purgeSurahOfflineData(surahNumber, reciterId, true);
    this.manifests.delete(makeRegistryKey(surahNumber, reciterId));

    // Also update textPacks cache map if removed
    const maybeText = await getSurahTextPack(surahNumber);
    if (!maybeText) {
      this.textPacks.delete(surahNumber);
    }
    await this.emitSnapshot(true);
  }

  public async purgeReciter(reciterId: string): Promise<void> {
    await this.init();
    for (const j of [...this.jobs]) {
      if (j.reciterId === reciterId) {
        await this.cancelJob(j.id);
      }
    }
    await purgeReciterOfflineData(reciterId);
    for (const [k, m] of this.manifests.entries()) {
      if (m.reciterId === reciterId) {
        this.manifests.delete(k);
      }
    }
    const remainingTexts = await getAllSurahTextPacks();
    this.textPacks.clear();
    for (const tp of remainingTexts) {
      this.textPacks.set(tp.surahNumber, tp);
    }
    await this.emitSnapshot(true);
  }

  public async purgeAll(): Promise<void> {
    await this.init();
    for (const [id, ctrl] of this.jobAbortControllers.entries()) {
      ctrl.abort();
      this.jobAbortControllers.delete(id);
    }
    this.jobs = [];
    this.manifests.clear();
    this.textPacks.clear();
    await purgeAllOfflineQuran();
    await this.emitSnapshot(true);
  }

  /* ── Queue Execution Engine ── */

  public async processQueue(): Promise<void> {
    if (this.isProcessingQueue) return;
    this.isProcessingQueue = true;

    try {
      while (true) {
        const nextJob = this.jobs.find((j) => j.status === 'queued');
        if (!nextJob) break;
        if (!getNetworkEnvironment().online) {
          nextJob.status = 'paused';
          nextJob.error = 'Network disconnected. Paused automatically.';
          await savePersistedJobs(this.jobs);
          await this.emitSnapshot(true);
          break;
        }
        await this.executeJob(nextJob);
      }
    } finally {
      this.isProcessingQueue = false;
      await this.emitSnapshot(true);
    }
  }

  private async executeJob(job: DownloadJobRecord): Promise<void> {
    const controller = new AbortController();
    this.jobAbortControllers.set(job.id, controller);
    const { signal } = controller;

    job.status = 'downloading';
    job.error = undefined;
    job.updatedAt = new Date().toISOString();
    await savePersistedJobs(this.jobs);
    await this.emitSnapshot(true);

    try {
      // Track cumulative completed ayahs & bytes across all Surahs in this job
      let totalCompletedAyahs = 0;
      let totalBytesDownloaded = job.bytesDownloaded || 0;

      // Pre-count already cached ayahs for accurate resume %
      for (const sNum of job.surahNumbers) {
        const seg = job.ayahFilter?.[sNum];
        const m = this.manifests.get(makeRegistryKey(sNum, job.reciterId));
        if (m) {
          if (seg) {
            const set = new Set(m.completedAyahNumbers);
            for (let a = seg.startAyah; a <= seg.endAyah; a++) {
              if (set.has(a)) totalCompletedAyahs++;
            }
          } else {
            totalCompletedAyahs += m.completedAyahNumbers.length;
          }
        }
      }
      job.completedAyahs = totalCompletedAyahs;
      job.percent = Math.min(99, Math.round((totalCompletedAyahs / Math.max(1, job.totalAyahs)) * 100));

      for (const surahNumber of job.surahNumbers) {
        if (signal.aborted || job.status !== 'downloading') {
          return;
        }

        const surahMeta = surahsData.find((s) => s.number === surahNumber);
        if (!surahMeta) continue;

        const segment: JuzSegment | undefined = job.ayahFilter?.[surahNumber]
          ? {
              surah: surahNumber,
              startAyah: job.ayahFilter[surahNumber].startAyah,
              endAyah: job.ayahFilter[surahNumber].endAyah,
            }
          : undefined;

        // 1. Fetch & store Surah text, translation, transliteration & WBW metadata
        const chapterBundle = await this.ensureSurahMetadataAndAudioUrls(
          surahMeta,
          job.reciterId,
          job.reciterName,
          job.translationId,
          signal,
        );

        // If user just clicked pause/cancel while awaiting chapter metadata
        if (signal.aborted || job.status !== 'downloading') {
          return;
        }

        const targetVerses = segment
          ? chapterBundle.verses.filter(
              (v) => v.number >= segment.startAyah && v.number <= segment.endAyah,
            )
          : chapterBundle.verses;

        const mKey = makeRegistryKey(surahNumber, job.reciterId);
        let manifest = this.manifests.get(mKey);
        if (!manifest) {
          manifest = {
            schemaVersion: OFFLINE_SCHEMA_VERSION,
            packVersion: OFFLINE_PACK_VERSION,
            surahNumber,
            surahName: surahMeta.name,
            surahEnglishName: surahMeta.englishName,
            numberOfAyahs: surahMeta.numberOfAyahs,
            reciterId: job.reciterId,
            reciterName: job.reciterName,
            completedAyahNumbers: [],
            audioUrls: { ...chapterBundle.audioUrls },
            totalBytes: 0,
            complete: false,
            downloadedAt: new Date().toISOString(),
          };
        } else {
          manifest = {
            ...manifest,
            audioUrls: { ...manifest.audioUrls, ...chapterBundle.audioUrls },
          };
        }

        const completedSet = new Set(manifest.completedAyahNumbers);
        const versesToDownload = targetVerses.filter((v) => {
          const url = manifest!.audioUrls[v.number];
          return Boolean(url) && !completedSet.has(v.number);
        });

        // 2. Opportunistically try Service Worker Background Fetch for multi-verse unit if supported and >= 10 ayahs
        // Note: Background Fetch hands off to SW cleanly while still supporting pause/cancel/Range fallback!
        if (
          versesToDownload.length >= 25 &&
          job.unitType !== 'surah' &&
          !job.backgroundFetchId
        ) {
          const bfResult = await tryStartBackgroundFetch(
            job.id,
            `Dhikrly: ${job.label}`,
            versesToDownload.map((v) => ({
              canonicalUrl: manifest!.audioUrls[v.number],
            })),
            estimateDownloadSizeBytes(versesToDownload.length, false),
            signal,
          );
          if (signal.aborted || job.status !== 'downloading') {
            return;
          }
          if (bfResult.started && bfResult.bgFetchId) {
            job.backgroundFetchId = bfResult.bgFetchId;
            // BackgroundFetch is running in SW — wait/monitor cleanly via Range/cache or return if delegated.
            // To guarantee identical UI progress & Electron/Safari consistency while BG Fetch runs,
            // fall through or track completion; in practice SW caches them into OFFLINE_QURAN_AUDIO_CACHE.
          }
        }

        // 3. Concurrency-limited worker pool (default 3) using Resumable HTTP Range + Backoff/Jitter
        let nextIndex = 0;
        const workerCount = Math.min(this.concurrency, Math.max(1, versesToDownload.length));

        const runWorker = async () => {
          while (true) {
            if (signal.aborted || job.status !== 'downloading') return;
            const currentIdx = nextIndex++;
            if (currentIdx >= versesToDownload.length) return;

            const verse = versesToDownload[currentIdx];
            const audioUrl = manifest!.audioUrls[verse.number];
            if (!audioUrl) continue;

            // Check if already cached (e.g. from previous run / SW background fetch)
            const alreadyInCache = await isAudioCached(audioUrl);
            if (!alreadyInCache) {
              const { byteLength } = await downloadAudioResumable({
                canonicalUrl: audioUrl,
                reciterId: job.reciterId,
                surahNumber,
                ayahNumber: verse.number,
                signal,
                maxRetries: this.maxRetries,
                baseDelayMs: this.baseDelayMs,
                fetchImpl: this.fetchImpl,
              });
              manifest!.totalBytes += byteLength;
              totalBytesDownloaded += byteLength;
            }

            if (!completedSet.has(verse.number)) {
              completedSet.add(verse.number);
              manifest!.completedAyahNumbers = Array.from(completedSet).sort((a, b) => a - b);
              totalCompletedAyahs++;
            }

            manifest!.complete =
              manifest!.completedAyahNumbers.length >= surahMeta.numberOfAyahs;
            manifest!.packVersion = OFFLINE_PACK_VERSION;
            manifest!.updateAvailable = false;
            manifest!.downloadedAt = new Date().toISOString();

            this.manifests.set(mKey, manifest!);
            await saveAudioManifest(manifest!);

            job.completedAyahs = Math.min(job.totalAyahs, totalCompletedAyahs);
            job.bytesDownloaded = totalBytesDownloaded;
            job.percent = Math.min(
              100,
              Math.round((job.completedAyahs / Math.max(1, job.totalAyahs)) * 100),
            );
            job.updatedAt = new Date().toISOString();
            await savePersistedJobs(this.jobs);
            void this.emitSnapshot(false);
          }
        };

        await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

        if (signal.aborted || job.status !== 'downloading') {
          return;
        }

        manifest.complete = manifest.completedAyahNumbers.length >= surahMeta.numberOfAyahs;
        manifest.packVersion = OFFLINE_PACK_VERSION;
        manifest.updateAvailable = false;
        this.manifests.set(mKey, manifest);
        await saveAudioManifest(manifest);
      }

      if (job.status === 'downloading') {
        job.status = 'completed';
        job.percent = 100;
        job.completedAyahs = job.totalAyahs;
        job.updatedAt = new Date().toISOString();
        await savePersistedJobs(this.jobs);
      }
    } catch (err) {
      if (isAbortError(err) || (job.status as string) === 'paused' || (job.status as string) === 'cancelled') {
        return;
      }

      if (isQuotaExceededError(err)) {
        job.status = 'paused';
        job.error = 'Storage quota exceeded. Free space or purge unused Surahs, then resume.';
      } else {
        job.status = 'error';
        job.error = err instanceof Error ? err.message : 'Download failed. You can retry or resume.';
      }
      job.updatedAt = new Date().toISOString();
      await savePersistedJobs(this.jobs);
    } finally {
      this.jobAbortControllers.delete(job.id);
      await this.emitSnapshot(true);
    }
  }

  private async ensureSurahMetadataAndAudioUrls(
    surahMeta: (typeof surahsData)[number],
    reciterId: string,
    reciterName: string,
    translationId: string,
    signal: AbortSignal,
  ): Promise<{ verses: QuranVerse[]; audioUrls: Record<number, string> }> {
    const surahNumber = surahMeta.number;

    const editions = await retryWithBackoff(
      async () => {
        const url = `/api/quran?resource=chapter&number=${surahNumber}&translation=${encodeURIComponent(
          translationId,
        )}&reciter=${encodeURIComponent(reciterId)}&includeTransliteration=true`;
        const res = await this.fetchImpl(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status} loading Surah ${surahNumber} metadata`);
        const json = (await res.json()) as ChapterApiEdition[];
        if (!Array.isArray(json) || json.length < 3) {
          throw new Error(`Invalid chapter response for Surah ${surahNumber}`);
        }
        return json;
      },
      { signal, maxRetries: this.maxRetries, baseDelayMs: this.baseDelayMs },
    );

    const arabicEd =
      editions.find((e) => e.edition?.identifier === 'quran-uthmani') || editions[0];
    const transEd =
      editions.find((e) => e.edition?.identifier === translationId) || editions[1];
    const audioEd =
      editions.find((e) => e.edition?.identifier === reciterId) || editions[2];
    const translitEd = editions.find(
      (e) => e.edition?.identifier === 'en.transliteration',
    );

    const audioUrls: Record<number, string> = {};
    const verses: QuranVerse[] = (arabicEd?.ayahs ?? []).map((ayah, idx) => {
      const audioUrl = audioEd?.ayahs?.[idx]?.audio;
      if (audioUrl) {
        audioUrls[ayah.numberInSurah] = audioUrl;
      }
      return {
        number: ayah.numberInSurah,
        arabic: ayah.text,
        translation: transEd?.ayahs?.[idx]?.text ?? '',
        transliteration: translitEd?.ayahs?.[idx]?.text,
        audio: audioUrl,
        page: ayah.page,
        surahNumber,
        surahName: surahMeta.englishName,
        surahArabicName: surahMeta.name,
        globalNumber: ayah.number,
      };
    });

    // Fetch Word-by-Word metadata for the whole Surah in 1 request (non-fatal if unavailable)
    const existingText = this.textPacks.get(surahNumber) || (await getSurahTextPack(surahNumber));
    let wbwMap: Record<number, QuranWord[]> | undefined = existingText?.wbw;

    if (!wbwMap || Object.keys(wbwMap).length === 0) {
      try {
        const wbwRes = await this.fetchImpl(`/api/quran?resource=wbw&number=${surahNumber}`, {
          signal,
        });
        if (wbwRes.ok) {
          const wbwJson = (await wbwRes.json()) as { verses?: WbwApiVerse[] };
          if (Array.isArray(wbwJson.verses) && wbwJson.verses.length > 0) {
            wbwMap = {};
            for (const v of wbwJson.verses) {
              const ayahPart = Number(v.verse_key?.split(':')[1]);
              if (!Number.isInteger(ayahPart)) continue;
              wbwMap[ayahPart] = (v.words ?? []).map((w) => ({
                id: w.id,
                position: w.position,
                text: w.text_uthmani || w.text || '',
                transliteration: w.transliteration?.text || '',
                translation: w.translation?.text || '',
                audioUrl: w.audio_url ? `https://audio.qurancdn.com/${w.audio_url}` : undefined,
                charType: w.char_type_name === 'end' ? 'end' : 'word',
              }));
            }
          }
        }
      } catch {
        // Non-fatal: continue with text + audio even if WBW API is temporarily unreachable
      }
    }

    const sizeBytes = new Blob([
      JSON.stringify({ surah: surahMeta, verses, wbw: wbwMap ?? {} }),
    ]).size;

    const textPack: SurahTextPackV2 = {
      schemaVersion: OFFLINE_SCHEMA_VERSION,
      packVersion: OFFLINE_PACK_VERSION,
      surahNumber,
      surah: surahMeta as unknown as QuranSurah,
      translationId,
      verses,
      wbw: wbwMap,
      sizeBytes,
      downloadedAt: new Date().toISOString(),
    };

    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    this.textPacks.set(surahNumber, textPack);
    await saveSurahTextPack(textPack);

    // Ensure manifest preserves reciterName
    const mKey = makeRegistryKey(surahNumber, reciterId);
    const curManifest = this.manifests.get(mKey);
    if (curManifest && !curManifest.reciterName) {
      curManifest.reciterName = reciterName;
      await saveAudioManifest(curManifest);
    }

    return { verses, audioUrls };
  }
}

export const offlineDownloadManager = new OfflineQuranDownloadManager();
export { toFetchableAudioUrl, putCachedAudioBlob };
