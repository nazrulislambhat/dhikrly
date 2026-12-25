'use client';

import { useCallback, useEffect, useState } from 'react';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { applyDark, resolveDark, setThemeMode, themeModeOf, THEME_EVENT } from '@/lib/appearance';

/**
 * Light or dark, stored with the other settings and synced to the account's
 * other devices (lib/appearance.ts). Returns [dark, toggle].
 */
export function useTheme(): [boolean, () => void] {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = resolveDark(themeModeOf(load(SETTINGS_KEY, {})));
    queueMicrotask(() => setDark(isDark));
    applyDark(isDark);
    const follow = (e: Event) => setDark(Boolean((e as CustomEvent<{ dark: boolean }>).detail?.dark));
    window.addEventListener(THEME_EVENT, follow);
    return () => window.removeEventListener(THEME_EVENT, follow);
  }, []);

  const toggle = useCallback(() => {
    setDark((prev) => setThemeMode(prev ? 'glaze' : 'night'));
  }, []);

  return [dark, toggle];
}
