import {
  buildMasjidCacheKey,
  getCachedMasjidDiscovery,
  setCachedMasjidDiscovery,
} from './cache';
import { deduplicateMasjids } from './dedupe';
import { haversineDistanceMeters, isValidCoordinate } from './geo';
import { fetchMasjidNearMe } from './providers/masjidNearMe';
import { fetchNominatimMasjids, fetchOverpassMasjids } from './providers/openStreetMap';
import { enrichWalkingDistances } from './routing';
import type {
  DiscoveryResult,
  DiscoverySourceLabel,
  MasjidItem,
  NormalizedMasjid,
  ProviderFetchResult,
  ProviderSource,
} from './types';

export const WIDENING_RINGS_METERS = [2_000, 5_000, 10_000, 25_000, 50_000] as const;

export interface DiscoveryOptions {
  lat: number;
  lng: number;
  startRadiusMeters?: number;
  minCount?: number;
  widen?: boolean;
  bypassCache?: boolean;
  maxResults?: number;
}

export interface DiscoveryProviders {
  fetchMasjidNearMe?: (
    lat: number,
    lng: number,
    radiusMeters: number,
  ) => Promise<ProviderFetchResult>;
  fetchOverpass?: (
    lat: number,
    lng: number,
    radiusMeters: number,
  ) => Promise<ProviderFetchResult>;
  fetchNominatim?: (
    lat: number,
    lng: number,
    radiusMeters: number,
  ) => Promise<ProviderFetchResult>;
  enrichWalkingDistances?: (
    originLat: number,
    originLng: number,
    records: NormalizedMasjid[],
  ) => Promise<NormalizedMasjid[]>;
}

/** Adapter mapping internal normalized mosque records into the existing UI contract. */
export function toUiMasjidItem(record: NormalizedMasjid): MasjidItem {
  return {
    id: record.id,
    name: record.name,
    ...(record.nameAr ? { nameAr: record.nameAr } : {}),
    address: record.address,
    lat: record.lat,
    lng: record.lng,
    distance: Math.round((record.distanceMeters / 1000) * 100) / 100,
    ...(record.routeDistance !== undefined ? { routeDistance: record.routeDistance } : {}),
    ...(record.walkMinutes !== undefined ? { walkMinutes: record.walkMinutes } : {}),
    ...(record.distanceSource ? { distanceSource: record.distanceSource } : {}),
    bearing: record.bearing,
    cardinal: record.cardinal,
    facilities: record.facilities,
    googleMapsUrl: record.googleMapsUrl,
    appleMapsUrl: record.appleMapsUrl,
  };
}

/**
 * Validates coordinates, calculates straight-line Haversine distance in metres,
 * enforces the strict search radius boundary, deduplicates, and sorts nearest-first
 * using exact numerical distances in metres.
 */
export function filterDeduplicateAndSort(
  records: NormalizedMasjid[],
  userLat: number,
  userLng: number,
  radiusMeters: number,
): NormalizedMasjid[] {
  const validWithinRadius: NormalizedMasjid[] = [];

  for (const record of records) {
    if (!isValidCoordinate(record.lat, record.lng)) continue;
    const distanceMeters = haversineDistanceMeters(userLat, userLng, record.lat, record.lng);
    if (!Number.isFinite(distanceMeters) || distanceMeters > radiusMeters) continue;

    validWithinRadius.push({
      ...record,
      distanceMeters,
      distance: Math.round((distanceMeters / 1000) * 100) / 100,
    });
  }

  const deduped = deduplicateMasjids(validWithinRadius);
  deduped.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return deduped;
}

function resolveSourceLabel(providersUsed: ProviderSource[]): DiscoverySourceLabel {
  const hasMnm = providersUsed.includes('masjidnearme');
  const hasOverpass = providersUsed.includes('overpass');
  if (hasMnm && hasOverpass) return 'masjidnearme+overpass';
  if (hasMnm) return 'masjidnearme';
  if (hasOverpass) return 'overpass';
  return 'nominatim';
}

export async function discoverNearbyMasjids(
  options: DiscoveryOptions,
  providers: DiscoveryProviders = {},
): Promise<DiscoveryResult> {
  const {
    lat,
    lng,
    startRadiusMeters = 2_000,
    minCount = 30,
    widen = true,
    bypassCache = false,
    maxResults = Math.max(minCount, 60),
  } = options;

  const clampedStart = Math.min(50_000, Math.max(500, Math.round(startRadiusMeters)));
  const clampedMin = Math.min(100, Math.max(1, Math.round(minCount)));

  const cacheKey = buildMasjidCacheKey(lat, lng, clampedStart, clampedMin, widen);
  if (!bypassCache) {
    const cached = getCachedMasjidDiscovery(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const mnmFetcher = providers.fetchMasjidNearMe ?? fetchMasjidNearMe;
  const overpassFetcher = providers.fetchOverpass ?? fetchOverpassMasjids;
  const nominatimFetcher = providers.fetchNominatim ?? fetchNominatimMasjids;

  const rings = widen
    ? [clampedStart, ...WIDENING_RINGS_METERS.filter((r) => r > clampedStart)]
    : [clampedStart];

  let finalRecords: NormalizedMasjid[] = [];
  let usedRadiusMeters = clampedStart;
  let providersUsed: ProviderSource[] = [];
  let providerErrors: string[] = [];
  let bothPrimaryDown = false;

  for (const radiusMeters of rings) {
    usedRadiusMeters = radiusMeters;
    const [mnmResult, overpassResult] = await Promise.all([
      mnmFetcher(lat, lng, radiusMeters),
      overpassFetcher(lat, lng, radiusMeters),
    ]);

    const ringErrors: string[] = [];
    const ringProviders: ProviderSource[] = [];
    const combined: NormalizedMasjid[] = [];

    if (mnmResult.ok) {
      ringProviders.push('masjidnearme');
      combined.push(...mnmResult.records);
    } else if (mnmResult.error) {
      ringErrors.push(`Masjid Near Me: ${mnmResult.error}`);
    }

    if (overpassResult.ok) {
      ringProviders.push('overpass');
      combined.push(...overpassResult.records);
    } else if (overpassResult.error) {
      ringErrors.push(`Overpass: ${overpassResult.error}`);
    }

    if (ringProviders.length === 0) {
      bothPrimaryDown = true;
      providerErrors = ringErrors;
      break;
    }

    bothPrimaryDown = false;
    providersUsed = ringProviders;
    providerErrors = ringErrors;
    finalRecords = filterDeduplicateAndSort(combined, lat, lng, radiusMeters);

    if (!widen || finalRecords.length >= clampedMin) {
      break;
    }
  }

  if (bothPrimaryDown) {
    const nomRings = rings.filter((r) => r <= 25_000);
    const fallbackRings = nomRings.length > 0 ? nomRings : [Math.min(25_000, clampedStart)];
    let nomAnySuccess = false;

    for (const radiusMeters of fallbackRings) {
      usedRadiusMeters = radiusMeters;
      const nomResult = await nominatimFetcher(lat, lng, radiusMeters);
      if (!nomResult.ok) {
        if (nomResult.error) {
          providerErrors.push(`Nominatim: ${nomResult.error}`);
        }
        break;
      }
      nomAnySuccess = true;
      providersUsed = ['nominatim'];
      finalRecords = filterDeduplicateAndSort(nomResult.records, lat, lng, radiusMeters);
      if (!widen || finalRecords.length >= clampedMin) {
        break;
      }
    }

    if (!nomAnySuccess) {
      return {
        ok: false,
        source: 'error',
        providersUsed: [],
        providerErrors,
        fromCache: false,
        count: 0,
        radiusKm: Math.round((usedRadiusMeters / 1000) * 100) / 100,
        radiusMeters: usedRadiusMeters,
        masjids: [],
        error: 'Unable to reach masjid discovery services right now. Please try again.',
      };
    }
  }

  const topRecords = finalRecords.slice(0, maxResults);
  let enrichedRecords = topRecords;
  const routingFn =
    providers.enrichWalkingDistances ??
    (process.env.NODE_ENV === 'test' ? undefined : enrichWalkingDistances);
  if (routingFn && topRecords.length > 0) {
    enrichedRecords = await routingFn(lat, lng, topRecords);
  }

  const uiMasjids = enrichedRecords.map(toUiMasjidItem);
  const result: DiscoveryResult = {
    ok: true,
    source: resolveSourceLabel(providersUsed),
    providersUsed,
    providerErrors,
    fromCache: false,
    count: uiMasjids.length,
    radiusKm: Math.round((usedRadiusMeters / 1000) * 100) / 100,
    radiusMeters: usedRadiusMeters,
    masjids: uiMasjids,
  };

  setCachedMasjidDiscovery(cacheKey, result);
  return result;
}
