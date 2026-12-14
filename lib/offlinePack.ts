/**
 * Offline pack — lets the user opt in to downloading every Dhikrly page
 * (plus the scripts, styles, icons and sounds those pages need) so the whole
 * app keeps working without a connection.
 *
 * The browser work happens in `public/sw.js` (message `CACHE_OFFLINE_PACK`).
 * This module owns the route list, the user's choice, and the page ↔ worker
 * messaging. Anything the user records while offline stays in localStorage /
 * IndexedDB and is pushed by the existing sync queues (`useSync`,
 * `useSalahSync`) once the connection returns.
 */

import { crawlOfflinePack, type CrawlResult } from '@/lib/offlinePackCrawl';

export const OFFLINE_PACK_STORAGE_KEY = 'dhikrly_offline_pack_v1';
export const OFFLINE_PACK_EVENT = 'dhikrly:offline-pack-updated';
export const BACKGROUND_SYNC_TAG = 'dhikrly-sync';
/** Must match OFFLINE_PACK_PREFIX and OFFLINE_PACK_MANIFEST in public/sw.js. */
export const OFFLINE_PACK_CACHE_PREFIX = 'dhikrly-offline-pack';
export const OFFLINE_PACK_MANIFEST_URL = '/__offline-pack-manifest';

/** Every page that should open offline. Dynamic/auth-only routes are excluded. */
export const OFFLINE_PACK_ROUTES: readonly string[] = [
  '/',
  '/today',
  '/salah',
  '/adhkar',
  '/adhkar/library',
  '/quran',
  '/tasbeeh',
  '/qibla',
  '/halal',
  '/masjids',
  '/sunnah',
  '/tadabbur',
  '/names',
  '/books',
  '/qada',
  '/ramadan',
  '/zakat',
  '/umrah',
  '/ambient',
  '/insights',
  '/settings',
  '/download',
  '/about',
  '/privacy-policy',
  '/terms',
];

const TASBIH_MATERIALS = ['amber', 'olive-wood', 'onyx', 'sandalwood', 'turquoise'] as const;

/** Static files that pages load lazily (not referenced in the initial HTML). */
export function offlinePackAssets(): string[] {
  const sounds = TASBIH_MATERIALS.flatMap((material) => [
    ...[1, 2, 3, 4, 5, 6].map((n) => `/sounds/tasbeeh/${material}/count-${n}.wav`),
    ...[1, 2, 3].map((n) => `/sounds/tasbeeh/${material}/undo-${n}.wav`),
  ]);
  return [
    '/manifest.json',
    '/changelog.json',
    '/favicon.ico',
    '/favicon.svg',
    '/apple-touch-icon.png',
    '/app-icon/dhikrly-app-icon-square-192.png',
    '/app-icon/dhikrly-app-icon-square-512.png',
    '/app-icon/dhikrly-app-icon-rounded-120.png',
    '/logos/dhikrly-logo-horizontal-transparent.svg',
    '/logos/dhikrly-logo-horizontal-on-pine.svg',
    '/symbol/dhikrly-symbol-gold-on-pine.svg',
    '/symbol/dhikrly-symbol-gold.svg',
    '/symbol/dhikrly-symbol-pine.svg',
    '/icons/compass.svg',
    '/icons/crescent.svg',
    '/icons/lamp.svg',
    '/icons/mihrab.svg',
    '/icons/open-book.svg',
    '/icons/prayer-beads.svg',
    '/illustration/dhikrly-dawn-prayer.svg',
    ...sounds,
  ];
}

export function offlinePackUrls(): string[] {
  return [...OFFLINE_PACK_ROUTES, ...offlinePackAssets()];
}

export type OfflinePackStatus = 'unset' | 'declined' | 'downloading' | 'ready' | 'error';

export interface OfflinePackState {
  status: OfflinePackStatus;
  /** Files saved in the last run. */
  saved: number;
  total: number;
  /** URLs that could not be saved in the last run. */
  failed: string[];
  /** Whether the browser agreed to keep the files when storage runs low. */
  persisted: boolean;
  updatedAt: string | null;
}

export const DEFAULT_OFFLINE_PACK_STATE: OfflinePackState = {
  status: 'unset',
  saved: 0,
  total: 0,
  failed: [],
  persisted: false,
  updatedAt: null,
};

const STATUSES: readonly OfflinePackStatus[] = ['unset', 'declined', 'downloading', 'ready', 'error'];

/** A download that hasn't reported progress for this long is treated as interrupted. */
export const DOWNLOAD_STALE_MS = 90_000;

/** True while this tab is running a download; other tabs rely on `updatedAt`. */
let downloadRunningHere = false;

export function sanitizeOfflinePackState(raw: unknown, now = Date.now()): OfflinePackState {
  if (!raw || typeof raw !== 'object') return DEFAULT_OFFLINE_PACK_STATE;
  const v = raw as Partial<OfflinePackState>;
  const status = STATUSES.includes(v.status as OfflinePackStatus)
    ? (v.status as OfflinePackStatus)
    : 'unset';
  const count = (n: unknown) => (Number.isSafeInteger(n) && Number(n) >= 0 ? Number(n) : 0);
  return {
    // A download interrupted by closing the tab must not look like it is still running,
    // but one that is still reporting progress (here or in another tab) is left alone.
    status:
      status === 'downloading' &&
      !downloadRunningHere &&
      !(typeof v.updatedAt === 'string' && now - Date.parse(v.updatedAt) < DOWNLOAD_STALE_MS)
        ? 'error'
        : status,
    saved: count(v.saved),
    total: count(v.total),
    failed: Array.isArray(v.failed) ? v.failed.filter((u): u is string => typeof u === 'string').slice(0, 50) : [],
    persisted: v.persisted === true,
    updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : null,
  };
}

export function loadOfflinePackState(): OfflinePackState {
  if (typeof window === 'undefined') return DEFAULT_OFFLINE_PACK_STATE;
  try {
    return sanitizeOfflinePackState(JSON.parse(localStorage.getItem(OFFLINE_PACK_STORAGE_KEY) ?? 'null'));
  } catch {
    return DEFAULT_OFFLINE_PACK_STATE;
  }
}

export function saveOfflinePackState(state: OfflinePackState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(OFFLINE_PACK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full — the pack itself still works; only the remembered choice is lost.
  }
  window.dispatchEvent(new CustomEvent(OFFLINE_PACK_EVENT, { detail: state }));
}

/** Ask once, automatically; after that the choice lives in Settings. */
export function shouldOfferOfflinePack(state: OfflinePackState, supported: boolean): boolean {
  return supported && state.status === 'unset';
}

export function isOfflinePackSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'caches' in window;
}

export function progressPercent(state: Pick<OfflinePackState, 'saved' | 'total'>): number {
  if (state.total <= 0) return 0;
  return Math.min(100, Math.round((state.saved / state.total) * 100));
}

export function declineOfflinePack(): void {
  saveOfflinePackState({ ...loadOfflinePackState(), status: 'declined', updatedAt: new Date().toISOString() });
}

/** `navigator.serviceWorker.ready` never settles when no worker is registered (e.g. dev). */
export function serviceWorkerReady(ms = 8000): Promise<ServiceWorkerRegistration> {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('Service worker unavailable')), ms)),
  ]);
}

interface WorkerProgress {
  type: 'OFFLINE_PACK_PROGRESS';
  saved: number;
  total: number;
}
interface WorkerDone {
  type: 'OFFLINE_PACK_DONE';
  saved: number;
  total: number;
  failed: string[];
}

/**
 * Download the pack. Asks the browser for persistent storage first (Firefox
 * shows a permission prompt; Chromium decides silently), then hands the URL
 * list to the service worker and mirrors its progress into localStorage.
 */
export async function downloadOfflinePack(): Promise<OfflinePackState> {
  if (!isOfflinePackSupported()) {
    const state = { ...loadOfflinePackState(), status: 'error' as const, updatedAt: new Date().toISOString() };
    saveOfflinePackState(state);
    return state;
  }

  let persisted = false;
  try {
    persisted = (await navigator.storage?.persist?.()) ?? false;
  } catch {
    persisted = false;
  }

  const urls = offlinePackUrls();
  const base: OfflinePackState = {
    status: 'downloading',
    saved: 0,
    total: urls.length,
    failed: [],
    persisted,
    updatedAt: new Date().toISOString(),
  };
  saveOfflinePackState(base);

  downloadRunningHere = true;
  const onProgress = (p: { saved: number; total: number }) =>
    saveOfflinePackState({ ...base, saved: p.saved, total: p.total, updatedAt: new Date().toISOString() });

  try {
    const worker = await packCapableWorker();
    // The worker keeps going if the user leaves the page; the page fallback
    // covers an older worker that doesn't know how to download the pack.
    const result = worker ? await downloadInWorker(worker, urls, onProgress) : await downloadInPage(urls, onProgress);

    const pagesFailed = result.failed.filter((u) => OFFLINE_PACK_ROUTES.includes(u));
    const state: OfflinePackState = {
      status: pagesFailed.length > 0 ? 'error' : 'ready',
      saved: result.saved,
      total: result.total,
      failed: result.failed,
      persisted,
      updatedAt: new Date().toISOString(),
    };
    downloadRunningHere = false;
    saveOfflinePackState(state);
    return state;
  } catch {
    downloadRunningHere = false;
    const state: OfflinePackState = {
      ...loadOfflinePackState(),
      status: 'error',
      persisted,
      updatedAt: new Date().toISOString(),
    };
    saveOfflinePackState(state);
    return state;
  }
}

/** Page names for the pages that failed, for the error message. */
export function failedPageLabels(failed: readonly string[]): string[] {
  return failed
    .filter((u) => OFFLINE_PACK_ROUTES.includes(u))
    .map((u) => (u === '/' ? 'Home' : u.slice(1).replace(/\//g, ' › ').replace(/^./, (c) => c.toUpperCase())));
}

/**
 * The active worker, if it can build the pack. A worker from before the
 * offline pack existed never answers `OFFLINE_PACK_INFO`, so it is skipped.
 */
async function packCapableWorker(): Promise<ServiceWorker | null> {
  let registration: ServiceWorkerRegistration;
  try {
    registration = await serviceWorkerReady();
  } catch {
    return null;
  }
  const worker = registration.active;
  if (!worker) return null;
  const answered = await new Promise<boolean>((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => resolve(false), 2500);
    channel.port1.onmessage = (e: MessageEvent<{ type?: string }>) => {
      window.clearTimeout(timer);
      resolve(e.data?.type === 'OFFLINE_PACK_INFO');
    };
    worker.postMessage({ type: 'OFFLINE_PACK_INFO' }, [channel.port2]);
  });
  return answered ? worker : null;
}

/** Fails only if the worker goes quiet for a full minute, not after a fixed total time. */
function downloadInWorker(
  worker: ServiceWorker,
  urls: string[],
  onProgress: (p: { saved: number; total: number }) => void,
): Promise<WorkerDone> {
  return new Promise<WorkerDone>((resolve, reject) => {
    const channel = new MessageChannel();
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => reject(new Error('Offline download stalled')), 60_000);
    };
    arm();
    channel.port1.onmessage = (event: MessageEvent<WorkerProgress | WorkerDone>) => {
      const data = event.data;
      if (data?.type === 'OFFLINE_PACK_PROGRESS') {
        arm();
        onProgress(data);
      } else if (data?.type === 'OFFLINE_PACK_DONE') {
        window.clearTimeout(timer);
        resolve(data);
      }
    };
    worker.postMessage({ type: 'CACHE_OFFLINE_PACK', urls }, [channel.port2]);
  });
}

/** Same crawl, run by the page into the same kind of cache the worker serves from. */
async function downloadInPage(
  urls: string[],
  onProgress: (p: { saved: number; total: number }) => void,
): Promise<CrawlResult> {
  const cacheName = `${OFFLINE_PACK_CACHE_PREFIX}-${Date.now()}`;
  const cache = await caches.open(cacheName);
  const result = await crawlOfflinePack(urls, {
    fetch: (url, init) => fetch(url, init),
    cache,
    report: onProgress,
  });
  await cache.put(
    OFFLINE_PACK_MANIFEST_URL,
    new Response(JSON.stringify({ urls, swVersion: null, createdAt: new Date().toISOString(), saved: result.saved }), {
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((k) => k.startsWith(OFFLINE_PACK_CACHE_PREFIX) && k !== cacheName).map((k) => caches.delete(k)),
  );
  return result;
}

/** Remove the downloaded pack (pages still cache normally as they are visited). */
export async function removeOfflinePack(): Promise<void> {
  if (isOfflinePackSupported()) {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(OFFLINE_PACK_CACHE_PREFIX)).map((k) => caches.delete(k)));
  }
  saveOfflinePackState({ ...DEFAULT_OFFLINE_PACK_STATE, status: 'declined', updatedAt: new Date().toISOString() });
}

/**
 * Ask the browser to wake the service worker when the connection returns, even
 * if the tab was in the background. Browsers without Background Sync fall back
 * to the `online` event, which every sync hook already listens to.
 */
export async function requestBackgroundSync(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const registration = (await serviceWorkerReady()) as ServiceWorkerRegistration & {
      sync?: { register: (tag: string) => Promise<void> };
    };
    if (!registration.sync) return false;
    await registration.sync.register(BACKGROUND_SYNC_TAG);
    return true;
  } catch {
    return false;
  }
}
