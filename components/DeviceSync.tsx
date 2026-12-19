'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { pageUsesGroups } from '@/lib/deviceSync';
import { pageNeedsReload, syncAccount } from '@/lib/accountSync';

const EVERY_MS = 30_000;
const RELOADED_KEY = 'dhikrly_device_sync_reloaded';
export const SYNC_REQUEST_EVENT = 'dhikrly:sync-requested';

/**
 * Keeps this device in step with the signed-in account on every page: adhkār
 * ticks, 10,000 Istighfār, the Qur'an tracker and the device-only features.
 * Runs on sign-in, every 30 seconds while visible, on focus, on page change,
 * when back online and when the person presses Sync now. Renders nothing.
 */
export default function DeviceSync() {
  const { user } = useAuth();
  const pathname = usePathname();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let stopped = false;

    const run = async (first: boolean) => {
      const { changed } = await syncAccount(userId);
      if (stopped || !first || changed.length === 0) return;
      // The open page read its numbers before the account's arrived: show the new ones, once.
      try {
        const path = window.location.pathname;
        if ((pageUsesGroups(path, changed) || pageNeedsReload(path, changed)) && !sessionStorage.getItem(RELOADED_KEY)) {
          sessionStorage.setItem(RELOADED_KEY, '1');
          window.location.reload();
        }
      } catch {
        // No session storage: the new numbers show on the next visit.
      }
    };

    void run(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void run(false);
    }, EVERY_MS);
    const onVisibility = () => void run(false);
    const onRequest = () => void run(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('online', onVisibility);
    window.addEventListener(SYNC_REQUEST_EVENT, onRequest);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('online', onVisibility);
      window.removeEventListener(SYNC_REQUEST_EVENT, onRequest);
    };
  }, [userId]);

  useEffect(() => {
    if (userId) void syncAccount(userId);
  }, [pathname, userId]);

  return null;
}
