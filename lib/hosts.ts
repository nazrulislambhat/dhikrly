/**
 * Two hosts, one Next.js app. dhikrly.com is the website (landing, about,
 * download, legal); app.dhikrly.com is the web app. Set both origins to turn
 * the split on; with either unset (local, previews) every page is served
 * everywhere, as before.
 *
 *   NEXT_PUBLIC_SITE_ORIGIN=https://dhikrly.com
 *   NEXT_PUBLIC_APP_ORIGIN=https://app.dhikrly.com
 */

/** An origin as the browser writes it: no trailing slash or path. */
export function cleanOrigin(v: string | undefined): string {
  if (!v) return '';
  try {
    return new URL(v.trim()).origin;
  } catch {
    return '';
  }
}

/**
 * True on Vercel Preview / Development (e.g. `develop` branch previews),
 * where the site and app must stay on the same preview host rather than
 * jumping to production `app.dhikrly.com`.
 */
export function isNonProductionEnv(
  env: { nextPublicVercelEnv?: string; vercelEnv?: string } = {
    nextPublicVercelEnv: process.env.NEXT_PUBLIC_VERCEL_ENV,
    vercelEnv: process.env.VERCEL_ENV,
  },
): boolean {
  const mode = (env.nextPublicVercelEnv || env.vercelEnv || '').trim().toLowerCase();
  return mode === 'preview' || mode === 'development';
}

const SPLIT_DISABLED = isNonProductionEnv();

export const SITE_ORIGIN = SPLIT_DISABLED ? '' : cleanOrigin(process.env.NEXT_PUBLIC_SITE_ORIGIN);
export const APP_ORIGIN = SPLIT_DISABLED ? '' : cleanOrigin(process.env.NEXT_PUBLIC_APP_ORIGIN);

/** Website pages. Everything else that isn't shared belongs to the app. */
const SITE_PATHS = [
  '/about',
  '/careers',
  '/changelog',
  '/contact',
  '/download',
  '/pipeline',
  '/pro',
  '/tech',
  '/privacy',
  '/privacy-policy',
  '/terms',
];

/** Served on both hosts: the API (the Android app calls dhikrly.com/api), the
 *  handoff, Next's own files and anything with a file extension. */
function isShared(path: string): boolean {
  return (
    path.startsWith('/api/') ||
    path === '/api' ||
    path === '/handoff' ||
    path.startsWith('/_next/') ||
    path.startsWith('/.well-known/') ||
    path.startsWith('/monitoring') ||
    /\/[^/]+\.[a-z0-9]+$/i.test(path)
  );
}

function under(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

export function isSitePath(path: string): boolean {
  return path === '/' || SITE_PATHS.some((p) => under(path, p));
}

export type HostRoute =
  | { action: 'next' }
  | { action: 'redirect'; to: string }
  | { action: 'rewrite'; path: string };

/** What the proxy does with a request for [path] on [host]. */
export function hostRoute(
  host: string,
  path: string,
  search: string,
  origins: { site: string; app: string } = { site: SITE_ORIGIN, app: APP_ORIGIN },
): HostRoute {
  if (!origins.site || !origins.app) return { action: 'next' };
  const siteHost = new URL(origins.site).host;
  const appHost = new URL(origins.app).host;
  const h = host.toLowerCase();
  if (isShared(path)) return { action: 'next' };

  if (h === appHost) {
    // The app opens on Today; website pages live on the website.
    if (path === '/') return { action: 'rewrite', path: '/today' };
    if (isSitePath(path)) return { action: 'redirect', to: `${origins.site}${path}${search}` };
    return { action: 'next' };
  }
  if (h === siteHost || h === `www.${siteHost}`) {
    if (isSitePath(path)) return { action: 'next' };
    // An app page, including old links and installed shortcuts.
    return { action: 'redirect', to: `${origins.app}${path}${search}` };
  }
  return { action: 'next' };
}

/** A link to an app page from the website: on the app's host when split. */
export function appHref(path: string): string {
  return SITE_ORIGIN && APP_ORIGIN ? `${APP_ORIGIN}${path}` : path;
}

/** A link to a website page from the app: on the website's host when split. */
export function siteHref(path: string): string {
  return SITE_ORIGIN && APP_ORIGIN ? `${SITE_ORIGIN}${path}` : path;
}

/** Set on app.dhikrly.com once the website's storage has been brought over. */
export const HANDOFF_FLAG = 'dhikrly_handoff_v1';
