import type { NormalizedMasjid } from './types';

const DEFAULT_VALHALLA_URL = 'https://valhalla1.openstreetmap.de/sources_to_targets';
const DEFAULT_TIMEOUT_MS = 4_000;
const MAX_TARGETS_PER_BATCH = 15;

export interface WalkingRouteEstimate {
  /** Actual walking route distance in kilometres (rounded to 2 decimal places). */
  routeDistanceKm: number;
  /** Estimated walking duration in minutes. */
  walkMinutes: number;
}

export interface WalkingRouterOptions {
  /** Override endpoint (e.g. self-hosted Valhalla `sources_to_targets` URL). */
  valhallaUrl?: string;
  /** Optional OpenRouteService API key for matrix fallback/override. */
  orsApiKey?: string;
  /** Request timeout in milliseconds. */
  timeoutMs?: number;
  /** Maximum nearest masjids to enrich with route distances. */
  maxTargets?: number;
}

interface ValhallaCell {
  distance?: number | null;
  time?: number | null;
  to_index?: number;
}

/**
 * Fetches walking route distances from Valhalla's public FOSSGIS `sources_to_targets`
 * matrix API (no API key required). Returns null on any failure so callers fall
 * back cleanly to straight-line Haversine distance.
 */
async function fetchValhallaMatrix(
  originLat: number,
  originLng: number,
  targets: NormalizedMasjid[],
  endpoint: string,
  timeoutMs: number,
): Promise<(WalkingRouteEstimate | null)[] | null> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'Dhikrly/2.14 (https://dhikrly.com; masjid finder)',
    },
    body: JSON.stringify({
      sources: [{ lat: originLat, lon: originLng }],
      targets: targets.map((m) => ({ lat: m.lat, lon: m.lng })),
      costing: 'pedestrian',
      units: 'kilometers',
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { sources_to_targets?: ValhallaCell[][] };
  const row = data.sources_to_targets?.[0];
  if (!Array.isArray(row)) return null;

  return targets.map((_, idx) => {
    const cell = row.find((entry) => entry.to_index === idx) ?? row[idx];
    if (
      !cell ||
      typeof cell.distance !== 'number' ||
      !Number.isFinite(cell.distance) ||
      cell.distance < 0
    ) {
      return null;
    }
    const routeDistanceKm = Math.round(cell.distance * 100) / 100;
    const walkMinutes =
      typeof cell.time === 'number' && Number.isFinite(cell.time) && cell.time > 0
        ? Math.max(1, Math.round(cell.time / 60))
        : Math.max(1, Math.round((routeDistanceKm / 4.5) * 60));
    return { routeDistanceKm, walkMinutes };
  });
}

/**
 * Optional OpenRouteService foot-walking matrix (used only when
 * `OPENROUTESERVICE_API_KEY` is configured).
 */
async function fetchOpenRouteServiceMatrix(
  originLat: number,
  originLng: number,
  targets: NormalizedMasjid[],
  apiKey: string,
  timeoutMs: number,
): Promise<(WalkingRouteEstimate | null)[] | null> {
  const locations = [
    [originLng, originLat],
    ...targets.map((m) => [m.lng, m.lat]),
  ];
  const res = await fetch('https://api.openrouteservice.org/v2/matrix/foot-walking', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: apiKey,
    },
    body: JSON.stringify({
      locations,
      sources: [0],
      destinations: targets.map((_, i) => i + 1),
      metrics: ['distance', 'duration'],
      units: 'km',
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    distances?: (number | null)[][];
    durations?: (number | null)[][];
  };
  const distances = data.distances?.[0];
  const durations = data.durations?.[0];
  if (!Array.isArray(distances)) return null;

  return targets.map((_, idx) => {
    const dist = distances[idx];
    if (typeof dist !== 'number' || !Number.isFinite(dist) || dist < 0) return null;
    const dur = durations?.[idx];
    const routeDistanceKm = Math.round(dist * 100) / 100;
    const walkMinutes =
      typeof dur === 'number' && Number.isFinite(dur) && dur > 0
        ? Math.max(1, Math.round(dur / 60))
        : Math.max(1, Math.round((routeDistanceKm / 4.5) * 60));
    return { routeDistanceKm, walkMinutes };
  });
}

/**
 * Enriches the nearest `maxTargets` masjids with real walking route distance
 * and duration so Dhikrly's distance matches Google Maps walking directions.
 * Never throws: on failure every record keeps straight-line distance cleanly.
 */
export async function enrichWalkingDistances(
  originLat: number,
  originLng: number,
  records: NormalizedMasjid[],
  options: WalkingRouterOptions = {},
): Promise<NormalizedMasjid[]> {
  if (records.length === 0) return records;

  const maxTargets = Math.min(
    records.length,
    Math.max(1, options.maxTargets ?? MAX_TARGETS_PER_BATCH),
  );
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const orsApiKey = options.orsApiKey ?? process.env.OPENROUTESERVICE_API_KEY?.trim();
  const valhallaUrl =
    options.valhallaUrl ?? (process.env.ROUTING_API_URL?.trim() || DEFAULT_VALHALLA_URL);

  const head = records.slice(0, maxTargets);
  const tail = records.slice(maxTargets);

  let estimates: (WalkingRouteEstimate | null)[] | null = null;
  try {
    if (orsApiKey) {
      estimates = await fetchOpenRouteServiceMatrix(
        originLat,
        originLng,
        head,
        orsApiKey,
        timeoutMs,
      );
    }
    if (!estimates) {
      estimates = await fetchValhallaMatrix(
        originLat,
        originLng,
        head,
        valhallaUrl,
        timeoutMs,
      );
    }
  } catch {
    estimates = null;
  }

  const enrichedHead = head.map((record, idx) => {
    const est = estimates?.[idx];
    if (!est) {
      return { ...record, distanceSource: 'straight_line' as const };
    }
    return {
      ...record,
      routeDistance: est.routeDistanceKm,
      walkMinutes: est.walkMinutes,
      distanceSource: 'route' as const,
    };
  });

  // Sort the enriched nearest batch by walking distance when all of them have route
  // estimates; otherwise keep straight-line order so unrouted items aren't demoted.
  const allHeadRouted = enrichedHead.every((m) => m.distanceSource === 'route');
  if (allHeadRouted) {
    enrichedHead.sort((a, b) => (a.routeDistance ?? a.distance) - (b.routeDistance ?? b.distance));
  }

  const taggedTail = tail.map((record) => ({
    ...record,
    distanceSource: 'straight_line' as const,
  }));

  return [...enrichedHead, ...taggedTail];
}
