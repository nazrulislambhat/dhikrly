import { useState, useEffect } from 'react';

/**
 * Helper to detect if the current runtime environment is the native Android app shell
 * or if the Android minimal experience is requested.
 */
export function isAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  const isAndroid =
    !!(window as unknown as { isDhikrlyNativeApp?: boolean }).isDhikrlyNativeApp ||
    navigator.userAgent.includes('DhikrlyNativeAndroid') ||
    /Android/i.test(navigator.userAgent) ||
    window.location.search.includes('platform=android') ||
    window.location.search.includes('view=android');

  if (!isAndroid) return false;

  try {
    const pref = localStorage.getItem('dhikrly_android_view_pref');
    if (pref === 'classic' && !window.location.search.includes('view=android')) {
      return false;
    }
  } catch {}

  return true;
}

/**
 * React hook to safely detect Android platform without SSR hydration mismatch
 */
export function useIsAndroid(): boolean {
  const [isAndroid, setIsAndroid] = useState(false);

  useEffect(() => {
    setIsAndroid(isAndroidApp());
  }, []);

  return isAndroid;
}

