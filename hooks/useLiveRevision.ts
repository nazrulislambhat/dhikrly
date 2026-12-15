'use client';

import { useEffect, useState } from 'react';

/** Events that mean locally stored worship data changed. */
export const LIVE_DATA_EVENTS = [
  'dhikrly:adhkar-updated',
  'dhikrly:salah-logs-updated',
  'dhikrly:salah-synced',
  'dhikrly:tasbeeh-updated',
  'dhikrly:sunnah-updated',
  'dhikrly:quran-tracker-updated',
  'dhikrly:reminders-updated',
] as const;

/**
 * A number that goes up whenever stored data may have changed: in this tab
 * (the app's own events), in another tab (`storage`), or while the app was in
 * the background (focus / visibility). Use it as a memo dependency so widgets
 * re-read storage instead of showing what was there when the page mounted.
 */
export function useLiveRevision(): number {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const bump = () => setRevision((r) => r + 1);
    const onVisible = () => {
      if (document.visibilityState === 'visible') bump();
    };
    for (const name of LIVE_DATA_EVENTS) window.addEventListener(name, bump);
    window.addEventListener('storage', bump);
    window.addEventListener('focus', bump);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      for (const name of LIVE_DATA_EVENTS) window.removeEventListener(name, bump);
      window.removeEventListener('storage', bump);
      window.removeEventListener('focus', bump);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return revision;
}
