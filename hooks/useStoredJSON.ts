'use client';

import { useCallback, useSyncExternalStore } from 'react';

const EVENT = 'dhikrly:stored-json';

/**
 * A JSON value in localStorage, shared by every component that reads the same
 * key and kept in step across tabs. The server snapshot is always `fallback`,
 * so prerendered markup and the first client render agree.
 */
export function useStoredJSON<T>(key: string, fallback: T, sanitize: (raw: unknown) => T = (v) => v as T) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) onChange();
      };
      const onLocal = (e: Event) => {
        if ((e as CustomEvent<string>).detail === key) onChange();
      };
      window.addEventListener('storage', onStorage);
      window.addEventListener(EVENT, onLocal);
      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(EVENT, onLocal);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  let value = fallback;
  if (raw !== null) {
    try {
      value = sanitize(JSON.parse(raw));
    } catch {
      value = fallback;
    }
  }
  const set = useCallback(
    (next: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage full or blocked: the change lasts until reload.
      }
      window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
    },
    [key],
  );
  return [value, set] as const;
}
