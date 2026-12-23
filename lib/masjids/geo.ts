import type { OsmElement } from '@/lib/masjidFilter';

export const EARTH_RADIUS_METERS = 6_371_000;

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function isValidLatitude(lat: unknown): lat is number {
  return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lng: unknown): lng is number {
  return typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return false;
  // Reject (0, 0) Null Island sentinel coordinates
  if (lat === 0 && lng === 0) return false;
  return true;
}

/**
 * Straight-line (great-circle) Haversine distance in metres.
 * Distinct from walking or driving route distance.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  if (!isValidCoordinate(lat1, lng1) || !isValidCoordinate(lat2, lng2)) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateBearingDegrees(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = Math.PI / 180;
  const dLng = (lng2 - lng1) * toRad;
  const y = Math.sin(dLng) * Math.cos(lat2 * toRad);
  const x =
    Math.cos(lat1 * toRad) * Math.sin(lat2 * toRad) -
    Math.sin(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.cos(dLng);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

export function getCardinalDirection(angle: number): string {
  const normalized = ((angle % 360) + 360) % 360;
  return CARDINALS[Math.round(normalized / 45) % 8];
}

export interface OsmExtendedElement extends OsmElement {
  bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number };
  geometry?: { lat: number; lon: number }[];
  members?: {
    type?: string;
    ref?: number;
    role?: string;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    geometry?: { lat: number; lon: number }[];
  }[];
}

/**
 * Extracts validated (lat, lng) coordinates from OSM nodes, ways, and relations.
 */
export function extractOsmCoordinates(
  el: OsmExtendedElement,
): { lat: number; lng: number } | null {
  if (isValidCoordinate(el.lat, el.lon)) {
    return { lat: el.lat as number, lng: el.lon as number };
  }

  if (el.center && isValidCoordinate(el.center.lat, el.center.lon)) {
    return { lat: el.center.lat, lng: el.center.lon };
  }

  if (
    el.bounds &&
    isValidLatitude(el.bounds.minlat) &&
    isValidLatitude(el.bounds.maxlat) &&
    isValidLongitude(el.bounds.minlon) &&
    isValidLongitude(el.bounds.maxlon)
  ) {
    const lat = (el.bounds.minlat + el.bounds.maxlat) / 2;
    const lng = (el.bounds.minlon + el.bounds.maxlon) / 2;
    if (isValidCoordinate(lat, lng)) {
      return { lat, lng };
    }
  }

  if (Array.isArray(el.geometry) && el.geometry.length > 0) {
    const validPts = el.geometry.filter((p) => isValidCoordinate(p.lat, p.lon));
    if (validPts.length > 0) {
      const lat = validPts.reduce((acc, p) => acc + p.lat, 0) / validPts.length;
      const lng = validPts.reduce((acc, p) => acc + p.lon, 0) / validPts.length;
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }
  }

  if (Array.isArray(el.members) && el.members.length > 0) {
    const points: { lat: number; lng: number }[] = [];
    for (const member of el.members) {
      if (isValidCoordinate(member.lat, member.lon)) {
        points.push({ lat: member.lat as number, lng: member.lon as number });
      } else if (member.center && isValidCoordinate(member.center.lat, member.center.lon)) {
        points.push({ lat: member.center.lat, lng: member.center.lon });
      } else if (Array.isArray(member.geometry)) {
        for (const pt of member.geometry) {
          if (isValidCoordinate(pt.lat, pt.lon)) {
            points.push({ lat: pt.lat, lng: pt.lon });
          }
        }
      }
    }
    if (points.length > 0) {
      const lat = points.reduce((acc, p) => acc + p.lat, 0) / points.length;
      const lng = points.reduce((acc, p) => acc + p.lng, 0) / points.length;
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }
  }

  return null;
}

export function buildDirectionUrls(
  userLat: number,
  userLng: number,
  targetLat: number,
  targetLng: number,
  name: string,
) {
  return {
    googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${targetLat},${targetLng}&travelmode=walking`,
    appleMapsUrl: `maps://maps.apple.com/?saddr=${userLat},${userLng}&daddr=${targetLat},${targetLng}&q=${encodeURIComponent(name)}&dirflg=w`,
  };
}
