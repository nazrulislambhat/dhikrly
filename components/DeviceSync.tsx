'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { pageUsesGroups, SYNC_GROUPS } from '@/lib/deviceSync';
import { pageNeedsReload, syncAccount } from '@/lib/accountSync';
import { joinSyncChannel, watchLocalChanges } from '@/lib/realtimeSync';
import { ISTIGHFAR_10K_STORAGE_KEY } from '@/lib/istighfar10k';
import { QURAN_TRACKER_STORAGE_KEY } from '@/lib/quranTracker';

const EVERY_MS = 30_000;
/** How long after a change on this device it is saved to the account. */
const PUSH_DELAY_MS = 500;
export const SYNC_REQUEST_EVENT = 'dhikrly:sync-requested';

const TRACKED_KEYS = new Set<string>([
  ...Object.values(SYNC_GROUPS).flatMap((g) => g.keys),
  ISTIGHFAR_10K_STORAGE_KEY,
  QURAN_TRACKER_STORAGE_KEY,
]);
const TRACKED_PREFIXES = Object.values(SYNC_GROUPS).flatMap((g) => g.prefixes ?? []);
const isTracked = (key: string) => TRACKED_KEYS.has(key) || TRACKED_PREFIXES.some((p) => key.startsWith(p));

/* Pages read their numbers when they open, so new numbers from the account need a reload.
   It waits until the person has been idle a few seconds, and happens at most every 30 seconds. */
let lastInteraction = 0;
let lastReload = 0;
function reloadWhenIdle() {
  const tryReload = () => {
    const now = Date.now();
    const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
    if (now - lastReload < 30_000) return;
    if (document.visibilityState === 'visible' && (typing || now - lastInteraction < 4_000)) {
      window.setTimeout(tryReload, 2_000);
      return;
    }
    lastReload = now;
    try {
      sessionStorage.setItem('dhikrly_last_sync_reload', String(now));
    } catch {
      // Not critical.
    }
    window.location.reload();
  };
  tryReload();
}

/**
 * Keeps every open device in step with the signed-in account, within a second
 * or two: a change here is saved half a second later and the other devices are
 * told at once; a nudge from another device fetches at once. Also runs on sign-in,
 * every 30 seconds while visible, on focus, on page change, when back online and
 * when the person presses Sync now. Renders nothing.
 */
export default function DeviceSync() {
  const { user } = useAuth();
  const pathname = usePathname();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let stopped = false;
    try {
      lastReload = Number(sessionStorage.getItem('dhikrly_last_sync_reload')) || 0;
    } catch {
      lastReload = 0;
    }

    const run = async () => {
      const { changed } = await syncAccount(userId);
      if (stopped || changed.length === 0) return;
      const path = window.location.pathname;
      if (pageUsesGroups(path, changed) || pageNeedsReload(path, changed)) reloadWhenIdle();
    };

    // Local changes: save them half a second after the last one.
    let pushTimer: number | null = null;
    const schedulePush = () => {
      if (pushTimer) window.clearTimeout(pushTimer);
      pushTimer = window.setTimeout(() => void run(), PUSH_DELAY_MS);
    };
    const stopWatching = watchLocalChanges(isTracked, schedulePush);

    // Changes from another device: fetch at once.
    const leave = joinSyncChannel(userId, () => void run());

    const markInteraction = () => {
      lastInteraction = Date.now();
    };
    void run();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void run();
    }, EVERY_MS);
    const onWake = () => void run();
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    window.addEventListener('online', onWake);
    window.addEventListener(SYNC_REQUEST_EVENT, onWake);
    window.addEventListener('pointerdown', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction);
    return () => {
      stopped = true;
      stopWatching();
      if (pushTimer) window.clearTimeout(pushTimer);
      leave();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('online', onWake);
      window.removeEventListener(SYNC_REQUEST_EVENT, onWake);
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
    };
  }, [userId]);

  useEffect(() => {
    if (userId) void syncAccount(userId);
  }, [pathname, userId]);

  return null;
}
