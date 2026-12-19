'use client';

import { useSyncExternalStore } from 'react';
import { getSyncSnapshot, SERVER_SNAPSHOT, subscribeSync, syncNow, type SyncStatus } from '@/lib/sync/engine';

export type { SyncStatus };

/**
 * Sync state for the signed-in account. Sync itself runs app-wide from
 * components/DeviceSync.tsx; this only reports it and offers a manual sync.
 */
export function useSync() {
  const snap = useSyncExternalStore(subscribeSync, getSyncSnapshot, () => SERVER_SNAPSHOT);
  return { status: snap.status, lastSyncedAt: snap.lastSyncAt, live: snap.live, manualSync: syncNow };
}
