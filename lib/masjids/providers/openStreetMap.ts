import { isMuslimPrayerSpace, resolveMasjidName } from '../classifier';
import {
  buildDirectionUrls,
  calculateBearingDegrees,
  extractOsmCoordinates,
  getCardinalDirection,
  haversineDistanceMeters,
  type OsmExtendedElement,
} from '../geo';
import type { NominatimItem, NormalizedMasjid, ProviderFetchResult } from '../types';

const UA = 'Dhikrly/2.11 (https://dhikrly.com; masjid finder)';

export const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const OVERPASS_TIMEOUT_MS = 12_000;
const NOMINATIM_TIMEOUT_MS = 8_000;

export function normalizeOsmElement(
  el: OsmExtendedElement,
  userLat: number,
  userLng: number,
  sourceProvider: 'overpass' | 'nominatim' = 'overpass',
): NormalizedMasjid | null {
  if (!isMuslimPrayerSpace(el)) return null;

  const coords = extractOsmCoordinates(el);
  if (!coords) return null;

  const { lat, lng } = coords;
  const distanceMeters = haversineDistanceMeters(userLat, userLng, lat, lng);
  if (!Number.isFinite(distanceMeters)) return null;

  const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
  const bearing = Math.round(calculateBearingDegrees(userLat, userLng, lat, lng));
  const cardinal = getCardinalDirection(bearing);
  const t = el.tags ?? {};

  const facilities: string[] = [];
  if (t.female === 'yes' || t['female:prayer_room'] === 'yes' || t.women === 'yes') {
    facilities.push("Women's Section");
  }
  if (t.wheelchair === 'yes' || t.wheelchair === 'designated' || t.wheelchair === 'limited') {
    facilities.push('Wheelchair Accessible');
  }
  if (t.parking === 'yes') {
    facilities.push('Parking Area');
  }
  if (t.wudu === 'yes' || t['wudu:foot_bath'] === 'yes') {
    facilities.push('Wuḍū Area');
  }
  if (t.jummah === 'yes' || t['service_times:jumuah']) {
    facilities.push('Jumu‘ah Prayers');
  }

  const street = t['addr:street'];
  const suburb = t['addr:suburb'];
  const city = t['addr:city'];
  const address =
    [street, suburb, city]
      .filter((x, i, a) => Boolean(x) && a.indexOf(x) === i)
      .join(', ') || `${distanceKm.toFixed(1)} km ${cardinal}`;

  const rawTitle = (t['name:en'] || t.name || t['name:ur'] || '').trim();
  const { name, isUnnamed } = resolveMasjidName(rawTitle);

  const osmType = el.type || 'node';
  const rawIdStr = String(el.id);
  const providerId = rawIdStr.includes('/') || rawIdStr.startsWith('nom_')
    ? `osm:${rawIdStr}`
    : `osm:${osmType}/${rawIdStr}`;

  const urls = buildDirectionUrls(userLat, userLng, lat, lng, name);

  return {
    id: providerId,
    name,
    nameAr: t['name:ar']?.trim() || undefined,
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
    provider: sourceProvider,
    providerIds: [providerId],
    isUnnamed,
  };
}

/**
 * Secondary discovery source: OpenStreetMap Overpass API.
 * Queries nodes, ways, and relations (`nwr`) for mosque-tagged objects.
 */
export async function fetchOverpassMasjids(
  userLat: number,
  userLng: number,
  radiusMeters: number,
): Promise<ProviderFetchResult> {
  const r = Math.max(500, Math.round(radiusMeters));
  const query = `[out:json][timeout:18];
(
  nwr["amenity"="place_of_worship"]["religion"~"^(muslim|islam|islamic)$",i](around:${r},${userLat},${userLng});
  nwr["amenity"="place_of_worship"]["name"~"masjid|mosque|jamia|jama|musalla|idgah|eidgah|dargah|ziarat|ziyarat|khankah|khanqah|imambara|imambargah|islamic|مسجد|جامع|مصلى|خانقاہ|درگاہ|زیارت|मस्जिद|दरगाह|ईदगाह",i](around:${r},${userLat},${userLng});
  nwr["building"="mosque"](around:${r},${userLat},${userLng});
  nwr["amenity"~"^(prayer_room|musalla|islamic_centre)$",i](around:${r},${userLat},${userLng});
);
out center tags;`;

  let lastError = 'All Overpass mirrors unavailable';

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': UA,
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
      });

      if (!res.ok) {
        lastError = `Overpass (${new URL(endpoint).hostname}) returned HTTP ${res.status}`;
        continue;
      }

      const data = (await res.json()) as { elements?: OsmExtendedElement[] };
      if (!Array.isArray(data.elements)) {
        lastError = 'Overpass returned malformed JSON';
        continue;
      }

      const records: NormalizedMasjid[] = [];
      for (const el of data.elements) {
        const normalized = normalizeOsmElement(el, userLat, userLng, 'overpass');
        if (normalized) {
          records.push(normalized);
        }
      }

      return {
        ok: true,
        provider: 'overpass',
        records,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Overpass network failure';
    }
  }

  return {
    ok: false,
    provider: 'overpass',
    records: [],
    error: lastError,
  };
}

/**
 * Last-resort OSM text fallback when both Masjid Near Me and all Overpass mirrors fail.
 * Uses respectful sequential requests to respect Nominatim rate policies.
 */
export async function fetchNominatimMasjids(
  userLat: number,
  userLng: number,
  radiusMeters: number,
): Promise<ProviderFetchResult> {
  const radiusKm = Math.max(0.5, radiusMeters / 1000);
  const latDelta = radiusKm / 111;
  const lonDelta =
    radiusKm / (111 * Math.max(0.1, Math.abs(Math.cos((userLat * Math.PI) / 180))));
  const viewbox = `${(userLng - lonDelta).toFixed(4)},${(userLat + latDelta).toFixed(4)},${(userLng + lonDelta).toFixed(4)},${(userLat - latDelta).toFixed(4)}`;

  const terms = ['mosque', 'masjid'];
  const collected: NormalizedMasjid[] = [];
  let anySucceeded = false;
  let lastError = 'Nominatim search unavailable';

  for (const term of terms) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(term)}&viewbox=${viewbox}&bounded=1&limit=50&addressdetails=1&extratags=1&namedetails=1`;
      const res = await fetch(url, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
      });

      if (!res.ok) {
        lastError = `Nominatim returned HTTP ${res.status}`;
        continue;
      }

      const data = await res.json();
      if (!Array.isArray(data)) continue;
      anySucceeded = true;

      for (const item of data as NominatimItem[]) {
        if (!item.lat || !item.lon || !isMuslimPrayerSpace(item)) continue;
        const lat = typeof item.lat === 'string' ? parseFloat(item.lat) : item.lat;
        const lon = typeof item.lon === 'string' ? parseFloat(item.lon) : item.lon;
        const el: OsmExtendedElement = {
          type: item.osm_type || 'node',
          id: item.osm_id ? `${item.osm_type ?? 'node'}/${item.osm_id}` : `nom_${item.place_id}`,
          lat,
          lon,
          class: item.class,
          tags: {
            name: item.name || item.namedetails?.['name:en'] || item.display_name?.split(',')[0],
            'name:en': item.namedetails?.['name:en'],
            'name:ar': item.namedetails?.['name:ar'],
            'addr:street': item.address?.road || item.address?.neighbourhood,
            'addr:city': item.address?.city || item.address?.town || item.address?.village,
            'addr:suburb': item.address?.suburb || item.address?.quarter,
            wheelchair: item.extratags?.wheelchair,
            female: item.extratags?.female,
            parking: item.extratags?.parking,
            wudu: item.extratags?.wudu,
            religion: item.extratags?.religion,
          },
        };
        const normalized = normalizeOsmElement(el, userLat, userLng, 'nominatim');
        if (normalized) {
          collected.push(normalized);
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Nominatim network error';
    }
  }

  return anySucceeded
    ? { ok: true, provider: 'nominatim', records: collected }
    : { ok: false, provider: 'nominatim', records: [], error: lastError };
}
