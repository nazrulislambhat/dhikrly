import { NextResponse } from 'next/server';
import { discoverNearbyMasjids } from '@/lib/masjids/discovery';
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

  const result = await discoverNearbyMasjids({
    lat: userLat,
    lng: userLng,
    startRadiusMeters,
    minCount,
    widen,
    bypassCache,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error || 'Masjid discovery providers are unavailable',
        source: result.source,
        providerErrors: result.providerErrors,
        masjids: [],
      },
      {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  }

  return NextResponse.json(
    {
      source: result.source,
      count: result.count,
      radiusKm: result.radiusKm,
      radiusMeters: result.radiusMeters,
      masjids: result.masjids,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
      },
    },
  );
}
