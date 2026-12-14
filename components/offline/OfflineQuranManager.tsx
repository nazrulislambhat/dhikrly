'use client';

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Download,
  HardDrive,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import surahsData from '@/data/surahs.json';
import { DEFAULT_RECITERS, type QuranEdition } from '@/lib/quran';
import {
  JUZ_CATALOG,
  OFFLINE_PACK_VERSION,
  estimateDownloadSizeBytes,
  formatBytes,
  makeRegistryKey,
  offlineDownloadManager,
  requestPersistentStorage,
  type DownloadJobRecord,
  type DownloadManagerSnapshot,
  type JuzInfo,
  type SurahDownloadState,
} from '@/lib/offline';

export interface OfflineQuranManagerProps {
  currentSurahNumber?: number;
  currentReciterId?: string;
  currentTranslationId?: string;
  reciters?: QuranEdition[];
  onSurahSelect?: (surahNumber: number) => void;
  onDataChanged?: () => void;
  mode?: 'modal' | 'embedded';
}

type ManagerSubTab = 'surahs' | 'juz' | 'storage';

function StateBadge({
  state,
  percent,
}: {
  state: SurahDownloadState;
  percent: number;
}) {
  switch (state) {
    case 'downloaded':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-[#08A045]/30 bg-[#08A045]/12 px-2 sm:px-2.5 py-0.5 text-[11px] font-bold text-[#08A045] shrink-0">
          <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
          <span>Downloaded</span>
        </span>
      );
    case 'update_available':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-[#DDB771]/50 bg-[#DDB771]/15 px-2 sm:px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-[#DDB771] shrink-0">
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          <span>Update available</span>
        </span>
      );
    case 'downloading':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-primary/30 bg-primary/10 px-2 sm:px-2.5 py-0.5 text-[11px] tabular-nums font-bold text-primary shrink-0">
          <span>Downloading {percent}%</span>
        </span>
      );
    case 'paused':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-[#DDB771]/50 bg-[#DDB771]/15 px-2 sm:px-2.5 py-0.5 text-[11px] tabular-nums font-bold text-amber-800 dark:text-[#DDB771] shrink-0">
          <Pause className="h-3 w-3" aria-hidden="true" />
          <span>Paused {percent}%</span>
        </span>
      );
    case 'queued':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-border bg-canvas px-2 sm:px-2.5 py-0.5 text-[11px] font-semibold text-ink/75 shrink-0">
          <span>Queued</span>
        </span>
      );
    case 'error':
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums rounded-full border border-[#FF3A20]/30 bg-[#FF3A20]/10 px-2 sm:px-2.5 py-0.5 text-[11px] font-bold text-[#FF3A20] shrink-0">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>Error</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-border bg-canvas px-2 sm:px-2.5 py-0.5 text-[11px] font-medium text-ink/60 shrink-0">
          Not downloaded
        </span>
      );
  }
}

function deriveSurahRowState(
  snapshot: DownloadManagerSnapshot | null,
  surahNumber: number,
  reciterId: string,
): {
  state: SurahDownloadState;
  percent: number;
  jobId?: string;
  cachedBytes: number;
} {
  if (!snapshot) {
    return { state: 'not_downloaded', percent: 0, cachedBytes: 0 };
  }
  const activeJob = snapshot.jobs.find(
    (j) =>
      (j.status === 'downloading' ||
        j.status === 'queued' ||
        j.status === 'paused' ||
        j.status === 'error') &&
      j.reciterId === reciterId &&
      j.surahNumbers.includes(surahNumber),
  );
  const manifest = snapshot.manifests[makeRegistryKey(surahNumber, reciterId)];
  const cachedBytes = manifest?.totalBytes ?? 0;

  if (activeJob) {
    if (activeJob.status === 'paused') {
      const surahPct = manifest
        ? Math.round(
            (manifest.completedAyahNumbers.length / Math.max(1, manifest.numberOfAyahs)) * 100,
          )
        : activeJob.percent;
      return { state: 'paused', percent: surahPct, jobId: activeJob.id, cachedBytes };
    }
    if (activeJob.status === 'error') {
      return { state: 'error', percent: activeJob.percent, jobId: activeJob.id, cachedBytes };
    }
    if (activeJob.status === 'downloading') {
      const surahPct =
        activeJob.unitType === 'surah'
          ? activeJob.percent
          : manifest
            ? Math.round(
                (manifest.completedAyahNumbers.length / Math.max(1, manifest.numberOfAyahs)) * 100,
              )
            : activeJob.percent;
      return { state: 'downloading', percent: surahPct, jobId: activeJob.id, cachedBytes };
    }
    return { state: 'queued', percent: 0, jobId: activeJob.id, cachedBytes };
  }

  if (manifest?.complete) {
    if (manifest.updateAvailable || manifest.packVersion !== OFFLINE_PACK_VERSION) {
      return { state: 'update_available', percent: 100, cachedBytes };
    }
    return { state: 'downloaded', percent: 100, cachedBytes };
  }

  return { state: 'not_downloaded', percent: 0, cachedBytes };
}

function deriveJuzRowState(
  snapshot: DownloadManagerSnapshot | null,
  juz: JuzInfo,
  reciterId: string,
): {
  state: SurahDownloadState;
  percent: number;
  completedAyahs: number;
  totalAyahs: number;
  jobId?: string;
} {
  if (!snapshot) {
    return {
      state: 'not_downloaded',
      percent: 0,
      completedAyahs: 0,
      totalAyahs: juz.totalAyahs,
    };
  }

  const activeJob: DownloadJobRecord | undefined = snapshot.jobs.find(
    (j) =>
      j.unitType === 'juz' &&
      j.targetNumber === juz.juz &&
      j.reciterId === reciterId &&
      (j.status === 'downloading' ||
        j.status === 'queued' ||
        j.status === 'paused' ||
        j.status === 'error'),
  );

  let completed = 0;
  let hasUpdate = false;
  for (const seg of juz.segments) {
    const m = snapshot.manifests[makeRegistryKey(seg.surah, reciterId)];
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
      jobId: activeJob.id,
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

interface OfflineSurahRowProps {
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  numberOfAyahs: number;
  revelationType: string;
  state: SurahDownloadState;
  percent: number;
  jobId?: string;
  cachedBytes: number;
  estBytes: number;
  isCurrent: boolean;
  showReadButton: boolean;
  onQueueSurah: (surahNumber: number) => void;
  onPauseJob: (jobId: string) => void;
  onResumeJob: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onSurahSelect?: (surahNumber: number) => void;
  onRequestPurgeSurah: (surahNumber: number, surahEnglishName: string) => void;
}

const OfflineSurahRow = memo(function OfflineSurahRow({
  surahNumber,
  surahName,
  surahEnglishName,
  numberOfAyahs,
  revelationType,
  state,
  percent,
  jobId,
  cachedBytes,
  estBytes,
  isCurrent,
  showReadButton,
  onQueueSurah,
  onPauseJob,
  onResumeJob,
  onCancelJob,
  onSurahSelect,
  onRequestPurgeSurah,
}: OfflineSurahRowProps) {
  return (
    <div
      data-testid={`offline-surah-row-${surahNumber}`}
      className={`min-h-[76px] px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3 ${
        isCurrent ? 'bg-primary/5' : ''
      }`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border bg-canvas text-xs tabular-nums font-bold text-ink tabular-nums">
          {surahNumber}
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between md:justify-start gap-2 min-w-0">
            <span className="text-sm font-bold text-ink truncate">{surahEnglishName}</span>
            <span
              className="font-arabic text-base leading-snug text-primary shrink-0 whitespace-nowrap"
              dir="rtl"
              lang="ar"
            >
              {surahName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink/65 truncate tabular-nums">
            <span>{numberOfAyahs} Āyāt</span>
            <span>·</span>
            <span>{revelationType}</span>
            <span>·</span>
            <span>
              {cachedBytes > 0 ? `${formatBytes(cachedBytes)} cached` : `~${formatBytes(estBytes)}`}
            </span>
          </div>
        </div>
      </div>

      {/* Fixed-height Status + Actions bar (keeps row height identical across all download states on mobile) */}
      <div className="flex min-h-11 items-center justify-between md:justify-end gap-2 shrink-0">
        <StateBadge state={state} percent={percent} />

        <div className="flex items-center gap-1.5 shrink-0">
          {state === 'downloading' && jobId && (
            <>
              <button
                type="button"
                onClick={() => onPauseJob(jobId)}
                aria-label={`Pause download of ${surahEnglishName}`}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-ink hover:bg-surface transition-colors cursor-pointer shrink-0"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={() => onCancelJob(jobId)}
                aria-label={`Cancel download of ${surahEnglishName}`}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-ink/75 hover:text-[#FF3A20] transition-colors cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </>
          )}

          {(state === 'paused' || state === 'error') && jobId && (
            <>
              <button
                type="button"
                onClick={() => onResumeJob(jobId)}
                aria-label={`Resume download of ${surahEnglishName}`}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 text-xs font-bold text-primary-fg hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => onCancelJob(jobId)}
                aria-label={`Cancel download of ${surahEnglishName}`}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-ink/75 hover:text-[#FF3A20] transition-colors cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </>
          )}

          {state === 'queued' && jobId && (
            <button
              type="button"
              onClick={() => onCancelJob(jobId)}
              aria-label={`Cancel download of ${surahEnglishName}`}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-3 text-xs font-semibold text-ink/75 hover:text-[#FF3A20] transition-colors cursor-pointer shrink-0"
            >
              Cancel
            </button>
          )}

          {(state === 'downloaded' || state === 'update_available') && (
            <>
              {state === 'update_available' && (
                <button
                  type="button"
                  onClick={() => onQueueSurah(surahNumber)}
                  className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-xl border border-[#DDB771]/50 bg-[#DDB771]/15 px-2.5 sm:px-3 text-xs font-bold text-amber-800 dark:text-[#DDB771] hover:opacity-90 transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Update</span>
                </button>
              )}
              {showReadButton && onSurahSelect && (
                <button
                  type="button"
                  onClick={() => onSurahSelect(surahNumber)}
                  className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-xl border border-primary/30 bg-primary/10 px-2.5 sm:px-3 text-xs font-bold text-primary hover:bg-primary/20 transition-colors cursor-pointer shrink-0"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Read</span>
                </button>
              )}
              <button
                type="button"
                data-testid={`purge-surah-${surahNumber}`}
                onClick={() => onRequestPurgeSurah(surahNumber, surahEnglishName)}
                aria-label={`Purge offline package for ${surahEnglishName}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-canvas px-2.5 text-xs font-semibold text-ink/70 hover:border-[#FF3A20]/40 hover:text-[#FF3A20] transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}

          {state === 'not_downloaded' && (
            <button
              type="button"
              data-testid={`download-surah-${surahNumber}`}
              onClick={() => onQueueSurah(surahNumber)}
              aria-label={`Download ${surahEnglishName} offline`}
              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 text-xs font-bold text-primary-fg shadow-2xs hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

interface OfflineJuzRowProps {
  juzNumber: number;
  name: string;
  arabicName: string;
  rangeLabel: string;
  state: SurahDownloadState;
  percent: number;
  completedAyahs: number;
  totalAyahs: number;
  estBytes: number;
  jobId?: string;
  onQueueJuz: (juzNumber: number) => void;
  onPauseJob: (jobId: string) => void;
  onResumeJob: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
}

const OfflineJuzRow = memo(function OfflineJuzRow({
  juzNumber,
  name,
  arabicName,
  rangeLabel,
  state,
  percent,
  completedAyahs,
  totalAyahs,
  estBytes,
  jobId,
  onQueueJuz,
  onPauseJob,
  onResumeJob,
  onCancelJob,
}: OfflineJuzRowProps) {
  return (
    <div
      data-testid={`offline-juz-row-${juzNumber}`}
      className="min-h-[76px] px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3"
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border bg-canvas text-xs tabular-nums font-bold text-primary tabular-nums">
          {juzNumber}
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between md:justify-start gap-2 min-w-0">
            <span className="text-sm font-bold text-ink truncate">
              Juz {juzNumber} · {name}
            </span>
            <span
              className="font-arabic text-base leading-snug text-primary shrink-0 whitespace-nowrap"
              dir="rtl"
              lang="ar"
            >
              {arabicName}
            </span>
          </div>
          <p className="text-[11px] text-ink/65 truncate tabular-nums">
            {rangeLabel} · {completedAyahs}/{totalAyahs} Āyāt cached · ~{formatBytes(estBytes)}
          </p>
        </div>
      </div>

      <div className="flex min-h-11 items-center justify-between md:justify-end gap-2 shrink-0">
        <StateBadge state={state} percent={percent} />

        <div className="flex items-center gap-1.5 shrink-0">
          {state === 'downloading' && jobId && (
            <>
              <button
                type="button"
                onClick={() => onPauseJob(jobId)}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-ink cursor-pointer shrink-0"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={() => onCancelJob(jobId)}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-[#FF3A20] cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </>
          )}
          {(state === 'paused' || state === 'error') && jobId && (
            <>
              <button
                type="button"
                onClick={() => onResumeJob(jobId)}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 text-xs font-bold text-primary-fg cursor-pointer shrink-0"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => onCancelJob(jobId)}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-2.5 sm:px-3 text-xs font-semibold text-[#FF3A20] cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </>
          )}
          {state === 'queued' && jobId && (
            <button
              type="button"
              onClick={() => onCancelJob(jobId)}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-border bg-canvas px-3 text-xs font-semibold text-[#FF3A20] cursor-pointer shrink-0"
            >
              Cancel
            </button>
          )}
          {state !== 'downloaded' &&
            state !== 'downloading' &&
            state !== 'paused' &&
            state !== 'error' &&
            state !== 'queued' && (
              <button
                type="button"
                data-testid={`download-juz-${juzNumber}`}
                onClick={() => onQueueJuz(juzNumber)}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 text-xs font-bold text-primary-fg shadow-2xs hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{state === 'update_available' ? 'Update Juz' : 'Download Juz'}</span>
              </button>
            )}
        </div>
      </div>
    </div>
  );
});

export default function OfflineQuranManager({
  currentSurahNumber,
  currentReciterId = 'ar.alafasy',
  currentTranslationId = 'en.sahih',
  reciters,
  onSurahSelect,
  onDataChanged,
  mode = 'embedded',
}: OfflineQuranManagerProps) {
  const [snapshot, setSnapshot] = useState<DownloadManagerSnapshot | null>(null);
  const [selectedReciter, setSelectedReciter] = useState<string>(currentReciterId);
  const [subTab, setSubTab] = useState<ManagerSubTab>('surahs');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDownloadAll, setConfirmDownloadAll] = useState<boolean>(false);
  const [confirmPurgeTarget, setConfirmPurgeTarget] = useState<
    | { type: 'all' }
    | { type: 'reciter'; reciterId: string; reciterName: string }
    | { type: 'surah'; surahNumber: number; surahName: string; reciterId: string }
    | null
  >(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<{
    text: string;
    tone: 'info' | 'success' | 'error';
  } | null>(null);

  const onDataChangedRef = useRef(onDataChanged);
  useEffect(() => {
    onDataChangedRef.current = onDataChanged;
  }, [onDataChanged]);

  useEffect(() => {
    setSelectedReciter(currentReciterId);
  }, [currentReciterId]);

  const lastRecitersSigRef = useRef<string>('');
  useEffect(() => {
    if (!reciters || reciters.length === 0) return;
    const sig = reciters
      .map((r) => `${r.identifier}:${r.englishName}:${r.name}`)
      .join('|');
    if (sig === lastRecitersSigRef.current) return;
    lastRecitersSigRef.current = sig;
    void offlineDownloadManager.updateUpstreamReciters(reciters);
  }, [reciters]);

  useEffect(() => {
    let initialized = false;
    let prevCompletedIds = new Set<string>();
    const unsubscribe = offlineDownloadManager.subscribe((nextSnap) => {
      setSnapshot(nextSnap);

      if (!initialized) {
        initialized = true;
        prevCompletedIds = new Set(
          nextSnap.jobs.filter((j) => j.status === 'completed').map((j) => j.id),
        );
        return;
      }

      // Announce newly finished jobs for screen readers cleanly
      let changed = false;
      for (const job of nextSnap.jobs) {
        if (job.status === 'completed' && !prevCompletedIds.has(job.id)) {
          prevCompletedIds.add(job.id);
          setLiveAnnouncement(`${job.label} downloaded completely and ready for offline playback.`);
          changed = true;
        }
      }
      if (changed) {
        onDataChangedRef.current?.();
      }
      prevCompletedIds = new Set(
        nextSnap.jobs.filter((j) => j.status === 'completed').map((j) => j.id),
      );
    });
    return unsubscribe;
  }, []);

  const availableReciters = useMemo(() => {
    const map = new Map<string, QuranEdition>();
    for (const r of DEFAULT_RECITERS) map.set(r.identifier, r);
    for (const r of snapshot?.reciterCatalog ?? []) map.set(r.identifier, r);
    for (const r of reciters ?? []) map.set(r.identifier, r);
    for (const b of snapshot?.storage.byReciter ?? []) {
      if (!map.has(b.reciterId)) {
        map.set(b.reciterId, {
          identifier: b.reciterId,
          name: b.reciterName,
          englishName: `${b.reciterName} (Offline Archive)`,
          language: 'ar',
          type: 'versebyverse',
          format: 'audio',
        });
      }
    }
    return Array.from(map.values());
  }, [snapshot?.reciterCatalog, snapshot?.storage.byReciter, reciters]);

  const totalAllQuranAyahs = useMemo(
    () => surahsData.reduce((acc, s) => acc + s.numberOfAyahs, 0),
    [],
  );

  const estimatedFullQuranBytes = useMemo(
    () => estimateDownloadSizeBytes(totalAllQuranAyahs),
    [totalAllQuranAyahs],
  );

  const insufficientSpaceForAll = useMemo(() => {
    if (!snapshot) return false;
    return snapshot.storage.freeBytes < estimatedFullQuranBytes * 0.5;
  }, [snapshot, estimatedFullQuranBytes]);

  const handleQueueSurah = useCallback(
    async (surahNumber: number) => {
      try {
        setStatusBanner(null);
        const job = await offlineDownloadManager.queueSurah(
          surahNumber,
          selectedReciter,
          currentTranslationId,
        );
        setLiveAnnouncement(`Queued ${job.label} for offline download.`);
      } catch (err) {
        setStatusBanner({
          text: err instanceof Error ? err.message : 'Unable to start Surah download.',
          tone: 'error',
        });
      }
    },
    [selectedReciter, currentTranslationId],
  );

  const handleQueueJuz = useCallback(
    async (juzNumber: number) => {
      try {
        setStatusBanner(null);
        const job = await offlineDownloadManager.queueJuz(
          juzNumber,
          selectedReciter,
          currentTranslationId,
        );
        setLiveAnnouncement(`Queued ${job.label} for offline download.`);
      } catch (err) {
        setStatusBanner({
          text: err instanceof Error ? err.message : 'Unable to start Juz download.',
          tone: 'error',
        });
      }
    },
    [selectedReciter, currentTranslationId],
  );

  const handleConfirmDownloadAll = useCallback(async () => {
    setConfirmDownloadAll(false);
    try {
      setStatusBanner(null);
      const job = await offlineDownloadManager.queueAllQuran(
        selectedReciter,
        currentTranslationId,
      );
      setLiveAnnouncement(`Queued ${job.label} for offline download.`);
    } catch (err) {
      setStatusBanner({
        text: err instanceof Error ? err.message : 'Unable to start full Qur’an download.',
        tone: 'error',
      });
    }
  }, [selectedReciter, currentTranslationId]);

  const handleDownloadJumuahPack = useCallback(async () => {
    const jumuahSurahs = [18, 32, 67];
    try {
      setStatusBanner(null);
      for (const sNum of jumuahSurahs) {
        const st = offlineDownloadManager.getSurahDownloadState(sNum, selectedReciter);
        if (st.state !== 'downloaded') {
          await offlineDownloadManager.queueSurah(sNum, selectedReciter, currentTranslationId);
        }
      }
      setLiveAnnouncement('Queued Jumu‘ah Surahs (Al-Kahf, As-Sajdah, Al-Mulk).');
    } catch (err) {
      setStatusBanner({
        text: err instanceof Error ? err.message : 'Unable to queue Jumu‘ah pack.',
        tone: 'error',
      });
    }
  }, [selectedReciter, currentTranslationId]);

  const executeConfirmedPurge = useCallback(async () => {
    if (!confirmPurgeTarget) return;
    const target = confirmPurgeTarget;
    setConfirmPurgeTarget(null);

    if (target.type === 'all') {
      await offlineDownloadManager.purgeAll();
      setStatusBanner({ text: 'All offline Qur’an text and audio packs purged.', tone: 'success' });
      setLiveAnnouncement('Purged all offline Qur’an downloads.');
    } else if (target.type === 'reciter') {
      await offlineDownloadManager.purgeReciter(target.reciterId);
      setStatusBanner({
        text: `Removed all cached audio packs for ${target.reciterName}.`,
        tone: 'success',
      });
      setLiveAnnouncement(`Removed cached audio for ${target.reciterName}.`);
    } else if (target.type === 'surah') {
      await offlineDownloadManager.purgeSurah(target.surahNumber, target.reciterId);
      setStatusBanner({
        text: `Removed offline text & audio for Surah ${target.surahName}.`,
        tone: 'success',
      });
      setLiveAnnouncement(`Removed offline cache for Surah ${target.surahName}.`);
    }
    onDataChanged?.();
  }, [confirmPurgeTarget, onDataChanged]);

  const handlePauseJob = useCallback((jobId: string) => {
    void offlineDownloadManager.pauseJob(jobId);
  }, []);

  const handleResumeJob = useCallback((jobId: string) => {
    void offlineDownloadManager.resumeJob(jobId);
  }, []);

  const handleCancelJob = useCallback((jobId: string) => {
    void offlineDownloadManager.cancelJob(jobId);
  }, []);

  const handleRequestPurgeSurah = useCallback(
    (surahNumber: number, surahEnglishName: string) => {
      setConfirmPurgeTarget({
        type: 'surah',
        surahNumber,
        surahName: surahEnglishName,
        reciterId: selectedReciter,
      });
    },
    [selectedReciter],
  );

  const handleRequestPersistence = async () => {
    const granted = await requestPersistentStorage();
    setStatusBanner({
      text: granted
        ? 'Persistent storage granted — your offline Qur’an audio is protected from automatic eviction.'
        : 'Browser declined persistent storage toggle right now, though IndexedDB & CacheStorage remain active.',
      tone: granted ? 'success' : 'info',
    });
    const fresh = await offlineDownloadManager.getSnapshot();
    setSnapshot(fresh);
  };

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return surahsData;
    return surahsData.filter(
      (s) =>
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(searchQuery.trim()),
    );
  }, [searchQuery]);

  const activeQueueJobs = useMemo(
    () =>
      (snapshot?.jobs ?? []).filter(
        (j) =>
          j.status === 'downloading' ||
          j.status === 'queued' ||
          j.status === 'paused' ||
          j.status === 'error',
      ),
    [snapshot?.jobs],
  );

  const storage = snapshot?.storage;
  const network = snapshot?.network;

  return (
    <div className="space-y-4">
      {/* Screen-reader live region for download & purge progress */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Network & Quota Environment Warnings */}
      {network && !network.online && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#DDB771]/50 bg-[#DDB771]/12 px-3.5 py-2.5 text-xs text-ink"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-[#DDB771]" aria-hidden="true" />
          <span>
            <strong>Offline mode active.</strong> Downloaded Surahs and audio packs play from local device storage. New downloads pause automatically until connectivity returns.
          </span>
        </div>
      )}

      {network && network.online && (network.isCellular || network.saveData) && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#DDB771]/50 bg-[#DDB771]/12 px-3.5 py-2.5 text-xs text-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-[#DDB771]" aria-hidden="true" />
          <span>
            <strong>
              {network.saveData ? 'Data Saver is enabled' : 'Cellular / Slow Connection detected'}
              {network.effectiveType ? ` (${network.effectiveType.toUpperCase()})` : ''}.
            </strong>{' '}
            Downloading Juz or Full Qur’an audio packs can consume significant data. Consider using Wi-Fi when possible.
          </span>
        </div>
      )}

      {/* Storage Quota & Persistence Summary Strip */}
      <section
        aria-label="Storage quota summary"
        className="min-h-[124px] rounded-2xl border border-border bg-canvas p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <HardDrive className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold text-ink tabular-nums" data-testid="storage-estimate-label">
                  {storage
                    ? `${formatBytes(storage.estimateUsageBytes)} used of ${formatBytes(storage.estimateQuotaBytes)} quota`
                    : 'Checking device storage…'}
                </span>
              </div>
              {storage?.isPersisted ? (
                <span className="inline-flex min-h-11 items-center gap-1 rounded-full bg-[#08A045]/12 px-3 text-[11px] font-bold text-[#08A045] shrink-0 whitespace-nowrap">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Protected storage
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestPersistence}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-ink/85 hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Protect from eviction
                </button>
              )}
            </div>

            <div
              role="progressbar"
              aria-label="Browser storage quota used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(storage?.percentOfQuotaUsed ?? 0)}
              className="h-2 w-full rounded-full bg-border/60 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${Math.max(storage?.estimateUsageBytes ? 2 : 0, storage?.percentOfQuotaUsed ?? 0)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink/70 tabular-nums">
              <span>
                Offline Qur’an packs:{' '}
                <strong className="text-ink tabular-nums" data-testid="offline-packs-bytes">
                  {formatBytes(storage?.totalOfflineQuranBytes ?? 0)}
                </strong>
              </span>
              <span>·</span>
              <span>
                {storage?.completeSurahsCount ?? 0} audio packs · {storage?.textPacksCount ?? 0} Surah text/WBW packs
              </span>
              {storage && (
                <>
                  <span>·</span>
                  <span>{formatBytes(storage.freeBytes)} free</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmPurgeTarget({ type: 'all' })}
            disabled={
              !storage ||
              (storage.textPacksCount === 0 &&
                storage.byReciter.length === 0 &&
                activeQueueJobs.length === 0)
            }
            data-testid="purge-all-btn"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-bold text-[#FF3A20] hover:border-[#FF3A20]/50 hover:bg-[#FF3A20]/10 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer shrink-0"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Purge All</span>
          </button>
        </div>

        {/* Controls Bar: Reciter + Presets + Download All */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-t border-border/70 pt-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <label htmlFor="offline-reciter-select" className="text-xs font-semibold text-ink/80 shrink-0">
              Reciter:
            </label>
            <select
              id="offline-reciter-select"
              value={selectedReciter}
              onChange={(e) => setSelectedReciter(e.target.value)}
              className="min-h-11 w-full sm:w-64 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink outline-none focus:border-primary cursor-pointer"
            >
              {availableReciters.map((r) => (
                <option className="bg-surface text-ink" key={r.identifier} value={r.identifier}>
                  {r.englishName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJumuahPack}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3.5 text-xs font-bold text-primary hover:bg-primary/20 transition cursor-pointer"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Jumu‘ah Pack (~12 MB)</span>
            </button>

            {(() => {
              const activeAllJob = (snapshot?.jobs ?? []).find(
                (j) =>
                  j.unitType === 'all' &&
                  j.reciterId === selectedReciter &&
                  (j.status === 'downloading' ||
                    j.status === 'queued' ||
                    j.status === 'paused' ||
                    j.status === 'error'),
              );
              if (activeAllJob) {
                return (
                  <div className="flex items-center gap-1.5">
                    {(activeAllJob.status === 'downloading' || activeAllJob.status === 'queued') ? (
                      <button
                        type="button"
                        onClick={() => offlineDownloadManager.pauseJob(activeAllJob.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap tabular-nums rounded-xl border border-primary/40 bg-primary/10 px-3.5 text-xs font-bold text-primary hover:bg-primary/20 transition cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause Full Qur’an ({activeAllJob.percent}%)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => offlineDownloadManager.resumeJob(activeAllJob.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap tabular-nums rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-fg hover:bg-primary-hover transition cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resume Full Qur’an ({activeAllJob.percent}%)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => offlineDownloadManager.cancelJob(activeAllJob.id)}
                      aria-label="Cancel full Qur'an download"
                      className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-[#FF3A20] hover:bg-[#FF3A20]/10 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                );
              }
              return (
                <button
                  type="button"
                  onClick={() => setConfirmDownloadAll(true)}
                  data-testid="download-all-trigger"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-fg shadow-xs hover:bg-primary-hover transition cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download All ({formatBytes(estimatedFullQuranBytes, 0)})</span>
                </button>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Download All Confirmation Card */}
      {confirmDownloadAll && (
        <div
          role="region"
          aria-label="Confirm full Qur'an download"
          className="rounded-2xl border border-primary/40 bg-primary/8 p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-ink">
                Download All 114 Surahs (~{formatBytes(estimatedFullQuranBytes)})
              </h3>
              <p className="text-xs text-ink/75 leading-relaxed">
                This queues all 6,236 Āyāt (Uthmani text, translation, transliteration, word-by-word meanings, and studio audio for{' '}
                <strong>{availableReciters.find((r) => r.identifier === selectedReciter)?.englishName}</strong>). You can pause or resume anytime.
              </p>
              {insufficientSpaceForAll && (
                <p className="text-xs font-bold text-[#FF3A20]">
                  Warning: Reported free space ({formatBytes(storage?.freeBytes ?? 0)}) may be less than the full package size.
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmDownloadAll}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-fg hover:bg-primary-hover transition cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Confirm &amp; Start Queue</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDownloadAll(false)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Prompt for Purge Actions */}
      {confirmPurgeTarget && (
        <div
          role="alertdialog"
          aria-labelledby="confirm-purge-heading"
          className="rounded-2xl border border-[#FF3A20]/40 bg-[#FF3A20]/10 p-4 space-y-3"
        >
          <div className="space-y-1">
            <h3 id="confirm-purge-heading" className="text-sm font-bold text-[#FF3A20]">
              {confirmPurgeTarget.type === 'all'
                ? 'Purge ALL Offline Qur’an Text & Audio?'
                : confirmPurgeTarget.type === 'reciter'
                  ? `Purge all cached audio for ${confirmPurgeTarget.reciterName}?`
                  : `Remove offline text & audio for ${confirmPurgeTarget.surahName}?`}
            </h3>
            <p className="text-xs text-ink/80">
              Cached audio blobs and offline metadata will be removed immediately to free storage. You can re-download anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="confirm-purge-btn"
              onClick={executeConfirmedPurge}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#FF3A20] px-4 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Confirm Purge</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmPurgeTarget(null)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas transition cursor-pointer"
            >
              Keep Files
            </button>
          </div>
        </div>
      )}

      {/* Sub-navigation Tabs: Surahs | Juz (30) | Storage Inspector */}
      <div
        role="tablist"
        aria-label="Offline Qur'an Views"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-canvas p-1"
      >
        {(
          [
            { id: 'surahs', label: 'Surahs (114)' },
            { id: 'juz', label: 'Juz (30)' },
            { id: 'storage', label: 'Storage Inspector' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-11 rounded-xl px-3 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-surface text-primary shadow-2xs border border-border/60'
                  : 'text-ink/70 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Surahs List */}
      {subTab === 'surahs' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-1">
            <Search className="h-4 w-4 text-ink/50 shrink-0" aria-hidden="true" />
            <label htmlFor="offline-surah-search" className="sr-only">
              Filter Surahs by name or number
            </label>
            <input
              id="offline-surah-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Surah by name or number (e.g. Kawthar, 108, Kahf)…"
              className="min-h-10 w-full bg-transparent text-xs text-ink placeholder:text-ink/45 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-ink/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div
            className={`divide-y divide-border/60 rounded-2xl border border-border bg-surface overscroll-contain overflow-y-auto ${
              mode === 'modal' ? 'max-h-[44svh] sm:max-h-[48vh]' : 'max-h-[34rem]'
            }`}
          >
            {filteredSurahs.map((surah) => {
              const { state, percent, jobId, cachedBytes } = deriveSurahRowState(
                snapshot,
                surah.number,
                selectedReciter,
              );
              const isCurrent = currentSurahNumber === surah.number;
              const estBytes = estimateDownloadSizeBytes(surah.numberOfAyahs);

              return (
                <OfflineSurahRow
                  key={surah.number}
                  surahNumber={surah.number}
                  surahName={surah.name}
                  surahEnglishName={surah.englishName}
                  numberOfAyahs={surah.numberOfAyahs}
                  revelationType={surah.revelationType}
                  state={state}
                  percent={percent}
                  jobId={jobId}
                  cachedBytes={cachedBytes}
                  estBytes={estBytes}
                  isCurrent={isCurrent}
                  showReadButton={Boolean(onSurahSelect)}
                  onQueueSurah={handleQueueSurah}
                  onPauseJob={handlePauseJob}
                  onResumeJob={handleResumeJob}
                  onCancelJob={handleCancelJob}
                  onSurahSelect={onSurahSelect}
                  onRequestPurgeSurah={handleRequestPurgeSurah}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Juz View (1-30) */}
      {subTab === 'juz' && (
        <div
          className={`divide-y divide-border/60 rounded-2xl border border-border bg-surface overscroll-contain overflow-y-auto ${
            mode === 'modal' ? 'max-h-[44svh] sm:max-h-[48vh]' : 'max-h-[36rem]'
          }`}
        >
          {JUZ_CATALOG.map((juz) => {
            const { state, percent, completedAyahs, totalAyahs, jobId } = deriveJuzRowState(
              snapshot,
              juz,
              selectedReciter,
            );
            const firstSeg = juz.segments[0];
            const lastSeg = juz.segments[juz.segments.length - 1];
            const rangeLabel = `Surah ${firstSeg?.surah}:${firstSeg?.startAyah} – ${lastSeg?.surah}:${lastSeg?.endAyah}`;
            const estBytes = estimateDownloadSizeBytes(totalAyahs);

            return (
              <OfflineJuzRow
                key={juz.juz}
                juzNumber={juz.juz}
                name={juz.name}
                arabicName={juz.arabicName}
                rangeLabel={rangeLabel}
                state={state}
                percent={percent}
                completedAyahs={completedAyahs}
                totalAyahs={totalAyahs}
                estBytes={estBytes}
                jobId={jobId}
                onQueueJuz={handleQueueJuz}
                onPauseJob={handlePauseJob}
                onResumeJob={handleResumeJob}
                onCancelJob={handleCancelJob}
              />
            );
          })}
        </div>
      )}

      {/* Tab 3: Storage Inspector (Per-Reciter + Per-Surah Breakdown) */}
      {subTab === 'storage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="rounded-2xl border border-border bg-surface p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">
                Text &amp; WBW Metadata (IndexedDB)
              </span>
              <p className="mt-1 text-lg font-bold text-ink">
                {formatBytes(storage?.textBytes ?? 0)}
              </p>
              <span className="text-[11px] text-ink/65">
                {storage?.textPacksCount ?? 0} of 114 Surahs
              </span>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">
                Audio Packs (CacheStorage)
              </span>
              <p className="mt-1 text-lg font-bold text-ink">
                {formatBytes(storage?.audioBytes ?? 0)}
              </p>
              <span className="text-[11px] text-ink/65">
                {storage?.byReciter.length ?? 0} reciters cached
              </span>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">
                Browser Quota Estimate
              </span>
              <p className="mt-1 text-lg font-bold text-primary">
                {formatBytes(storage?.estimateUsageBytes ?? 0)}
              </p>
              <span className="text-[11px] text-ink/65">
                of {formatBytes(storage?.estimateQuotaBytes ?? 0)} ({storage?.percentOfQuotaUsed ?? 0}%)
              </span>
            </div>
          </div>

          {!storage || storage.byReciter.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-canvas/50 p-6 text-center text-xs text-ink/70">
              No offline Qur’an audio packs downloaded yet. Select a Surah or Juz to download for offline listening.
            </div>
          ) : (
            <div className="space-y-3">
              {storage.byReciter.map((bucket) => (
                <section
                  key={bucket.reciterId}
                  className="rounded-2xl border border-border bg-surface p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-ink">{bucket.reciterName}</h3>
                        {bucket.unavailableUpstream && (
                          <span className="rounded-full border border-[#DDB771]/50 bg-[#DDB771]/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-[#DDB771]">
                            Archived locally (unavailable upstream)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink/65">
                        {bucket.completeSurahCount} complete Surahs ({bucket.audioAyahCount} Āyāt) ·{' '}
                        <strong className="text-ink">{formatBytes(bucket.bytesUsed)}</strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmPurgeTarget({
                          type: 'reciter',
                          reciterId: bucket.reciterId,
                          reciterName: bucket.reciterName,
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 text-xs font-bold text-[#FF3A20] hover:border-[#FF3A20]/50 hover:bg-[#FF3A20]/10 transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Purge Reciter</span>
                    </button>
                  </div>

                  <div className="divide-y divide-border/50 rounded-xl border border-border/70 bg-canvas/60 max-h-60 overflow-y-auto overscroll-contain">
                    {bucket.surahs.map((s) => (
                      <div
                        key={`${bucket.reciterId}-${s.surahNumber}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-ink">
                            {s.surahNumber}. {s.surahEnglishName}
                          </span>
                          <span className="ml-2 text-[11px] text-ink/65">
                            ({s.completedAyahs}/{s.totalAyahs} Āyāt · {formatBytes(s.bytesUsed)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmPurgeTarget({
                              type: 'surah',
                              surahNumber: s.surahNumber,
                              surahName: s.surahEnglishName,
                              reciterId: bucket.reciterId,
                            })
                          }
                          aria-label={`Delete ${s.surahEnglishName} for ${bucket.reciterName}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-ink/60 hover:text-[#FF3A20] hover:bg-[#FF3A20]/10 focus-visible:outline-2 focus-visible:outline-primary transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Queue Strip (docked below main list so async completion never shifts primary controls) */}
      {activeQueueJobs.length > 0 && (
        <section aria-label="Active download queue" className="rounded-2xl border border-primary/30 bg-surface p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Download Queue ({activeQueueJobs.length})
            </span>
            <button
              type="button"
              onClick={() => offlineDownloadManager.pauseAll()}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-ink/75 hover:text-ink underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
            >
              Pause All
            </button>
          </div>

          <div className="space-y-2">
            {activeQueueJobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-border bg-canvas p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-ink truncate">{job.label}</span>
                    <span className="text-[11px] text-ink/60">({job.reciterName})</span>
                    <span className="tabular-nums text-[11px] font-bold text-primary tabular-nums">
                      {job.percent}% ({job.completedAyahs}/{job.totalAyahs})
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-200"
                      style={{ width: `${job.percent}%` }}
                    />
                  </div>
                  {job.error && (
                    <p className="text-[11px] font-medium text-[#FF3A20]">{job.error}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {job.status === 'downloading' || job.status === 'queued' ? (
                    <button
                      type="button"
                      onClick={() => offlineDownloadManager.pauseJob(job.id)}
                      aria-label={`Pause ${job.label}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-canvas cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => offlineDownloadManager.resumeJob(job.id)}
                      aria-label={`Resume ${job.label}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-fg hover:bg-primary-hover cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => offlineDownloadManager.cancelJob(job.id)}
                    aria-label={`Cancel ${job.label}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-ink/75 hover:text-[#FF3A20] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Status Feedback Banner (docked below list so async status changes never cause layout shift) */}
      {statusBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            statusBanner.tone === 'error'
              ? 'border-[#FF3A20]/40 bg-[#FF3A20]/10 text-[#FF3A20]'
              : statusBanner.tone === 'success'
                ? 'border-[#08A045]/40 bg-[#08A045]/10 text-[#08A045]'
                : 'border-border bg-canvas text-ink'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Dismiss status message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
