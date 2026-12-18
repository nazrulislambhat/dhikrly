import { describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { isMuslimPrayerSpace } from '@/lib/masjidFilter';

describe('/api/masjids route & filtering', () => {
  describe('isMuslimPrayerSpace filter unit tests', () => {
    it('strictly rejects Hindu temples, mandirs, and ashrams', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Shri Ram Mandir',
          class: 'amenity',
          type: 'place_of_worship',
          address: { road: 'Mosque Road' },
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Hanuman Temple',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Shiv Mandir',
          extratags: { religion: 'hindu' },
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'ISKCON Temple',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Radha Krishna Dham',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'हनुमान मंदिर',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);
    });

    it('strictly rejects Christian churches and cathedrals', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'St. Mary Church',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Sacred Heart Cathedral',
          extratags: { religion: 'christian' },
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Holy Trinity Parish Chapel',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);
    });

    it('strictly rejects Sikh Gurdwaras', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Gurudwara Bangla Sahib',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Gurdwara Sri Guru Singh Sabha',
          extratags: { religion: 'sikh' },
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);
    });

    it('strictly rejects Jain and Buddhist places', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Shri Parshvanath Jain Derasar',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Buddhist Vihara Pagoda',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(false);
    });

    it('strictly rejects non-worship amenities (boards, ruins, bus stops)', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Mosque',
          class: 'information',
          type: 'board',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'Mosque',
          class: 'historic',
          type: 'archaeological_site',
        }),
      ).toBe(false);

      expect(
        isMuslimPrayerSpace({
          name: 'The East London Mosque Stop',
          class: 'highway',
          type: 'bus_stop',
        }),
      ).toBe(false);
    });

    it('accepts authentic Muslim masjids, mosques, and prayer spaces', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Jama Masjid',
          class: 'amenity',
          type: 'place_of_worship',
          extratags: { religion: 'muslim' },
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'East London Mosque',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'Masjid Al-Noor',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'مسجد قباء',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'Madina Islamic Center Prayer Hall',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'Markaz Bilal',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);

      expect(
        isMuslimPrayerSpace({
          name: 'Mosque',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);
    });

    it('does not falsely reject valid places with word substrings', () => {
      expect(
        isMuslimPrayerSpace({
          name: 'Ramadan Islamic Center',
          class: 'amenity',
          type: 'place_of_worship',
        }),
      ).toBe(true);
    });
  });

  describe('GET endpoint', () => {
    it('rejects missing coordinates with 400', async () => {
      const req = new Request('http://localhost/api/masjids');
      const res = await GET(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBeDefined();
    });

    it('rejects invalid coordinates with 400', async () => {
      const req = new Request('http://localhost/api/masjids?lat=999&lng=999');
      const res = await GET(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain('Invalid');
    });

    const node = (id: number, lat: number, lon: number, tags: Record<string, string>) => ({ type: 'node', id, lat, lon, tags });
    const ok = (body: unknown) => Promise.resolve({ ok: true, json: async () => body });

    it('returns only Muslim places, nearest first', async () => {
      const originalFetch = global.fetch;
      try {
        global.fetch = vi.fn().mockImplementation((url: string) =>
          url.includes('overpass')
            ? ok({
                elements: [
                  node(3, 28.63, 77.21, { amenity: 'place_of_worship', religion: 'muslim', name: 'Far Masjid' }),
                  node(1, 28.6141, 77.2091, { amenity: 'place_of_worship', religion: 'muslim', name: 'Jama Masjid' }),
                  node(2, 28.615, 77.21, { amenity: 'place_of_worship', religion: 'hindu', name: 'Hanuman Temple' }),
                ],
              })
            : ok([]),
        ) as unknown as typeof fetch;
        const res = await GET(new Request('http://localhost/api/masjids?lat=28.6139&lng=77.2090&min=1'));
        const data = await res.json();
        expect(data.masjids.map((m: { name: string }) => m.name)).toEqual(['Jama Masjid', 'Far Masjid']);
        expect(data.source).toBe('overpass');
      } finally {
        global.fetch = originalFetch;
      }
    });

    it('widens the search until it has at least min masjids', async () => {
      const originalFetch = global.fetch;
      const radii: number[] = [];
      try {
        global.fetch = vi.fn().mockImplementation((url: string, init?: { body?: string }) => {
          const r = Number(/around%3A(\d+)/.exec(init?.body ?? '')?.[1] ?? 0);
          radii.push(r);
          // 1 masjid per km of radius, spread east of the user
          const n = Math.round(r / 1000);
          return ok({
            elements: Array.from({ length: n }, (_, k) =>
              node(100 + k, 12.97, 77.59 + (k + 0.5) * 0.0089, { amenity: 'place_of_worship', religion: 'muslim', name: `M${k}` }),
            ),
          });
        }) as unknown as typeof fetch;
        const data = await (await GET(new Request('http://localhost/api/masjids?lat=12.97&lng=77.59&min=8'))).json();
        expect(radii).toEqual([2000, 5000, 10000]);
        expect(data.count).toBeGreaterThanOrEqual(8);
        expect(data.radiusKm).toBe(10);
        const d = data.masjids.map((m: { distance: number }) => m.distance);
        expect([...d].sort((a, b) => a - b)).toEqual(d);
      } finally {
        global.fetch = originalFetch;
      }
    });

    it('falls back to Nominatim when Overpass is down', async () => {
      const originalFetch = global.fetch;
      try {
        global.fetch = vi.fn().mockImplementation((url: string) => {
          if (url.includes('overpass') || url.includes('mail.ru')) return Promise.resolve({ ok: false, json: async () => ({}) });
          return ok([
            { place_id: 1, osm_id: 9, osm_type: 'node', lat: '28.6141', lon: '77.2091', class: 'amenity', type: 'place_of_worship', name: 'Jama Masjid', extratags: { religion: 'muslim' } },
          ]);
        }) as unknown as typeof fetch;
        const data = await (await GET(new Request('http://localhost/api/masjids?lat=28.6139&lng=77.2090&min=1'))).json();
        expect(data.source).toBe('nominatim');
        expect(data.masjids[0].name).toBe('Jama Masjid');
      } finally {
        global.fetch = originalFetch;
      }
    });

    it('does not invent facilities', async () => {
      const originalFetch = global.fetch;
      try {
        global.fetch = vi.fn().mockImplementation(() =>
          ok({ elements: [node(1, 28.6141, 77.2091, { amenity: 'place_of_worship', religion: 'muslim', name: 'Jama Masjid' })] }),
        ) as unknown as typeof fetch;
        const data = await (await GET(new Request('http://localhost/api/masjids?lat=28.6139&lng=77.2090&min=1'))).json();
        expect(data.masjids[0].facilities).toEqual([]);
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
