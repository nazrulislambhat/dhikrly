'use client';

import { useCallback, useEffect, useState } from 'react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

function apply(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
}

/** Light or dark, stored with the other settings. Returns [dark, toggle]. */
export function useTheme(): [boolean, () => void] {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = Boolean(load<{ dark?: boolean }>(SETTINGS_KEY, {}).dark);
    queueMicrotask(() => setDark(isDark));
    apply(isDark);
  }, []);

  const toggle = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load<Record<string, unknown>>(SETTINGS_KEY, {}), dark: next });
      apply(next);
      window.dispatchEvent(new CustomEvent('dhikrly:theme-changed', { detail: { dark: next } }));
      return next;
    });
  }, []);

  return [dark, toggle];
}
