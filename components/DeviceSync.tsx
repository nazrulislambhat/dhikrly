'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { pageUsesGroups, syncDeviceData } from '@/lib/deviceSync';

const EVERY_MS = 30_000;
const RELOADED_KEY = 'dhikrly_device_sync_reloaded';

/**
 * Keeps tasbīḥ, qaḍāʾ, the 99 Names, Sunnah, Ramaḍān, saved items and reminder
 * settings in step with the signed-in account. Renders nothing.
 */
export default function DeviceSync() {
  const { user } = useAuth();
  const pathname = usePathname();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let stopped = false;

    const run = async (first: boolean) => {
      const changed = await syncDeviceData(userId);
      if (stopped || !first || changed.length === 0) return;
      // The open page read its numbers before the account's arrived: show the new ones, once.
      try {
        if (pageUsesGroups(window.location.pathname, changed) && !sessionStorage.getItem(RELOADED_KEY)) {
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
    const onHide = () => {
      if (document.visibilityState === 'hidden') void run(false);
    };
    const onOnline = () => void run(false);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', onOnline);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', onOnline);
    };
  }, [userId]);

  // Leaving a page is a natural moment to save what was just changed on it.
  useEffect(() => {
    if (userId) void syncDeviceData(userId);
  }, [pathname, userId]);

  return null;
}
