'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { clearStaleKeys, routesFor, startSync, stopSync, SYNC_APPLIED_EVENT, SYNC_STALE_EVENT } from '@/lib/sync/engine';

/* Most pages update live when a change arrives from another device. A few read
   their data only when they open; those reload once the person has been idle a
   few seconds, at most every 30 seconds. */
let lastInteraction = 0;
let lastReload = 0;
function reloadWhenIdle(immediately = false) {
  const tryReload = () => {
    const now = Date.now();
    if (immediately) {
      window.location.reload();
      return;
    }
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

const onPage = (path: string, route: string) => path === route || path.startsWith(`${route}/`);

/**
 * Runs the account sync (lib/sync/engine.ts) for the signed-in person on every
 * page: changes go out within a quarter of a second, and changes from other
 * devices arrive over a live connection. Renders nothing.
 */
export default function DeviceSync() {
  const { user } = useAuth();
  const pathname = usePathname();
  const userId = user?.id ?? null;

  useEffect(() => {
    clearStaleKeys();
  }, [pathname]);

  // Sign-in can drop for a moment while a session refreshes or Google returns.
  // Stop only if it stays signed out, so a flicker never restarts the sync.
  useEffect(() => {
    if (userId) return;
    const t = window.setTimeout(stopSync, 3_000);
    return () => window.clearTimeout(t);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    try {
      lastReload = Number(sessionStorage.getItem('dhikrly_last_sync_reload')) || 0;
    } catch {
      lastReload = 0;
    }
    startSync(userId);

    const onApplied = (e: Event) => {
      const keys = (e as CustomEvent<{ keys: string[] }>).detail?.keys ?? [];
      const path = window.location.pathname;
      if (routesFor(keys).some((r) => onPage(path, r))) reloadWhenIdle();
    };
    // The page tried to save over newer numbers from another device: show them now.
    const onStale = () => reloadWhenIdle(true);
    const markInteraction = () => {
      lastInteraction = Date.now();
    };
    window.addEventListener(SYNC_APPLIED_EVENT, onApplied);
    window.addEventListener(SYNC_STALE_EVENT, onStale);
    window.addEventListener('pointerdown', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction);
    return () => {
      window.removeEventListener(SYNC_APPLIED_EVENT, onApplied);
      window.removeEventListener(SYNC_STALE_EVENT, onStale);
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
    };
  }, [userId]);

  return null;
}
