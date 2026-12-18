import { NextResponse } from 'next/server';
import {
  isMuslimPrayerSpace,
  type OsmElement,
  type NominatimItem,
  type MasjidItem,
} from '@/lib/masjidFilter';

export const runtime = 'nodejs';

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

function getCardinalDirection(angle: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((angle %= 360) < 0 ? angle + 360 : angle) / 45) % 8;
  return directions[index];
}

const UA = 'Dhikrly/2.7 (https://dhikrly.vercel.app; masjid finder)';

/** Overpass mirrors, tried in order. */
const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

/** Search rings in km. We widen until we have enough masjids. */
const RINGS = [2, 5, 10, 25, 50];

async function overpassAround(lat: number, lng: number, radiusKm: number): Promise<OsmElement[] | null> {
  const r = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:20];
(
  nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng});
  nwr["building"="mosque"](around:${r},${lat},${lng});
);
out center tags;`;
  for (const endpoint of OVERPASS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { elements?: OsmElement[] };
      if (Array.isArray(data.elements)) return data.elements;
    } catch {
      // try the next mirror
    }
  }
  return null;
}

/** Fallback when every Overpass mirror is down: Nominatim text search in a box. */
async function nominatimAround(lat: number, lng: number, radiusKm: number): Promise<OsmElement[]> {
  const latDelta = radiusKm / 111;
  const lonDelta = radiusKm / (111 * Math.max(0.1, Math.abs(Math.cos((lat * Math.PI) / 180))));
  const viewbox = `${(lng - lonDelta).toFixed(4)},${(lat + latDelta).toFixed(4)},${(lng + lonDelta).toFixed(4)},${(lat - latDelta).toFixed(4)}`;
  const terms = ['mosque', 'masjid', 'مسجد', 'islamic center'];
  const lists = await Promise.all(
    terms.map(async (term) => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(term)}&viewbox=${viewbox}&bounded=1&limit=50&addressdetails=1&extratags=1`;
        const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
        if (!res.ok) return [] as NominatimItem[];
        const data = await res.json();
        return Array.isArray(data) ? (data as NominatimItem[]) : [];
      } catch {
        return [] as NominatimItem[];
      }
    }),
  );
  const out: OsmElement[] = [];
  for (const item of lists.flat()) {
    if (!item.lat || !item.lon || !isMuslimPrayerSpace(item)) continue;
    out.push({
      type: item.osm_type || 'node',
      id: item.osm_id ? `${item.osm_type ?? 'node'}/${item.osm_id}` : `nom_${item.place_id}`,
      lat: typeof item.lat === 'string' ? parseFloat(item.lat) : item.lat,
      lon: typeof item.lon === 'string' ? parseFloat(item.lon) : item.lon,
      class: item.class,
      tags: {
        name: item.name || item.display_name?.split(',')[0],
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
    });
  }
  return out;
}

function toMasjid(el: OsmElement, userLat: number, userLng: number): MasjidItem | null {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat == null || lng == null) return null;
  if (!isMuslimPrayerSpace(el)) return null;
  const dist = haversineDistance(userLat, userLng, lat, lng);
  const brng = calculateBearing(userLat, userLng, lat, lng);
  const cardinal = getCardinalDirection(brng);
  const t = el.tags ?? {};

  // Facilities only when the map says so. Nothing is assumed.
  const facilities: string[] = [];
  if (t.female === 'yes' || t['female:prayer_room'] === 'yes' || t.women === 'yes') facilities.push("Women's Section");
  if (t.wheelchair === 'yes' || t.wheelchair === 'designated' || t.wheelchair === 'limited') facilities.push('Wheelchair Accessible');
  if (t.parking === 'yes') facilities.push('Parking Area');
  if (t.wudu === 'yes' || t['wudu:foot_bath'] === 'yes') facilities.push('Wuḍū Area');
  if (t.jummah === 'yes' || t['service_times:jumuah']) facilities.push('Jumu‘ah Prayers');

  const street = t['addr:street'];
  const suburb = t['addr:suburb'];
  const city = t['addr:city'];
  const address = [street, suburb, city].filter((x, i, a) => x && a.indexOf(x) === i).join(', ') || `${dist.toFixed(1)} km ${cardinal}`;

  let name = (t['name:en'] || t.name || t['name:ur'] || '').trim();
  if (!name || /^(mosque|masjid|place[ _]of[ _]worship)$/i.test(name)) {
    const where = [street, suburb].filter(Boolean).join(', ') || city;
    name = where ? `Masjid, ${where}` : `Masjid ${dist.toFixed(1)} km ${cardinal}`;
  }

  return {
    id: String(el.id),
    name,
    nameAr: t['name:ar'],
    address,
    lat,
    lng,
    distance: Math.round(dist * 100) / 100,
    bearing: Math.round(brng),
    cardinal,
    facilities,
    googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${lat},${lng}&travelmode=walking`,
    appleMapsUrl: `maps://maps.apple.com/?saddr=${userLat},${userLng}&daddr=${lat},${lng}&q=${encodeURIComponent(name)}&dirflg=w`,
  };
}

/** One entry per building: same OSM object, or the same name within ~40 m. */
function dedupe(list: MasjidItem[]): MasjidItem[] {
  const out: MasjidItem[] = [];
  const ids = new Set<string>();
  for (const m of list) {
    if (ids.has(m.id)) continue;
    const twin = out.find(
      (o) => haversineDistance(o.lat, o.lng, m.lat, m.lng) < 0.04 && (o.name === m.name || haversineDistance(o.lat, o.lng, m.lat, m.lng) < 0.012),
    );
    if (twin) continue;
    ids.add(m.id);
    out.push(m);
  }
  return out;
}

/**
 * Masjids nearest to a point, nearest first.
 *
 * ?lat&lng      where the person is (their GPS position when they allow it)
 * ?min=30       keep widening the search until at least this many are found
 * ?radius=2     the first ring to search, in km
 *
 * Searches OpenStreetMap through Overpass in widening rings (2, 5, 10, 25,
 * 50 km) until `min` masjids are found, then sorts by straight-line distance.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const latStr = searchParams.get('lat');
  const lngStr = searchParams.get('lng');
  if (!latStr || !lngStr) {
    return NextResponse.json({ error: 'Coordinates (lat, lng) are required' }, { status: 400 });
  }
  const userLat = parseFloat(latStr);
  const userLng = parseFloat(lngStr);
  if (isNaN(userLat) || isNaN(userLng) || userLat < -90 || userLat > 90 || userLng < -180 || userLng > 180) {
    return NextResponse.json({ error: 'Invalid latitude or longitude coordinates' }, { status: 400 });
  }
  const min = Math.min(100, Math.max(1, parseInt(searchParams.get('min') ?? '30', 10) || 30));
  const start = Math.min(50, Math.max(0.5, parseFloat(searchParams.get('radius') ?? '2') || 2));
  const rings = [start, ...RINGS.filter((r) => r > start)];

  let masjids: MasjidItem[] = [];
  let usedRadius = start;
  let source: 'overpass' | 'nominatim' = 'overpass';
  let overpassDown = false;

  for (const radius of rings) {
    usedRadius = radius;
    const els = await overpassAround(userLat, userLng, radius);
    if (els === null) {
      overpassDown = true;
      break;
    }
    masjids = dedupe(
      els
        .map((el) => toMasjid(el, userLat, userLng))
        .filter((m): m is MasjidItem => m !== null && m.distance <= radius)
        .sort((a, b) => a.distance - b.distance),
    );
    if (masjids.length >= min) break;
  }

  if (overpassDown) {
    source = 'nominatim';
    for (const radius of rings.filter((r) => r <= 25)) {
      usedRadius = radius;
      const els = await nominatimAround(userLat, userLng, radius);
      masjids = dedupe(
        els
          .map((el) => toMasjid(el, userLat, userLng))
          .filter((m): m is MasjidItem => m !== null && m.distance <= radius * 1.1)
          .sort((a, b) => a.distance - b.distance),
      );
      if (masjids.length >= min) break;
    }
  }

  return NextResponse.json(
    { source, count: masjids.length, radiusKm: usedRadius, masjids: masjids.slice(0, Math.max(min, 60)) },
    { headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' } },
  );
}
