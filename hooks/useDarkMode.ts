'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

const EVENT = 'dhikrly:dark-mode-changed';

function read(): boolean {
  return load<{ dark?: boolean }>(SETTINGS_KEY, {}).dark === true;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Hydration-safe dark mode backed by the shared settings object. */
export function useDarkMode(): [boolean, () => void] {
  const dark = useSyncExternalStore(subscribe, read, () => false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const toggle = useCallback(() => {
    const settings = load<Record<string, unknown>>(SETTINGS_KEY, {});
    save(SETTINGS_KEY, { ...settings, dark: !read() });
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [dark, toggle];
}
