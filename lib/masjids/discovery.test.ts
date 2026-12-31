import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildMasjidCacheKey,
  clearMasjidDiscoveryCache,
  getCachedMasjidDiscovery,
  setCachedMasjidDiscovery,
} from './cache';
import { isValidMasjidNearMeRecord, isMuslimPrayerSpace } from './classifier';
import { areSameMasjid, deduplicateMasjids } from './dedupe';
import { discoverNearbyMasjids, filterDeduplicateAndSort } from './discovery';
import {
  EARTH_RADIUS_METERS,
  extractOsmCoordinates,
  haversineDistanceMeters,
  isValidCoordinate,
} from './geo';
import { normalizeMasjidNearMeRecord } from './providers/masjidNearMe';
import { normalizeOsmElement } from './providers/openStreetMap';
import type { MasjidNearMeRaw, NormalizedMasjid, ProviderFetchResult } from './types';

function makeNormalized(overrides: Partial<NormalizedMasjid> = {}): NormalizedMasjid {
  return {
    id: 'test:1',
    name: 'Masjid Al-Noor',
    address: '100 Main St',
    lat: 12.9716,
    lng: 77.5946,
    distance: 0.1,
    distanceMeters: 100,
    bearing: 90,
    cardinal: 'E',
    facilities: [],
    googleMapsUrl: 'https://maps.google.com',
    appleMapsUrl: 'maps://',
    provider: 'masjidnearme',
    providerIds: ['masjidnearme:1'],
    ...overrides,
  };
}

describe('Masjid Discovery Engine', () => {
  beforeEach(() => {
    clearMasjidDiscoveryCache();
  });

  describe('geo & Haversine precision (R = 6,371,000 m)', () => {
    it('calculates exact straight-line Haversine distance in metres', () => {
      expect(EARTH_RADIUS_METERS).toBe(6_371_000);
      // 1 degree latitude at equator ≈ 111,194.9 m on sphere R = 6,371,000
      const d = haversineDistanceMeters(0.0001, 0.0001, 1.0001, 0.0001);
      expect(d).toBeGreaterThan(111_100);
      expect(d).toBeLessThan(111_250);
    });

    it('rejects out-of-range, NaN, and Null Island (0, 0) coordinates', () => {
      expect(isValidCoordinate(12.9716, 77.5946)).toBe(true);
      expect(isValidCoordinate(91, 77)).toBe(false);
      expect(isValidCoordinate(-91, 77)).toBe(false);
      expect(isValidCoordinate(12, 181)).toBe(false);
      expect(isValidCoordinate(12, -181)).toBe(false);
      expect(isValidCoordinate(Number.NaN, 77)).toBe(false);
      expect(isValidCoordinate(0, 0)).toBe(false);
    });
  });

  describe('OSM node, way, and relation coordinate extraction & normalization', () => {
    it('normalizes an OSM node', () => {
      const m = normalizeOsmElement(
        {
          type: 'node',
          id: 101,
          lat: 12.972,
          lon: 77.595,
          tags: {
            amenity: 'place_of_worship',
            religion: 'muslim',
            name: 'Node Masjid',
            wheelchair: 'yes',
          },
        },
        12.9716,
        77.5946,
      );
      expect(m).not.toBeNull();
      expect(m?.providerIds).toEqual(['osm:node/101']);
      expect(m?.facilities).toEqual(['Wheelchair Accessible']);
      expect(m?.distanceMeters).toBeGreaterThan(40);
      expect(m?.distanceMeters).toBeLessThan(100);
    });

    it('normalizes an OSM way using center, bounds, or geometry', () => {
      const viaCenter = normalizeOsmElement(
        {
          type: 'way',
          id: 202,
          center: { lat: 12.973, lon: 77.596 },
          tags: { building: 'mosque', name: 'Way Center Masjid' },
        },
        12.9716,
        77.5946,
      );
      expect(viaCenter?.lat).toBe(12.973);
      expect(viaCenter?.providerIds).toEqual(['osm:way/202']);

      const viaBounds = extractOsmCoordinates({
        type: 'way',
        id: 203,
        bounds: { minlat: 12.97, minlon: 77.59, maxlat: 12.98, maxlon: 77.60 },
      });
      expect(viaBounds?.lat).toBeCloseTo(12.975, 6);
      expect(viaBounds?.lng).toBeCloseTo(77.595, 6);

      const viaGeom = extractOsmCoordinates({
        type: 'way',
        id: 204,
        geometry: [
          { lat: 12.97, lon: 77.59 },
          { lat: 12.98, lon: 77.61 },
        ],
      });
      expect(viaGeom?.lat).toBeCloseTo(12.975, 6);
      expect(viaGeom?.lng).toBeCloseTo(77.6, 6);
    });

    it('normalizes an OSM relation using center or member coordinates', () => {
      const viaMembers = normalizeOsmElement(
        {
          type: 'relation',
          id: 303,
          tags: { amenity: 'place_of_worship', religion: 'muslim', name: 'Relation Masjid' },
          members: [
            { type: 'way', ref: 1, center: { lat: 12.972, lon: 77.594 } },
            { type: 'node', ref: 2, lat: 12.974, lon: 77.596 },
          ],
        },
        12.9716,
        77.5946,
      );
      expect(viaMembers).not.toBeNull();
      expect(viaMembers?.lat).toBeCloseTo(12.973, 4);
      expect(viaMembers?.lng).toBeCloseTo(77.595, 4);
      expect(viaMembers?.providerIds).toEqual(['osm:relation/303']);
    });
  });

  describe('Masjid Near Me normalization & classification', () => {
    it('extracts GeoJSON [lng, lat] accurately and handles valid real-API shape', () => {
      const raw: MasjidNearMeRaw = {
        _id: '6628dcbd1a5d0b7d10233eb2',
        masjidName: 'Makkah Masjid, Ahle Sunnath Masjid',
        masjidAddress: {
          description: '523, 4th Cross, Shantinagara North, Rajiv Nagar, Mysuru',
          city: 'Mysuru',
          googlePlaceId: 'ChIJxYXRx1ZwrzsRZmcBbQyHqDo',
        },
        masjidLocation: {
          type: 'Point',
          coordinates: [76.6801442, 12.3322444],
        },
        masjidTimings: { fajr: '05:15', jumah: '13:30' },
        notMasjid: false,
        verified: true,
      };

      const item = normalizeMasjidNearMeRecord(raw, 12.3682, 76.6510);
      expect(item).not.toBeNull();
      expect(item?.lat).toBe(12.3322444);
      expect(item?.lng).toBe(76.6801442);
      expect(item?.id).toBe('masjidnearme:6628dcbd1a5d0b7d10233eb2');
      expect(item?.googlePlaceId).toBe('ChIJxYXRx1ZwrzsRZmcBbQyHqDo');
      expect(item?.facilities).toEqual(['Jumu‘ah Prayers']);
      expect(item?.distanceMeters).toBeGreaterThan(5000);
      expect(item?.distanceMeters).toBeLessThan(5200);
    });

    it('rejects records flagged notMasjid, non-Muslim places, businesses, and invalid coordinates', () => {
      expect(
        isValidMasjidNearMeRecord({
          masjidName: 'Fake Flagged Place',
          masjidLocation: { coordinates: [77.59, 12.97] },
          notMasjid: true,
        }),
      ).toBe(false);

      expect(
        isValidMasjidNearMeRecord({
          masjidName: 'NK Group Dr VP Perumal',
          masjidLocation: { coordinates: [77.602, 12.974] },
          notMasjid: false,
        }),
      ).toBe(false);

      expect(
        isValidMasjidNearMeRecord({
          masjidName: 'Piccadilly community centre',
          masjidLocation: { coordinates: [-0.132, 51.51] },
          notMasjid: false,
        }),
      ).toBe(false);

      expect(
        isValidMasjidNearMeRecord({
          masjidName: 'Invalid Zero Coord Masjid',
          masjidLocation: { coordinates: [0, 0] },
          notMasjid: false,
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          type: 'way',
          id: 99,
          tags: { building: 'mosque', 'disused:amenity': 'place_of_worship', name: 'Old Disused Mosque' },
        }),
      ).toBe(false);
    });

    it('handles unnamed but valid mosques gracefully without fabricating distances in the name', () => {
      const unnamed = normalizeMasjidNearMeRecord(
        {
          _id: 'u1',
          masjidName: '',
          masjidAddress: { description: 'Details unknown', city: 'Mysuru' },
          masjidLocation: { coordinates: [76.652, 12.37] },
          notMasjid: false,
        },
        12.3682,
        76.6510,
      );
      expect(unnamed?.name).toBe('Unnamed Masjid');
      expect(unnamed?.address).toBe('Mysuru');
    });
  });

  describe('Radius filtering, exact nearest-first sorting & deduplication', () => {
    it('excludes records outside the radius and sorts by exact metres rather than rounded strings', () => {
      const a = makeNormalized({
        id: 'a',
        name: 'Masjid Alpha',
        address: 'Alpha Lane',
        lat: 12.9729,
        lng: 77.5946,
        providerIds: ['masjidnearme:a'],
      });
      const b = makeNormalized({
        id: 'b',
        name: 'Masjid Beta',
        address: 'Beta Road',
        lat: 12.97287,
        lng: 77.5946,
        providerIds: ['masjidnearme:b'],
      });
      const tooFar = makeNormalized({
        id: 'c',
        name: 'Masjid Gamma Far',
        address: 'Far Road',
        lat: 13.03,
        lng: 77.5946,
        providerIds: ['masjidnearme:c'],
      });

      const sorted = filterDeduplicateAndSort([a, tooFar, b], 12.9716, 77.5946, 2000);
      expect(sorted.map((x) => x.id)).toEqual(['b', 'a']);
      expect(sorted[0].distanceMeters).toBeLessThan(sorted[1].distanceMeters);
    });

    it('deduplicates same masjid across Masjid Near Me and OSM while keeping distinct nearby mosques separate', () => {
      const mnmSame = makeNormalized({
        id: 'masjidnearme:1',
        name: 'Masjid e Arqam',
        address: 'Bannimantap',
        lat: 12.35531,
        lng: 76.65164,
        provider: 'masjidnearme',
        providerIds: ['masjidnearme:1'],
      });
      const osmSame = makeNormalized({
        id: 'osm:way/99',
        name: 'Masjid-e-Arqam',
        nameAr: 'مسجد أرقم',
        address: 'Ring Road, Bannimantap, Mysuru',
        lat: 12.35538,
        lng: 76.65169,
        facilities: ["Women's Section"],
        provider: 'overpass',
        providerIds: ['osm:way/99'],
      });
      const distinctNearby = makeNormalized({
        id: 'osm:node/55',
        name: 'Masjid Bilal',
        lat: 12.35555,
        lng: 76.65175,
        provider: 'overpass',
        providerIds: ['osm:node/55'],
      });

      expect(areSameMasjid(mnmSame, osmSame)).toBe(true);
      expect(areSameMasjid(mnmSame, distinctNearby)).toBe(false);

      const deduped = deduplicateMasjids([mnmSame, osmSame, distinctNearby]);
      expect(deduped).toHaveLength(2);
      expect(deduped[0].providerIds).toEqual(['masjidnearme:1', 'osm:way/99']);
      expect(deduped[0].nameAr).toBe('مسجد أرقم');
      expect(deduped[0].facilities).toContain("Women's Section");
    });
  });

  describe('Provider fallback & cache correctness', () => {
    const okProvider = (provider: 'masjidnearme' | 'overpass' | 'nominatim', records: NormalizedMasjid[]) =>
      async (): Promise<ProviderFetchResult> => ({ ok: true, provider, records });
    const failProvider = (provider: 'masjidnearme' | 'overpass' | 'nominatim') =>
      async (): Promise<ProviderFetchResult> => ({ ok: false, provider, records: [], error: '503' });

    it('handles Scenario A (Masjid Near Me only), B (Overpass only), C (merged), and D (structured error)', async () => {
      const m1 = makeNormalized({ id: 'mnm:1', name: 'Masjid A', lat: 12.972, lng: 77.595 });
      const m2 = makeNormalized({ id: 'osm:2', name: 'Masjid B', lat: 12.973, lng: 77.596, provider: 'overpass', providerIds: ['osm:2'] });

      // Scenario A
      const resA = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, widen: false, bypassCache: true },
        { fetchMasjidNearMe: okProvider('masjidnearme', [m1]), fetchOverpass: failProvider('overpass') },
      );
      expect(resA.ok).toBe(true);
      expect(resA.source).toBe('masjidnearme');
      expect(resA.masjids).toHaveLength(1);

      // Scenario B
      const resB = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, widen: false, bypassCache: true },
        { fetchMasjidNearMe: failProvider('masjidnearme'), fetchOverpass: okProvider('overpass', [m2]) },
      );
      expect(resB.ok).toBe(true);
      expect(resB.source).toBe('overpass');
      expect(resB.masjids).toHaveLength(1);

      // Scenario C
      const resC = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, widen: false, bypassCache: true },
        { fetchMasjidNearMe: okProvider('masjidnearme', [m1]), fetchOverpass: okProvider('overpass', [m2]) },
      );
      expect(resC.ok).toBe(true);
      expect(resC.source).toBe('masjidnearme+overpass');
      expect(resC.masjids).toHaveLength(2);

      // Scenario D: all fail -> structured failure, not cached
      clearMasjidDiscoveryCache();
      const resD = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, widen: false, bypassCache: false },
        {
          fetchMasjidNearMe: failProvider('masjidnearme'),
          fetchOverpass: failProvider('overpass'),
          fetchNominatim: failProvider('nominatim'),
        },
      );
      expect(resD.ok).toBe(false);
      expect(resD.source).toBe('error');
      const key = buildMasjidCacheKey(12.9716, 77.5946, 2000, 30, false);
      expect(getCachedMasjidDiscovery(key)).toBeNull();
    });

    it('separates cache entries by location and radius and never caches failures', async () => {
      const m1 = makeNormalized({ id: 'mnm:1', lat: 12.972, lng: 77.595 });
      const fetcher = vi.fn().mockImplementation(async () => ({
        ok: true as const,
        provider: 'masjidnearme' as const,
        records: [m1],
      }));

      const first = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, startRadiusMeters: 2000, widen: false },
        { fetchMasjidNearMe: fetcher, fetchOverpass: okProvider('overpass', []) },
      );
      expect(first.fromCache).toBe(false);

      // Same location & radius -> cache hit
      const cached = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, startRadiusMeters: 2000, widen: false },
        { fetchMasjidNearMe: fetcher, fetchOverpass: okProvider('overpass', []) },
      );
      expect(cached.fromCache).toBe(true);
      expect(fetcher).toHaveBeenCalledTimes(1);

      // Different radius -> cache miss
      await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, startRadiusMeters: 5000, widen: false },
        { fetchMasjidNearMe: fetcher, fetchOverpass: okProvider('overpass', []) },
      );
      expect(fetcher).toHaveBeenCalledTimes(2);

      // Reject caching failed DiscoveryResult explicitly
      const failKey = buildMasjidCacheKey(51.5074, -0.1278, 5000, 30, false);
      setCachedMasjidDiscovery(failKey, {
        ok: false,
        source: 'error',
        providersUsed: [],
        providerErrors: ['timeout'],
        fromCache: false,
        count: 0,
        radiusKm: 5,
        radiusMeters: 5000,
        masjids: [],
      });
      expect(getCachedMasjidDiscovery(failKey)).toBeNull();
    });

    it('accepts South Asian / J&K masjids missing religion tag and honors explicit Muslim tags with Sahib', () => {
      expect(
        isMuslimPrayerSpace({
          type: 'node',
          id: 701,
          lat: 34.0837,
          lon: 74.7973,
          tags: { amenity: 'place_of_worship', name: 'Masjid Noor' },
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          type: 'node',
          id: 702,
          lat: 34.084,
          lon: 74.798,
          tags: { amenity: 'place_of_worship', religion: 'muslim', name: 'Jamia Masjid Sahib' },
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          type: 'node',
          id: 703,
          lat: 34.085,
          lon: 74.799,
          tags: { amenity: 'place_of_worship', name: 'Ziarat Sharif' },
        }),
      ).toBe(true);

      expect(
        isValidMasjidNearMeRecord({
          masjidName: 'Dargah Hazratbal Sahib',
          masjidLocation: { coordinates: [74.843, 34.129] },
          notMasjid: false,
        }),
      ).toBe(true);

      // Still reject unmistakable non-Muslim names even if another word appears
      expect(
        isMuslimPrayerSpace({
          type: 'node',
          id: 704,
          lat: 34.085,
          lon: 74.799,
          tags: { amenity: 'place_of_worship', name: 'Gurudwara Bangla Sahib' },
        }),
      ).toBe(false);
    });

    it('attaches walking routeDistance and walkMinutes from routing enrichment when available', async () => {
      const m1 = makeNormalized({ id: 'mnm:1', name: 'Masjid Behind Wall', lat: 12.972, lng: 77.595 });
      const res = await discoverNearbyMasjids(
        { lat: 12.9716, lng: 77.5946, widen: false, bypassCache: true },
        {
          fetchMasjidNearMe: okProvider('masjidnearme', [m1]),
          fetchOverpass: okProvider('overpass', []),
          enrichWalkingDistances: async (_lat, _lng, recs) =>
            recs.map((r) => ({
              ...r,
              routeDistance: 2.3,
              walkMinutes: 30,
              distanceSource: 'route' as const,
            })),
        },
      );
      expect(res.ok).toBe(true);
      expect(res.masjids[0].routeDistance).toBe(2.3);
      expect(res.masjids[0].walkMinutes).toBe(30);
      expect(res.masjids[0].distanceSource).toBe('route');
      // Original straight-line distance is still preserved for reference
      expect(res.masjids[0].distance).toBeGreaterThan(0);
    });
  });
});
