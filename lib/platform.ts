/**
 * Which way to offer Dhikrly on this device: the Android app (an APK from
 * GitHub), Add to Home Screen on iPhone and iPad, or the browser's Install on
 * a computer.
 */
export type InstallPlatform = 'android' | 'ios' | 'desktop';

export function detectPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  const ua = userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  // iPadOS asks for desktop pages and calls itself a Mac; only touch gives it away.
  if (/macintosh/.test(ua) && maxTouchPoints > 1) return 'ios';
  return 'desktop';
}

export function currentPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  return detectPlatform(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}

/** The newest Android build, as app/api/android-release answers. */
export interface AndroidRelease {
  available: boolean;
  version?: string;
  build?: number;
  size?: number;
  /** Lines from the newest entry of mobile/assets/whats_new.json. */
  added?: string[];
}

/** The APK itself: the API sends the browser to the newest release's file. */
export const ANDROID_APK_HREF = '/api/android-release?download=1';

export function megabytes(size?: number): string | null {
  return typeof size === 'number' && size > 0 ? `${Math.round(size / 1e6)} MB` : null;
}
