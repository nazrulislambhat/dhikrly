/**
 * The offline-pack crawler: fetch every page, then every script, style and
 * font those pages reference, and store them in one cache.
 *
 * `public/sw.js` runs the same algorithm inside the service worker (it cannot
 * import this module). The page runs this copy when the active worker is an
 * older version that doesn't understand the download request — typically right
 * after a deploy, before the user has accepted the update.
 */

export const NEXT_ASSET_RE = /\/_next\/static\/[^"'\\\s)<>]+/g;
export const GOOGLE_FONTS_CSS_RE = /https:\/\/fonts\.googleapis\.com\/css2\?[^"')\s]+/g;
const FONT_SUBSETS = new Set(['arabic', 'latin', 'latin-ext']);

/** Font files from a Google Fonts stylesheet, limited to the scripts Dhikrly uses. */
export function fontFilesFromGoogleCss(css: string): string[] {
  const urls: string[] = [];
  for (const block of css.split('/*').slice(1)) {
    const subset = block.slice(0, block.indexOf('*/')).trim();
    if (!FONT_SUBSETS.has(subset)) continue;
    const match = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/.exec(block);
    if (match) urls.push(match[1]);
  }
  return urls;
}

export function discoverAssets(url: string, contentType: string, text: string): string[] {
  const found = new Set<string>();
  if (/text\/html|css|javascript/.test(contentType)) {
    for (const m of text.match(NEXT_ASSET_RE) ?? []) found.add(m);
    for (const m of text.match(GOOGLE_FONTS_CSS_RE) ?? []) found.add(m.replace(/&amp;/g, '&'));
  }
  if (url.startsWith('https://fonts.googleapis.com/')) {
    for (const f of fontFilesFromGoogleCss(text)) found.add(f);
  }
  return [...found];
}

/** Worth another try: the network dropped, or the server was briefly unwell. */
export function isRetryable(status: number | null): boolean {
  return status === null || status === 408 || status === 429 || status >= 500;
}

/**
 * A redirected response can't answer a navigation from the cache (browsers
 * reject it), so store a plain copy of the final page instead.
 */
export async function storable(res: Response): Promise<Response> {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

export interface CrawlOptions {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  cache: Pick<Cache, 'put'>;
  report?: (p: { saved: number; total: number }) => void;
  concurrency?: number;
  /** Attempts per file, including the first. */
  attempts?: number;
  sleep?: (ms: number) => Promise<void>;
}

export interface CrawlResult {
  saved: number;
  total: number;
  /** Requested URLs that still failed after every attempt. */
  failed: string[];
}

export async function crawlOfflinePack(urls: readonly string[], opts: CrawlOptions): Promise<CrawlResult> {
  const { fetch: get, cache, report = () => {}, concurrency = 6, attempts = 3 } = opts;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const requested = new Set(urls);
  const queue = [...urls];
  const seen = new Set(urls);
  const failed: string[] = [];
  let saved = 0;

  async function fetchWithRetry(url: string): Promise<Response> {
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      let status: number | null = null;
      try {
        const sameOrigin = url.startsWith('/');
        const res = await get(url, {
          cache: 'no-cache',
          mode: sameOrigin ? 'same-origin' : 'cors',
          credentials: 'same-origin',
        });
        if (res.ok) return res;
        status = res.status;
        lastError = new Error(String(res.status));
      } catch (err) {
        lastError = err;
      }
      if (!isRetryable(status) || attempt === attempts) break;
      await sleep(500 * attempt);
    }
    throw lastError;
  }

  async function worker() {
    while (queue.length > 0) {
      const url = queue.shift()!;
      try {
        const res = await fetchWithRetry(url);
        const contentType = res.headers.get('content-type') ?? '';
        if (/text\/html|css|javascript/.test(contentType) || url.startsWith('https://fonts.googleapis.com/')) {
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

  await Promise.all(Array.from({ length: concurrency }, worker));
  return { saved, total: seen.size, failed };
}
