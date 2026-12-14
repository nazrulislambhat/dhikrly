/* ──────────────────────────────────────────────────────────────
   Service Worker — Daily Adhkār & Du'ā PWA
   Strategy: Cache-first for static assets, network-first for pages
────────────────────────────────────────────────────────────── */

const CACHE_NAME = 'dhikrly-v2.9';
/* User-approved "download everything" pack. Kept across SW versions and
   refreshed by the page when its swVersion no longer matches CACHE_NAME. */
const OFFLINE_PACK_PREFIX = 'dhikrly-offline-pack';
const OFFLINE_PACK_MANIFEST = '/__offline-pack-manifest';
const BACKGROUND_SYNC_TAG = 'dhikrly-sync';
const CACHE_NAME = 'dhikrly-v2.8';
const AUDIO_CACHE_NAME = 'dhikrly-quran-audio-v2';
const LEGACY_AUDIO_CACHE_NAME = 'dhikrly-quran-audio-v1';
const PRESERVED_CACHES = new Set([CACHE_NAME, AUDIO_CACHE_NAME, LEGACY_AUDIO_CACHE_NAME]);
const STATIC_ASSETS = [
  '/',
  '/today',
  '/adhkar',
  '/salah',
  '/quran',
  '/tasbeeh',
  '/settings',
  '/manifest.json',
  '/favicon.ico',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/app-icon/dhikrly-app-icon-square-192.png',
  '/app-icon/dhikrly-app-icon-square-512.png',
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
];

function isQuranAudioRequest(url) {
  return (
    url.pathname === '/api/quran/audio' ||
    url.hostname.includes('islamic.network') ||
    url.hostname.includes('quran.foundation') ||
    url.hostname.includes('quranicaudio.com') ||
    url.hostname.includes('qurancdn.com') ||
    url.pathname.endsWith('.mp3')
  );
}

function getCanonicalAudioKey(url) {
  if (url.pathname === '/api/quran/audio') {
    const wrapped = url.searchParams.get('url');
    if (wrapped) return wrapped;
  }
  return url.toString();
}

async function createRangeResponseFromCache(cachedResponse, rangeHeader) {
  if (!rangeHeader) return cachedResponse;
  const arrayBuffer = await cachedResponse.arrayBuffer();
  const totalBytes = arrayBuffer.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) {
    return new Response(arrayBuffer, {
      status: 200,
      headers: cachedResponse.headers,
    });
  }
  const start = Math.min(Number(match[1]), totalBytes);
  const end = match[2] ? Math.min(Number(match[2]), totalBytes - 1) : totalBytes - 1;
  if (start > end || start >= totalBytes) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${totalBytes}` },
    });
  }
  const slice = arrayBuffer.slice(start, end + 1);
  const headers = new Headers(cachedResponse.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${totalBytes}`);
  headers.set('Content-Length', String(slice.byteLength));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(slice, { status: 206, statusText: 'Partial Content', headers });
}

/* ── Install: pre-cache static assets with fault tolerance ── */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Use individual caching so one missing optional asset never breaks SW installation
      return Promise.allSettled(
        STATIC_ASSETS.map((asset) =>
          fetch(asset, { cache: 'no-cache' })
            .then((res) => {
              if (res.ok) return cache.put(asset, res);
            })
            .catch(() => {})
        )
      );
    })
  );
});

/* ── Offline pack: fetch every page, then every asset those pages reference ── */
const NEXT_ASSET_RE = /\/_next\/static\/[^"'\\\s)<>]+/g;
const GOOGLE_FONTS_CSS_RE = /https:\/\/fonts\.googleapis\.com\/css2\?[^"')\s]+/g;
const FONT_SUBSETS = new Set(['arabic', 'latin', 'latin-ext']);

/** Font files from a Google Fonts stylesheet, limited to the scripts Dhikrly uses. */
function fontFilesFromGoogleCss(css) {
  const urls = [];
  const blocks = css.split('/*').slice(1);
  for (const block of blocks) {
    const subset = block.slice(0, block.indexOf('*/')).trim();
    if (!FONT_SUBSETS.has(subset)) continue;
    const match = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/.exec(block);
    if (match) urls.push(match[1]);
  }
  return urls;
}

function discoverAssets(url, contentType, text) {
  const found = new Set();
  if (contentType.includes('text/html') || contentType.includes('css') || contentType.includes('javascript')) {
    for (const m of text.match(NEXT_ASSET_RE) || []) found.add(m);
    for (const m of text.match(GOOGLE_FONTS_CSS_RE) || []) found.add(m.replace(/&amp;/g, '&'));
  }
  if (url.startsWith('https://fonts.googleapis.com/')) {
    for (const f of fontFilesFromGoogleCss(text)) found.add(f);
  }
  return [...found];
}

/* Same algorithm as lib/offlinePackCrawl.ts (the page's fallback copy). */
function isRetryable(status) {
  return status === null || status === 408 || status === 429 || status >= 500;
}

async function fetchWithRetry(url, attempts = 3) {
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let status = null;
    try {
      const sameOrigin = url.startsWith('/');
      const res = await fetch(url, { cache: 'no-cache', mode: sameOrigin ? 'same-origin' : 'cors', credentials: 'same-origin' });
      if (res.ok) return res;
      status = res.status;
      lastError = new Error(String(res.status));
    } catch (err) {
      lastError = err;
    }
    if (!isRetryable(status) || attempt === attempts) break;
    await new Promise((r) => setTimeout(r, 500 * attempt));
  }
  throw lastError;
}

/* A redirected response can't answer a navigation from the cache, so keep a plain copy. */
async function storable(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function cacheOfflinePack(urls, report) {
  const cacheName = `${OFFLINE_PACK_PREFIX}-${Date.now()}`;
  const cache = await caches.open(cacheName);
  const requested = new Set(urls);
  const queue = [...urls];
  const seen = new Set(urls);
  const failed = [];
  let saved = 0;

  async function worker() {
    while (queue.length > 0) {
      const url = queue.shift();
      try {
        const res = await fetchWithRetry(url);
        const contentType = res.headers.get('content-type') || '';
        const textual = /text\/html|css|javascript/.test(contentType) || url.startsWith('https://fonts.googleapis.com/');
        if (textual) {
          const text = await res.clone().text();
          for (const asset of discoverAssets(url, contentType, text)) {
            if (!seen.has(asset)) {
              seen.add(asset);
              queue.push(asset);
            }
          }
        }
        await cache.put(url, await storable(res));
        saved += 1;
      } catch {
        if (requested.has(url)) failed.push(url);
      }
      report({ saved, total: seen.size });
    }
  }

  await Promise.all(Array.from({ length: 6 }, worker));

  await cache.put(
    OFFLINE_PACK_MANIFEST,
    new Response(JSON.stringify({ urls, swVersion: CACHE_NAME, createdAt: new Date().toISOString(), saved }), {
      headers: { 'Content-Type': 'application/json' },
    })
  );

  // Only now drop older packs, so a failed refresh never leaves the user with nothing.
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((k) => k.startsWith(OFFLINE_PACK_PREFIX) && k !== cacheName).map((k) => caches.delete(k))
  );

  return { saved, total: seen.size, failed };
}

async function readPackManifest() {
  const keys = (await caches.keys()).filter((k) => k.startsWith(OFFLINE_PACK_PREFIX)).sort();
  for (const key of keys.reverse()) {
    const res = await (await caches.open(key)).match(OFFLINE_PACK_MANIFEST);
    if (res) return res.json();
  }
  return null;
}

/* ── Messages from the page ── */
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  const port = event.ports && event.ports[0];
  const type = event.data && event.data.type;

  if (type === 'CACHE_OFFLINE_PACK' && port && Array.isArray(event.data.urls)) {
    const urls = event.data.urls.filter((u) => typeof u === 'string' && u.startsWith('/'));
    event.waitUntil(
      cacheOfflinePack(urls, (p) => port.postMessage({ type: 'OFFLINE_PACK_PROGRESS', ...p }))
        .then((result) => port.postMessage({ type: 'OFFLINE_PACK_DONE', ...result }))
        .catch(() => port.postMessage({ type: 'OFFLINE_PACK_DONE', saved: 0, total: urls.length, failed: urls }))
    );
    return;
  }

  if (type === 'OFFLINE_PACK_INFO' && port) {
    event.waitUntil(
      readPackManifest()
        .then((m) => port.postMessage({ type: 'OFFLINE_PACK_INFO', swVersion: CACHE_NAME, packVersion: m ? m.swVersion : null }))
        .catch(() => port.postMessage({ type: 'OFFLINE_PACK_INFO', swVersion: CACHE_NAME, packVersion: null }))
    );
  }
});

/* ── Background Sync: the connection is back — ask open pages to drain their queues.
   Sync itself runs in the page, where the signed-in Supabase session lives. ── */
self.addEventListener('sync', (event) => {
  if (event.tag !== BACKGROUND_SYNC_TAG) return;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) client.postMessage({ type: 'SYNC_REQUESTED' });
    })
  );
});

/* ── Activate: purge old static caches while preserving Offline Qur'an audio cache ── */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !PRESERVED_CACHES.has(key) && !key.startsWith(OFFLINE_PACK_PREFIX))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ── Fetch: intelligent offline caching strategy ── */
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip chrome-extensions and Next.js webpack hot reload
  if (
    url.protocol.startsWith('chrome-extension') ||
    url.pathname.includes('webpack-hmr')
  ) {
    return;
  }

  // 0. Offline Qur'an Audio Routing: Cache-First (preserving Range support) -> Network Fallback
  if (isQuranAudioRequest(url)) {
    event.respondWith(
      (async () => {
        const rangeHeader = event.request.headers.get('range');
        const canonicalKey = getCanonicalAudioKey(url);
        try {
          const audioCache = await caches.open(AUDIO_CACHE_NAME);
          const matched =
            (await audioCache.match(canonicalKey)) ||
            (await audioCache.match(event.request.url)) ||
            (await caches.match(canonicalKey));
          if (matched) {
            return rangeHeader
              ? await createRangeResponseFromCache(matched, rangeHeader)
              : matched;
          }
        } catch {
          // ignore cache read failures and continue to network
        }
        try {
          return await fetch(event.request);
        } catch {
          return new Response('Audio offline and not downloaded', {
            status: 503,
            statusText: 'Offline',
          });
        }
      })()
    );
    return;
  }

  // Skip other dynamic API endpoints
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 1. Next.js Static Chunks & Build Artifacts: Cache-First (immutable by hash)
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return response;
          })
          .catch(() => cached || new Response('', { status: 408 }));
      })
    );
    return;
  }

  // 2. Same-origin pages / documents: Network-First with Cache & Shell fallback
  if (url.origin === location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(async () => {
          // If offline, attempt exact match first, then path/navigation fallback
          const cached = await caches.match(event.request);
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            const pathMatch = await caches.match(url.pathname, { ignoreSearch: true });
            if (pathMatch) return pathMatch;
            const home = await caches.match('/');
            if (home) return home;
            const adhkar = await caches.match('/adhkar');
            if (adhkar) return adhkar;
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
    );
    return;
  }

  // 3. Cross-origin static assets (fonts, audio, CDN icons): Cache-First
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => new Response('', { status: 408, statusText: 'Network unavailable' }));
    })
  );
});

/* ── Push Notifications ── */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = { body: event.data?.text() || "Time for your daily adhkār & du'ā" };
  }

  const title = data.title || 'Dhikrly — Adhkār & Qur’an 🌙';
  const options = {
    body: data.body || "Begin your session with remembrance and du'ā for peace of heart.",
    icon: data.icon || '/app-icon/dhikrly-app-icon-square-192.png',
    badge: data.badge || '/symbol/dhikrly-symbol-pine.png',
    image: data.image,
    tag: data.tag || 'dhikrly-reminder',
    renotify: true,
    requireInteraction: false,
    data: {
      url: data.url || '/',
      timestamp: Date.now(),
      ...data.data,
    },
    // Islamic gentle rhythm: short vibration, pause, short vibration, pause, long vibration
    vibrate: [120, 80, 120, 80, 240],
    actions: data.actions || [
      { action: 'open_app', title: 'Open Dhikrly 🤲' },
      { action: 'open_quran', title: 'Read Qur’an 📖' },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

/* ── Notification click & action routing ── */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const action = event.action;
  let targetPath = event.notification.data?.url || '/';

  if (action === 'open_quran') {
    targetPath = '/quran';
  } else if (action === 'open_salah') {
    targetPath = '/salah';
  } else if (action === 'open_insights') {
    targetPath = '/insights';
  } else if (action === 'open_sunnah') {
    targetPath = '/sunnah';
  }

  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client && client.url !== targetUrl) {
              client.navigate(targetUrl);
            }
            return client.focus();
          }
        }
        if (clients.openWindow) return clients.openWindow(targetUrl);
      })
  );
});

/* ── Background Fetch API for Large Offline Qur'an Audio Packs ── */
self.addEventListener('backgroundfetchsuccess', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const bgFetch = event.registration;
        const records = await bgFetch.matchAll();
        const audioCache = await caches.open(AUDIO_CACHE_NAME);

        await Promise.all(
          records.map(async (record) => {
            try {
              const response = await record.responseReady;
              if (response && response.ok) {
                const reqUrl = new URL(record.request.url);
                const canonicalKey = getCanonicalAudioKey(reqUrl);
                await audioCache.put(canonicalKey, response.clone());
              }
            } catch {
              // skip failed record
            }
          })
        );

        const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clientList) {
          client.postMessage({
            type: 'BG_FETCH_COMPLETE',
            id: bgFetch.id,
            jobId: bgFetch.id,
          });
        }

        if (event.updateUI) {
          await event.updateUI({ title: 'Dhikrly Offline Qur’an Ready' });
        }
      } catch (err) {
        console.warn('[SW] backgroundfetchsuccess error:', err);
      }
    })()
  );
});

self.addEventListener('backgroundfetchfail', (event) => {
  event.waitUntil(
    (async () => {
      if (event.updateUI) {
        await event.updateUI({ title: 'Offline Qur’an Download Paused — Open Dhikrly to Resume' });
      }
    })()
  );
});

self.addEventListener('backgroundfetchabort', (event) => {
  event.waitUntil(Promise.resolve());
});

self.addEventListener('backgroundfetchclick', (event) => {
  const targetUrl = new URL('/settings?tab=offline-quran', self.location.origin).href;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
