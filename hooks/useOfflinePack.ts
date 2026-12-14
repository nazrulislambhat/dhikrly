'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  DEFAULT_OFFLINE_PACK_STATE,
  OFFLINE_PACK_EVENT,
  OFFLINE_PACK_STORAGE_KEY,
  declineOfflinePack,
  downloadOfflinePack,
  isOfflinePackSupported,
  loadOfflinePackState,
  removeOfflinePack,
  serviceWorkerReady,
  type OfflinePackState,
} from '@/lib/offlinePack';

let cached: OfflinePackState = DEFAULT_OFFLINE_PACK_STATE;
let cachedRaw: string | null | undefined;

function getSnapshot(): OfflinePackState {
  // Re-read only when the stored JSON changed, so React gets a stable reference.
  const raw = typeof window === 'undefined' ? null : localStorage.getItem(OFFLINE_PACK_STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = loadOfflinePackState();
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === OFFLINE_PACK_STORAGE_KEY) onChange();
  };
  window.addEventListener(OFFLINE_PACK_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(OFFLINE_PACK_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Ask the service worker which version the saved pack was built with. */
async function packIsStale(): Promise<boolean> {
  const registration = await serviceWorkerReady(4000);
  const worker = registration.active;
  if (!worker) return false;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => resolve(false), 4000);
    channel.port1.onmessage = (e: MessageEvent<{ swVersion?: string; packVersion?: string | null }>) => {
      window.clearTimeout(timer);
      resolve(Boolean(e.data.swVersion && e.data.packVersion !== e.data.swVersion));
    };
    worker.postMessage({ type: 'OFFLINE_PACK_INFO' }, [channel.port2]);
  });
}

export function useOfflinePack() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_OFFLINE_PACK_STATE);
  const supported = useSyncExternalStore(
    () => () => {},
    isOfflinePackSupported,
    () => false,
  );

  // After an app update, quietly refresh a pack the user already opted into.
  useEffect(() => {
    if (!supported || state.status !== 'ready' || !navigator.onLine) return;
    let cancelled = false;
    packIsStale()
      .then((stale) => {
        if (stale && !cancelled) void downloadOfflinePack();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [supported, state.status]);

  const download = useCallback(() => downloadOfflinePack(), []);
  const decline = useCallback(() => declineOfflinePack(), []);
  const remove = useCallback(() => removeOfflinePack(), []);

  return { state, supported, download, decline, remove };
}
