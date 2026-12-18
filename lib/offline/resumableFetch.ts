import {
  deleteChunkState,
  loadChunkState,
  putCachedAudioBlob,
  saveChunkState,
  validateAudioBlob,
} from './storage';

const DIRECT_CORS_HOSTS = new Set([
  'verses.quran.foundation',
  'mirrors.quranicaudio.com',
  'audio.qurancdn.com',
]);

export function toFetchableAudioUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  if (rawUrl.startsWith('/') && !rawUrl.startsWith('//')) {
    return rawUrl;
  }
  const normalized = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
  try {
    const parsed = new URL(normalized);
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return normalized;
    }
    if (DIRECT_CORS_HOSTS.has(parsed.hostname)) {
      return normalized;
    }
    return `/api/quran/audio?url=${encodeURIComponent(normalized)}`;
  } catch {
    return rawUrl;
  }
}

export class QuotaExceededDownloadError extends Error {
  constructor(message = 'Device storage quota exceeded during offline download.') {
    super(message);
    this.name = 'QuotaExceededError';
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof QuotaExceededDownloadError) return true;
  if (err instanceof DOMException) {
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22
    );
  }
  if (err instanceof Error && err.name === 'QuotaExceededError') return true;
  return false;
}

export function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error && err.name === 'AbortError') return true;
  return false;
}

export interface BackoffOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  maxRetries?: number;
  random?: () => number;
}

/**
 * Exponential backoff with equal jitter: [0.5 * cap, 1.0 * cap]
 * Prevent thundering herd while maintaining predictable minimum backoff.
 */
export function calculateBackoffDelayMs(
  attempt: number,
  options: BackoffOptions = {},
): number {
  const base = options.baseDelayMs ?? 400;
  const maxDelay = options.maxDelayMs ?? 15_000;
  const rng = options.random ?? Math.random;
  const exp = Math.min(maxDelay, base * Math.pow(2, Math.max(0, attempt)));
  const jitterFactor = 0.5 + Math.max(0, Math.min(1, rng())) * 0.5;
  return Math.round(exp * jitterFactor);
}

export async function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function retryWithBackoff<T>(
  operation: (attempt: number) => Promise<T>,
  options: BackoffOptions & { signal?: AbortSignal } = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      if (isAbortError(err) || isQuotaExceededError(err)) {
        throw err;
      }
      // Do not retry HTTP 404 (resource removed upstream)
      if (err instanceof Error && err.message.includes('HTTP 404')) {
        throw err;
      }
      if (attempt >= maxRetries) {
        break;
      }
      const delay = calculateBackoffDelayMs(attempt, options);
      await sleepWithAbort(delay, options.signal);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Operation failed after retries');
}

export interface ResumableDownloadOptions {
  canonicalUrl: string;
  reciterId: string;
  surahNumber: number;
  ayahNumber: number;
  signal?: AbortSignal;
  chunkSizeBytes?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
  onBytesProgress?: (receivedBytes: number, totalBytes: number) => void;
}

/**
 * Downloads an audio asset cleanly with persisted partial byte chunks in idb-keyval,
 * supporting HTTP Range requests for resumable downloads in Safari / Firefox / Electron,
 * fallback to full streaming when Range is unsupported, and audio header/size integrity checks.
 */
export async function downloadAudioResumable(
  opts: ResumableDownloadOptions,
): Promise<{ blob: Blob; byteLength: number }> {
  const fetchFn = opts.fetchImpl ?? fetch;
  const fetchUrl = toFetchableAudioUrl(opts.canonicalUrl);
  const chunkSize = opts.chunkSizeBytes ?? 64 * 1024; // 64 KB chunks

  const state = await loadChunkState(opts.canonicalUrl);
  let startByte = state?.receivedBytes ?? 0;
  let totalBytes = state?.totalBytes ?? 0;
  let etag = state?.etag;
  let contentType = state?.contentType ?? 'audio/mpeg';
  const chunks: Uint8Array[] = state?.chunks ? [...state.chunks] : [];

  const finalizeAndCache = async (finalBlob: Blob, expectedSize: number | null) => {
    const validation = await validateAudioBlob(finalBlob, expectedSize);
    if (!validation.valid) {
      await deleteChunkState(opts.canonicalUrl);
      throw new Error(`Corrupted audio download (${validation.reason})`);
    }
    try {
      await putCachedAudioBlob(opts.canonicalUrl, finalBlob);
      await deleteChunkState(opts.canonicalUrl);
    } catch (storageErr) {
      if (isQuotaExceededError(storageErr)) {
        throw new QuotaExceededDownloadError();
      }
      throw storageErr;
    }
    return { blob: finalBlob, byteLength: finalBlob.size };
  };

  // If already have all bytes buffered from prior paused session, verify & assemble immediately
  if (totalBytes > 0 && startByte >= totalBytes && chunks.length > 0) {
    const combined = new Blob(chunks as BlobPart[], { type: contentType });
    if (combined.size === totalBytes) {
      try {
        return await finalizeAndCache(combined, totalBytes);
      } catch {
        // Corrupt local chunk buffer -> restart cleanly
        startByte = 0;
        totalBytes = 0;
        chunks.length = 0;
      }
    }
  }

  return retryWithBackoff(
    async () => {
      // Loop Range requests until entire resource is downloaded or server falls back to 200 full body
      while (true) {
        if (opts.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        const endByte = startByte + chunkSize - 1;
        const headers: Record<string, string> = {};
        headers['Range'] = `bytes=${startByte}-${endByte}`;
        if (etag && startByte > 0) {
          headers['If-Range'] = etag;
        }

        const response = await fetchFn(fetchUrl, {
          headers,
          signal: opts.signal,
        });

        if (response.status === 404) {
          throw new Error('HTTP 404 audio resource unavailable');
        }
        if (response.status === 416) {
          // Requested range not satisfiable -> reset partial buffer and retry full download
          await deleteChunkState(opts.canonicalUrl);
          startByte = 0;
          totalBytes = 0;
          chunks.length = 0;
          continue;
        }
        if (!response.ok && response.status !== 206) {
          throw new Error(`HTTP ${response.status} fetching audio`);
        }

        const respEtag = response.headers.get('etag') || undefined;
        contentType = response.headers.get('content-type') || 'audio/mpeg';

        if (response.status === 200) {
          // Server ignored Range or restarted after If-Range mismatch -> stream full body
          const buf = new Uint8Array(await response.arrayBuffer());
          const headerLen = Number(response.headers.get('content-length'));
          const expectedLen = Number.isFinite(headerLen) && headerLen > 0 ? headerLen : buf.byteLength;
          opts.onBytesProgress?.(buf.byteLength, expectedLen);
          const fullBlob = new Blob([buf], { type: contentType });
          return await finalizeAndCache(fullBlob, headerLen > 0 ? headerLen : null);
        }

        // HTTP 206 Partial Content
        const contentRange = response.headers.get('content-range'); // e.g. "bytes 0-65535/146830"
        if (etag && respEtag && respEtag !== etag && startByte > 0) {
          // Upstream file changed mid-resume -> reset cleanly
          startByte = 0;
          chunks.length = 0;
          etag = respEtag;
          continue;
        }
        etag = respEtag;

        if (contentRange) {
          const match = contentRange.match(/\/(\d+|\*)$/);
          if (match && match[1] !== '*') {
            totalBytes = Number(match[1]);
          }
        }

        const chunkBuf = new Uint8Array(await response.arrayBuffer());
        if (chunkBuf.byteLength === 0) break;

        chunks.push(chunkBuf);
        startByte += chunkBuf.byteLength;
        opts.onBytesProgress?.(startByte, totalBytes || startByte);

        try {
          await saveChunkState({
            url: opts.canonicalUrl,
            reciterId: opts.reciterId,
            surahNumber: opts.surahNumber,
            ayahNumber: opts.ayahNumber,
            receivedBytes: startByte,
            totalBytes: totalBytes || startByte,
            etag,
            contentType,
            chunks,
            updatedAt: new Date().toISOString(),
          });
        } catch (storageErr) {
          if (isQuotaExceededError(storageErr)) {
            throw new QuotaExceededDownloadError();
          }
        }

        if (totalBytes > 0 && startByte >= totalBytes) {
          break;
        }
        // If totalBytes wasn't reported and received chunk is smaller than requested, we reached EOF
        if (!totalBytes && chunkBuf.byteLength < chunkSize) {
          totalBytes = startByte;
          break;
        }
      }

      const finalBlob = new Blob(chunks as BlobPart[], { type: contentType });
      return await finalizeAndCache(finalBlob, totalBytes > 0 ? totalBytes : null);
    },
    {
      signal: opts.signal,
      maxRetries: opts.maxRetries ?? 3,
      baseDelayMs: opts.baseDelayMs,
    },
  );
}

/* ── Service Worker Background Fetch Bridge (Progressive Enhancement) ── */

export function isBackgroundFetchSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return 'serviceWorker' in navigator && 'BackgroundFetchManager' in window;
}

export interface BackgroundFetchRequestResult {
  started: boolean;
  bgFetchId?: string;
}

export async function tryStartBackgroundFetch(
  id: string,
  title: string,
  audioEntries: { canonicalUrl: string }[],
  estimatedTotalBytes: number,
  signal?: AbortSignal,
): Promise<BackgroundFetchRequestResult> {
  if (!isBackgroundFetchSupported() || audioEntries.length === 0 || signal?.aborted) {
    return { started: false };
  }
  try {
    // serviceWorker.ready never settles when no worker is active (first visit,
    // dev builds), which used to leave the whole download queue stuck. Use the
    // current registration instead, and give up quickly or on abort.
    const active = await Promise.race([
      navigator.serviceWorker.getRegistration().then((r) => (r?.active ? r : undefined)),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500)),
      new Promise<undefined>((resolve) => signal?.addEventListener('abort', () => resolve(undefined), { once: true })),
    ]);
    if (!active || signal?.aborted) return { started: false };
    const registration = active as ServiceWorkerRegistration & {
      backgroundFetch?: {
        fetch: (
          id: string,
          requests: (RequestInfo | string)[],
          options?: {
            title?: string;
            icons?: { src: string; sizes?: string; type?: string }[];
            downloadTotal?: number;
          },
        ) => Promise<{ id: string }>;
      };
    };
    if (!registration?.backgroundFetch) return { started: false };

    const urls = audioEntries.map((e) => toFetchableAudioUrl(e.canonicalUrl));
    const reg = await registration.backgroundFetch.fetch(id, urls, {
      title,
      icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      downloadTotal: estimatedTotalBytes,
    });
    return { started: true, bgFetchId: reg.id };
  } catch {
    // Background Fetch can be disallowed if user denied permission, window not visible, or cross-origin restrictions
    return { started: false };
  }
}
