import { isValidMasjidNearMeRecord, resolveMasjidName } from '../classifier';
import {
  buildDirectionUrls,
  calculateBearingDegrees,
  getCardinalDirection,
  haversineDistanceMeters,
  isValidCoordinate,
} from '../geo';
import type {
  MasjidNearMeRaw,
  MasjidTimings,
  NormalizedMasjid,
  ProviderFetchResult,
} from '../types';

const MASJID_NEAR_ME_BASE = 'https://api.masjidnear.me/v1/masjids';
// Zoom 16 avoids city-level clustering so adjacent neighborhood masjids are returned.
const MASJID_NEAR_ME_ZOOM = 16;
const REQUEST_TIMEOUT_MS = 8_000;

function extractRecordsArray(payload: unknown): MasjidNearMeRaw[] | null {
  if (Array.isArray(payload)) {
    return payload as MasjidNearMeRaw[];
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as {
      masjids?: unknown;
      data?: { masjids?: unknown };
    };
    if (Array.isArray(obj.masjids)) {
      return obj.masjids as MasjidNearMeRaw[];
    }
    if (obj.data && Array.isArray(obj.data.masjids)) {
      return obj.data.masjids as MasjidNearMeRaw[];
    }
  }
  return null;
}

function cleanAddress(
  raw: MasjidNearMeRaw,
  distanceKm: number,
  cardinal: string,
): string {
  const addr = raw.masjidAddress;
  if (addr) {
    const desc = (addr.description || '').trim();
    const isFillerDesc = /^(details unknown|unknown|n\/a|na|-|\.+)$/i.test(desc);
    const structured = [addr.street, addr.locality, addr.city, addr.state, addr.country]
      .map((part) => (part || '').trim())
      .filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx);

    if (desc && !isFillerDesc) {
      if (structured.length > 0 && !desc.toLowerCase().includes(structured[0].toLowerCase())) {
        return [desc, ...structured].join(', ');
      }
      return desc;
    }
    if (structured.length > 0) {
      return structured.join(', ');
    }
  }
  return `${distanceKm.toFixed(1)} km ${cardinal}`;
}

function cleanTimings(raw?: MasjidTimings): MasjidTimings | undefined {
  if (!raw) return undefined;
  const cleaned: MasjidTimings = {};
  for (const key of ['fajr', 'zuhr', 'asr', 'maghrib', 'isha', 'jumah'] as const) {
    const val = (raw[key] || '').trim();
    if (val) cleaned[key] = val;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function normalizeMasjidNearMeRecord(
  raw: MasjidNearMeRaw,
  userLat: number,
  userLng: number,
): NormalizedMasjid | null {
  if (!isValidMasjidNearMeRecord(raw)) return null;

  const coords = raw.masjidLocation?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (!isValidCoordinate(lat, lng)) return null;

  const distanceMeters = haversineDistanceMeters(userLat, userLng, lat, lng);
  if (!Number.isFinite(distanceMeters)) return null;

  const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
  const bearing = Math.round(calculateBearingDegrees(userLat, userLng, lat, lng));
  const cardinal = getCardinalDirection(bearing);
  const { name, isUnnamed } = resolveMasjidName(raw.masjidName);
  const address = cleanAddress(raw, distanceKm, cardinal);
  const timings = cleanTimings(raw.masjidTimings);

  const facilities: string[] = [];
  if (timings?.jumah) {
    facilities.push('Jumu‘ah Prayers');
  }

  const rawId = (raw._id || `${lat.toFixed(5)}_${lng.toFixed(5)}`).trim();
  const providerId = `masjidnearme:${rawId}`;
  const urls = buildDirectionUrls(userLat, userLng, lat, lng, name);

  return {
    id: providerId,
    name,
    address,
    lat,
    lng,
    distance: distanceKm,
    distanceMeters,
    bearing,
    cardinal,
    facilities,
    googleMapsUrl: urls.googleMapsUrl,
    appleMapsUrl: urls.appleMapsUrl,
    provider: 'masjidnearme',
    providerIds: [providerId],
    googlePlaceId: raw.masjidAddress?.googlePlaceId?.trim() || undefined,
    timings,
    verified: Boolean(raw.verified),
    isUnnamed,
  };
}

/**
 * Primary discovery source: Masjid Near Me (`https://api.masjidnear.me/`).
 *
 * Note on API contract:
 * The developer doc mentions `/v1/masjids/search?lat=...&lng=...&rad=...` (and `radius`),
 * which currently returns HTTP 404 on api.masjidnear.me. Live requests from masjidnear.me
 * hit `GET /v1/masjids/{lat}/{lng}/{radiusMeters}/13`, which returns GeoJSON Point
 * coordinates in `[lng, lat]` order without requiring an API key.
 */
export async function fetchMasjidNearMe(
  userLat: number,
  userLng: number,
  radiusMeters: number,
): Promise<ProviderFetchResult> {
  const rad = Math.max(500, Math.round(radiusMeters));
  const url = `${MASJID_NEAR_ME_BASE}/${userLat}/${userLng}/${rad}/${MASJID_NEAR_ME_ZOOM}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Dhikrly/2.11 (https://dhikrly.com; masjid finder)',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      return {
        ok: false,
        provider: 'masjidnearme',
        records: [],
        error: `Masjid Near Me returned HTTP ${res.status}`,
      };
    }

    const payload: unknown = await res.json();
    const list = extractRecordsArray(payload);
    if (!list) {
      return {
        ok: false,
        provider: 'masjidnearme',
        records: [],
        error: 'Masjid Near Me returned unexpected response format',
      };
    }

    const records: NormalizedMasjid[] = [];
    for (const item of list) {
      const normalized = normalizeMasjidNearMeRecord(item, userLat, userLng);
      if (normalized) {
        records.push(normalized);
      }
    }

    return {
      ok: true,
      provider: 'masjidnearme',
      records,
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'masjidnearme',
      records: [],
      error: err instanceof Error ? err.message : 'Masjid Near Me request failed',
    };
  }
}
