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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const latStr = searchParams.get('lat');
  const lngStr = searchParams.get('lng');
  const radiusKmStr = searchParams.get('radius') ?? '5';

  if (!latStr || !lngStr) {
    return NextResponse.json(
      { error: 'Coordinates (lat, lng) are required' },
      { status: 400 },
    );
  }

  const userLat = parseFloat(latStr);
  const userLng = parseFloat(lngStr);
  let radiusKm = parseFloat(radiusKmStr);
  if (isNaN(radiusKm) || radiusKm <= 0) radiusKm = 5;
  if (radiusKm > 50) radiusKm = 50; // Max 50km radius

  if (isNaN(userLat) || isNaN(userLng) || userLat < -90 || userLat > 90 || userLng < -180 || userLng > 180) {
    return NextResponse.json({ error: 'Invalid latitude or longitude coordinates' }, { status: 400 });
  }

  // Calculate precise bounding box for Nominatim viewbox search
  // 1 deg latitude ≈ 111 km; 1 deg longitude ≈ 111 * cos(lat) km
  const latDelta = (radiusKm * 1.15) / 111.0;
  const cosLat = Math.cos((userLat * Math.PI) / 180);
  const lonDelta = (radiusKm * 1.15) / (111.0 * Math.max(0.1, Math.abs(cosLat)));

  const minLon = (userLng - lonDelta).toFixed(4);
  const maxLon = (userLng + lonDelta).toFixed(4);
  const minLat = (userLat - latDelta).toFixed(4);
  const maxLat = (userLat + latDelta).toFixed(4);

  // Nominatim viewbox format: left,top,right,bottom -> minLon,maxLat,maxLon,minLat
  const viewbox = `${minLon},${maxLat},${maxLon},${minLat}`;

  const elements: OsmElement[] = [];

  // Query Nominatim bounded search with multiple targeted Islamic search terms in parallel
  const searchTerms = ['mosque', 'masjid', 'مسجد', 'jama masjid', 'islamic center'];
  const fetchPromises = searchTerms.map(async (term) => {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(term)}&viewbox=${viewbox}&bounded=1&limit=40&addressdetails=1&extratags=1`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'DhikrlyApp/2.3 (https://dhikrly.app; contact@dhikrly.app)',
          Referer: 'https://dhikrly.app',
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data as NominatimItem[];
        }
      }
    } catch {
      // Ignore individual search failures
    }
    return [] as NominatimItem[];
  });

  const searchResults = await Promise.all(fetchPromises);
  for (const items of searchResults) {
    for (const item of items) {
      if (!item.lat || !item.lon) continue;
      // STRICT FILTER: Only allow authentic Muslim prayer spaces
      if (!isMuslimPrayerSpace(item)) continue;

      elements.push({
        type: item.osm_type || 'node',
        id: item.place_id ? `nom_${item.place_id}` : `nom_${item.osm_id || Math.random()}`,
        lat: typeof item.lat === 'string' ? parseFloat(item.lat) : item.lat,
        lon: typeof item.lon === 'string' ? parseFloat(item.lon) : item.lon,
        class: item.class,
        tags: {
          name: item.name || item.address?.amenity || item.display_name?.split(',')[0],
          'name:en': item.namedetails?.['name:en'] || item.name,
          'name:ar': item.namedetails?.['name:ar'],
          'name:ur': item.namedetails?.['name:ur'],
          'addr:street': item.address?.road || item.address?.neighbourhood,
          'addr:city': item.address?.city || item.address?.town || item.address?.village || item.address?.county,
          'addr:suburb': item.address?.suburb || item.address?.quarter,
          'addr:postcode': item.address?.postcode,
          amenity: item.address?.amenity,
          wheelchair: item.extratags?.wheelchair,
          female: item.extratags?.female || item.extratags?.['female:prayer_room'],
          parking: item.extratags?.parking,
          wudu: item.extratags?.wudu,
          jummah: item.extratags?.jummah,
          religion: item.extratags?.religion,
        },
      });
    }
  }

  // Also try Overpass API with a short timeout as an enhancement if available
  try {
    const radiusMeters = Math.round(radiusKm * 1000);
    const overpassQuery = `
      [out:json][timeout:4];
      (
        node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${userLat},${userLng});
        way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${userLat},${userLng});
        node["building"="mosque"](around:${radiusMeters},${userLat},${userLng});
        way["building"="mosque"](around:${radiusMeters},${userLat},${userLng});
      );
      out center 30;
    `;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const opRes = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'DhikrlyApp/2.3 (https://dhikrly.app; contact@dhikrly.app)',
        Referer: 'https://dhikrly.app',
      },
      body: new URLSearchParams({ data: overpassQuery }).toString(),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (opRes.ok) {
      const opData = await opRes.json();
      if (Array.isArray(opData.elements)) {
        for (const el of opData.elements) {
          if (isMuslimPrayerSpace(el)) {
            elements.push(el);
          }
        }
      }
    }
  } catch {
    // Overpass is optional; Nominatim provides robust data
  }

  const masjids: MasjidItem[] = [];
  const seenCoords = new Set<string>();

  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat ?? 0;
    const lng = el.lon ?? el.center?.lon ?? 0;
    if (!lat || !lng) continue;

    // Strict Muslim check safeguard
    if (!isMuslimPrayerSpace(el)) continue;

    const dist = haversineDistance(userLat, userLng, lat, lng);
    // Allow slight leeway for bounding box edge
    if (dist > radiusKm * 1.2) continue;

    // Deduplicate within ~40 meters
    const coordKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (seenCoords.has(coordKey)) continue;
    seenCoords.add(coordKey);

    const brng = calculateBearing(userLat, userLng, lat, lng);
    const cardinal = getCardinalDirection(brng);

    const facilities: string[] = ['Jumu‘ah Prayers', 'Wuḍū Area'];
    if (
      el.tags?.female === 'yes' ||
      el.tags?.['female:prayer_room'] === 'yes' ||
      el.tags?.['female:wudu'] === 'yes' ||
      el.tags?.women === 'yes'
    ) {
      facilities.push("Women's Section");
    }
    if (el.tags?.wheelchair === 'yes' || el.tags?.wheelchair === 'designated' || el.tags?.wheelchair === 'limited') {
      facilities.push('Wheelchair Accessible');
    }
    if (el.tags?.parking === 'yes' || el.tags?.amenity === 'parking') {
      facilities.push('Parking Area');
    }
    if (el.tags?.wudu === 'yes' || el.tags?.['wudu:foot_bath'] === 'yes' || el.tags?.toilets === 'yes') {
      if (!facilities.includes('Wuḍū Area')) facilities.push('Wuḍū Area');
    }

    const street = el.tags?.['addr:street'];
    const suburb = el.tags?.['addr:suburb'];
    const city = el.tags?.['addr:city'] || suburb;
    const streetAddress = street ? (suburb && suburb !== street ? `${street}, ${suburb}` : street) : suburb;
    const address = streetAddress
      ? city && city !== suburb
        ? `${streetAddress}, ${city}`
        : streetAddress
      : city || 'Masjid Premises';

    let rawName =
      el.tags?.['name:en'] ||
      el.tags?.name ||
      el.tags?.['name:ur'] ||
      el.tags?.amenity ||
      'Masjid';

    // If name is just generic "Mosque" or "Masjid", append neighborhood for clarity
    const lowerName = rawName.trim().toLowerCase();
    if (
      lowerName === 'mosque' ||
      lowerName === 'masjid' ||
      lowerName === 'place of worship' ||
      lowerName === 'place_of_worship'
    ) {
      const locParts = [street, suburb].filter(Boolean);
      const locLabel = locParts.length > 0 ? locParts.join(', ') : city;
      if (locLabel) {
        rawName = `Masjid (${locLabel})`;
      } else {
        rawName = `Masjid (${cardinal} · ${dist.toFixed(1)}km)`;
      }
    }

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${lat},${lng}&travelmode=walking`;
    const appleMapsUrl = `maps://maps.apple.com/?saddr=${userLat},${userLng}&daddr=${lat},${lng}&q=${encodeURIComponent(rawName)}&dirflg=w`;

    masjids.push({
      id: String(el.id),
      name: rawName,
      nameAr: el.tags?.['name:ar'],
      address,
      lat,
      lng,
      distance: Math.round(dist * 100) / 100,
      bearing: Math.round(brng),
      cardinal,
      facilities,
      googleMapsUrl,
      appleMapsUrl,
    });
  }

  masjids.sort((a, b) => a.distance - b.distance);

  return NextResponse.json(
    {
      source: 'openstreetmap',
      count: masjids.length,
      radiusKm,
      masjids,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  );
}
