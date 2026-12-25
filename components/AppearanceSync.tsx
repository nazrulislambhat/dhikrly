'use client';

import { useEffect } from 'react';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { APPEARANCE_EVENT, applyStoredAppearance, themeModeOf } from '@/lib/appearance';

/**
 * Keeps this page's light, dark and accent in step with the account. The sync
 * engine fires APPEARANCE_EVENT when another device (the web or the Android
 * app) changes them; under "system", a change to the device's own setting is
 * followed too.
 */
export default function AppearanceSync() {
  useEffect(() => {
    const follow = () => applyStoredAppearance();
    window.addEventListener(APPEARANCE_EVENT, follow);

    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSystem = () => {
      if (themeModeOf(load(SETTINGS_KEY, {})) === 'system') applyStoredAppearance();
    };
    media?.addEventListener?.('change', onSystem);

    return () => {
      window.removeEventListener(APPEARANCE_EVENT, follow);
      media?.removeEventListener?.('change', onSystem);
    };
  }, []);

  return null;
}
