import { describe, expect, it } from 'vitest';
import { aggregateSyncStatus } from './syncStatus';

describe('aggregate sync status', () => {
  it('is idle when no sync hook is mounted', () => {
    expect(aggregateSyncStatus({})).toBe('idle');
  });
  it('waits while any source is still syncing', () => {
    expect(aggregateSyncStatus({ adhkar: 'synced', salah: 'syncing' })).toBe('syncing');
    expect(aggregateSyncStatus({ adhkar: 'error', salah: 'syncing' })).toBe('syncing');
  });
  it('only reports synced when every source is synced', () => {
    expect(aggregateSyncStatus({ adhkar: 'synced', salah: 'synced' })).toBe('synced');
    expect(aggregateSyncStatus({ adhkar: 'synced', salah: 'error' })).toBe('error');
    expect(aggregateSyncStatus({ adhkar: 'offline' })).toBe('offline');
  });
});
