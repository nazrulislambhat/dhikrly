import { NextResponse } from 'next/server';
import { fetchNearbyCommunityMasjids } from '@/lib/masjids/community';
import { discoverNearbyMasjids, toUiMasjidItem } from '@/lib/masjids/discovery';
import { areSameMasjid } from '@/lib/masjids/dedupe';
import { isValidCoordinate } from '@/lib/masjids/geo';

export const runtime = 'nodejs';

/**
 * Masjids nearest to a point, nearest first.
 *
 * ?lat&lng      user coordinates (required)
 * ?min=30       widen search rings until at least `min` masjids are found
 * ?radius=2     starting/requested search radius in km
 * ?rad=2000     starting/requested search radius in metres
 * ?refresh=1    bypass the in-memory discovery cache
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const latStr = searchParams.get('lat');
  const lngStr = searchParams.get('lng');

  if (!latStr || !lngStr) {
    return NextResponse.json(
      { error: 'Coordinates (lat, lng) are required' },
      { status: 400 },
    );
  }

  const userLat = parseFloat(latStr);
  const userLng = parseFloat(lngStr);

  if (!isValidCoordinate(userLat, userLng)) {
    return NextResponse.json(
      { error: 'Invalid latitude or longitude coordinates' },
      { status: 400 },
    );
  }

  const minParam = searchParams.get('min');
  const radParam = searchParams.get('rad');
  const radiusKmParam = searchParams.get('radius');
  const refreshParam = searchParams.get('refresh');

  const hasExplicitRadius = radParam !== null || radiusKmParam !== null;
  const parsedMin = minParam !== null ? parseInt(minParam, 10) : NaN;
  const minCount = Number.isFinite(parsedMin) ? Math.min(100, Math.max(1, parsedMin)) : 30;

  let startRadiusMeters = 2_000;
  if (radParam !== null) {
    const parsedRad = parseFloat(radParam);
    if (Number.isFinite(parsedRad) && parsedRad > 0) {
      startRadiusMeters = Math.min(50_000, Math.max(500, parsedRad));
    }
  } else if (radiusKmParam !== null) {
    const parsedKm = parseFloat(radiusKmParam);
    if (Number.isFinite(parsedKm) && parsedKm > 0) {
      startRadiusMeters = Math.min(50_000, Math.max(500, parsedKm * 1000));
    }
  }

  // Widen rings automatically when `min` is requested (or no fixed radius was passed)
  const widen = minParam !== null || !hasExplicitRadius;
  const bypassCache = refreshParam === '1' || refreshParam === 'true';

  const [result, community] = await Promise.all([
    discoverNearbyMasjids({
      lat: userLat,
      lng: userLng,
      startRadiusMeters,
      minCount,
      widen,
      bypassCache,
    }),
    fetchNearbyCommunityMasjids(userLat, userLng, Math.max(startRadiusMeters, 25_000)),
  ]);

  if (!result.ok && community.approved.length === 0 && community.pending.length === 0) {
    return NextResponse.json(
      {
        error: result.error || 'Masjid discovery providers are unavailable',
        source: result.source,
        providerErrors: result.providerErrors,
        masjids: [],
        pendingMasjids: [],
      },
      {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  }

  // Merge approved community masjids (deduped against OSM/MNM) and sort nearest-first.
  const mergedMasjids = [...result.masjids];
  for (const cm of community.approved) {
    const alreadyPresent = mergedMasjids.some((existing) =>
      areSameMasjid(
        {
          ...existing,
          distanceMeters: existing.distance * 1000,
          provider: 'overpass',
          providerIds: [existing.id],
          googleMapsUrl: existing.googleMapsUrl || '',
          appleMapsUrl: existing.appleMapsUrl || '',
        },
        cm,
      ),
    );
    if (!alreadyPresent) {
      mergedMasjids.push(toUiMasjidItem(cm));
    }
  }
  mergedMasjids.sort((a, b) => {
    const aD = a.distanceSource === 'route' && typeof a.routeDistance === 'number' ? a.routeDistance : a.distance;
    const bD = b.distanceSource === 'route' && typeof b.routeDistance === 'number' ? b.routeDistance : b.distance;
    return aD - bD;
  });

  const hasCommunity = community.approved.length > 0 || community.pending.length > 0;
  return NextResponse.json(
    {
      source: result.ok ? result.source : 'community',
      count: mergedMasjids.length,
      radiusKm: result.radiusKm,
      radiusMeters: result.radiusMeters,
      masjids: mergedMasjids,
      pendingMasjids: community.pending,
    },
    {
      headers: {
        'Cache-Control': hasCommunity
          ? 'no-store'
          : 'public, s-maxage=600, stale-while-revalidate=1800',
      },
    },
  );
}
