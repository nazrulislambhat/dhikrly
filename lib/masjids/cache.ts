import type { DiscoveryResult } from './types';

interface CacheEntry {
  result: DiscoveryResult;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 250;

const cacheStore = new Map<string, CacheEntry>();

/**
 * Builds a deterministic geo-grid cache key (~220m bucket at equator)
 * scoped to radius and requested minimum count so different locations
 * or radii never collide.
 */
export function buildMasjidCacheKey(
  lat: number,
  lng: number,
  radiusMeters: number,
  minCount: number,
  widen: boolean,
): string {
  const gridLat = (Math.round(lat * 500) / 500).toFixed(3);
  const gridLng = (Math.round(lng * 500) / 500).toFixed(3);
  return `${gridLat},${gridLng}|r=${Math.round(radiusMeters)}|m=${minCount}|w=${widen ? 1 : 0}`;
}

export function getCachedMasjidDiscovery(key: string, now = Date.now()): DiscoveryResult | null {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (now >= entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  // Refresh LRU order
  cacheStore.delete(key);
  cacheStore.set(key, entry);
  return {
    ...entry.result,
    fromCache: true,
  };
}

/**
 * Caches ONLY valid successful discovery responses. Failed provider
 * responses must never be persisted as empty successes.
 */
export function setCachedMasjidDiscovery(
  key: string,
  result: DiscoveryResult,
  ttlMs = DEFAULT_TTL_MS,
  now = Date.now(),
): void {
  if (!result.ok || result.providersUsed.length === 0) {
    return;
  }

  if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey !== undefined) {
      cacheStore.delete(oldestKey);
    }
  }

  cacheStore.set(key, {
    result: {
      ...result,
      fromCache: false,
    },
    expiresAt: now + ttlMs,
  });
}

export function clearMasjidDiscoveryCache(): void {
  cacheStore.clear();
}
