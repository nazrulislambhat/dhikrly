/**
 * App-wide sync status bus. Each sync hook (adhkār, ṣalāh, …) announces its
 * real state; `OfflineSyncNotifier` aggregates them, so the "synced" message
 * only appears after every queue has actually drained.
 */
import type { SyncStatus } from '@/hooks/useSync';

export const SYNC_STATUS_EVENT = 'dhikrly:sync-status';
export const SYNC_REQUESTED_EVENT = 'dhikrly:sync-requested';

export interface SyncStatusDetail {
  source: string;
  status: SyncStatus;
}

export function announceSyncStatus(source: string, status: SyncStatus): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SyncStatusDetail>(SYNC_STATUS_EVENT, { detail: { source, status } }),
  );
}

export type AggregateSync = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

/** Combine per-source statuses. `syncing` wins over `error`, which wins over `synced`. */
export function aggregateSyncStatus(statuses: Record<string, SyncStatus>): AggregateSync {
  const values = Object.values(statuses);
  if (values.length === 0) return 'idle';
  if (values.includes('syncing')) return 'syncing';
  if (values.includes('offline')) return 'offline';
  if (values.includes('error')) return 'error';
  return 'synced';
}
