import { supabaseAdmin, hasSupabaseConfig } from '@/lib/supabase-admin';
import { hasStrongNonMuslimText } from './classifier';
import {
  buildDirectionUrls,
  calculateBearingDegrees,
  getCardinalDirection,
  haversineDistanceMeters,
  isValidCoordinate,
} from './geo';
import type { NormalizedMasjid, PendingCommunityMasjid } from './types';

/** Submitter counts as confirmation #1; one more nearby user promotes to approved. */
export const CONFIRMATIONS_TO_APPROVE = 2;
/** Two distinct nearby rejections mark a submission as rejected. */
export const REJECTIONS_TO_REJECT = 2;
/** Users within this straight-line radius see pending masjids up for review and can vote. */
export const REVIEW_RADIUS_METERS = 5_000;

export const ALLOWED_COMMUNITY_FACILITIES = [
  "Women's Section",
  'Wheelchair Accessible',
  'Parking Area',
  'Wuḍū Area',
  'Jumu‘ah Prayers',
] as const;

export interface CommunityMasjidRow {
  id: string;
  name: string;
  name_ar?: string | null;
  address: string;
  lat: number;
  lng: number;
  facilities: string[] | null;
  status: 'pending' | 'approved' | 'rejected';
  confirmations_count: number;
  rejections_count: number;
  submitted_by?: string | null;
  created_at?: string;
}

export interface CommunityMasjidInput {
  name: string;
  nameAr?: string;
  address?: string;
  lat: number;
  lng: number;
  facilities?: string[];
}

export type CommunityValidationResult =
  | {
      ok: true;
      data: {
        name: string;
        name_ar: string | null;
        address: string;
        lat: number;
        lng: number;
        facilities: string[];
      };
    }
  | { ok: false; error: string };

export function validateCommunityMasjidInput(raw: unknown): CommunityValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid submission payload.' };
  }
  const input = raw as Partial<CommunityMasjidInput>;
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 3 || name.length > 120) {
    return { ok: false, error: 'Masjid name must be between 3 and 120 characters.' };
  }
  if (hasStrongNonMuslimText(name)) {
    return { ok: false, error: 'Please submit a Muslim mosque, masjid, or prayer space.' };
  }

  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!isValidCoordinate(lat, lng)) {
    return { ok: false, error: 'Please provide valid map coordinates for the masjid.' };
  }

  const nameAr =
    typeof input.nameAr === 'string' && input.nameAr.trim()
      ? input.nameAr.trim().slice(0, 120)
      : null;
  const address =
    typeof input.address === 'string' ? input.address.trim().replace(/\s+/g, ' ').slice(0, 220) : '';

  const allowedSet = new Set<string>(ALLOWED_COMMUNITY_FACILITIES);
  const facilities = Array.isArray(input.facilities)
    ? Array.from(new Set(input.facilities.filter((f): f is string => typeof f === 'string' && allowedSet.has(f))))
    : [];

  return {
    ok: true,
    data: { name, name_ar: nameAr, address, lat, lng, facilities },
  };
}

export function computeCommunityStatus(
  confirmations: number,
  rejections: number,
): 'pending' | 'approved' | 'rejected' {
  if (rejections >= REJECTIONS_TO_REJECT && rejections >= confirmations) {
    return 'rejected';
  }
  if (confirmations >= CONFIRMATIONS_TO_APPROVE) {
    return 'approved';
  }
  return 'pending';
}

export function communityRowToNormalized(
  row: CommunityMasjidRow,
  userLat: number,
  userLng: number,
): NormalizedMasjid {
  const distanceMeters = haversineDistanceMeters(userLat, userLng, row.lat, row.lng);
  const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
  const bearing = Math.round(calculateBearingDegrees(userLat, userLng, row.lat, row.lng));
  const cardinal = getCardinalDirection(bearing);
  const urls = buildDirectionUrls(userLat, userLng, row.lat, row.lng, row.name);
  const id = `community:${row.id}`;

  return {
    id,
    name: row.name,
    ...(row.name_ar ? { nameAr: row.name_ar } : {}),
    address: row.address || `${distanceKm.toFixed(1)} km ${cardinal}`,
    lat: row.lat,
    lng: row.lng,
    distance: distanceKm,
    distanceMeters,
    bearing,
    cardinal,
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    googleMapsUrl: urls.googleMapsUrl,
    appleMapsUrl: urls.appleMapsUrl,
    provider: 'community',
    providerIds: [id],
    verified: true,
    isUnnamed: false,
  };
}

export function communityRowToPending(
  row: CommunityMasjidRow,
  userLat: number,
  userLng: number,
): PendingCommunityMasjid {
  const distanceMeters = haversineDistanceMeters(userLat, userLng, row.lat, row.lng);
  const distance = Math.round((distanceMeters / 1000) * 100) / 100;
  return {
    id: row.id,
    name: row.name,
    ...(row.name_ar ? { nameAr: row.name_ar } : {}),
    address: row.address || '',
    lat: row.lat,
    lng: row.lng,
    distance,
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    confirmations: row.confirmations_count ?? 1,
    rejections: row.rejections_count ?? 0,
    neededConfirmations: CONFIRMATIONS_TO_APPROVE,
    submittedBy: row.submitted_by ?? null,
  };
}

/**
 * Fetches approved (for the main list) and pending (for nearby review) community
 * masjids around (lat, lng). Fails open to empty arrays if Supabase isn't configured
 * or the migration hasn't been applied yet, so /api/masjids never breaks.
 */
export async function fetchNearbyCommunityMasjids(
  lat: number,
  lng: number,
  radiusMeters: number,
): Promise<{ approved: NormalizedMasjid[]; pending: PendingCommunityMasjid[] }> {
  if (!hasSupabaseConfig || process.env.NODE_ENV === 'test') {
    return { approved: [], pending: [] };
  }

  const queryRadiusMeters = Math.max(radiusMeters, REVIEW_RADIUS_METERS);
  const latDelta = queryRadiusMeters / 111_000;
  const lngDelta =
    queryRadiusMeters / (111_000 * Math.max(0.1, Math.abs(Math.cos((lat * Math.PI) / 180))));

  try {
    const { data, error } = await supabaseAdmin
      .from('community_masjids')
      .select('id, name, name_ar, address, lat, lng, facilities, status, confirmations_count, rejections_count, submitted_by')
      .in('status', ['approved', 'pending'])
      .gte('lat', lat - latDelta)
      .lte('lat', lat + latDelta)
      .gte('lng', lng - lngDelta)
      .lte('lng', lng + lngDelta)
      .limit(100);

    if (error || !Array.isArray(data)) {
      return { approved: [], pending: [] };
    }

    const approved: NormalizedMasjid[] = [];
    const pending: PendingCommunityMasjid[] = [];

    for (const row of data as CommunityMasjidRow[]) {
      if (!isValidCoordinate(row.lat, row.lng)) continue;
      const distM = haversineDistanceMeters(lat, lng, row.lat, row.lng);
      if (!Number.isFinite(distM)) continue;

      if (row.status === 'approved' && distM <= radiusMeters) {
        approved.push(communityRowToNormalized(row, lat, lng));
      } else if (row.status === 'pending' && distM <= REVIEW_RADIUS_METERS) {
        pending.push(communityRowToPending(row, lat, lng));
      }
    }

    pending.sort((a, b) => a.distance - b.distance);
    return { approved, pending };
  } catch {
    return { approved: [], pending: [] };
  }
}
