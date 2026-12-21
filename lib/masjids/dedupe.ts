import { haversineDistanceMeters } from './geo';
import type { NormalizedMasjid } from './types';

const GENERIC_WORDS = new Set([
  'masjid',
  'mosque',
  'masjed',
  'masjidi',
  'e',
  'ul',
  'al',
  'el',
  'the',
  'jamia',
  'jama',
  'jami',
  'jamiya',
  'juma',
  'jumma',
  'jumah',
  'sunni',
  'ahle',
  'ahl',
  'hadith',
  'hadees',
  'islamic',
  'islam',
  'centre',
  'center',
  'musalla',
  'musallah',
  'mussalah',
  'prayer',
  'room',
  'hall',
  'unnamed',
]);

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`\-_/.,()]/g, ' ')
    .replace(/\bjamiya\b/g, 'jamia')
    .replace(/\bmuss?all?ah?\b/g, 'musalla')
    .replace(/\bmasjed\b/g, 'masjid')
    .replace(/\bcentre\b/g, 'center')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getDistinctiveTokens(name: string): string[] {
  const norm = normalizeText(name);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((token) => token.length > 1 && !GENERIC_WORDS.has(token));
}

function addressTokens(addr: string): Set<string> {
  const norm = normalizeText(addr);
  const stop = new Set(['km', 'road', 'rd', 'street', 'st', 'lane', 'cross', 'main', 'near', 'opp', 'india']);
  return new Set(
    norm
      .split(' ')
      .filter((t) => t.length >= 3 && !stop.has(t) && !/^\d+(\.\d+)?$/.test(t)),
  );
}

function addressesOverlapStrong(aAddr: string, bAddr: string): boolean {
  const aSet = addressTokens(aAddr);
  const bSet = addressTokens(bAddr);
  if (aSet.size === 0 || bSet.size === 0) return false;
  let shared = 0;
  for (const token of aSet) {
    if (bSet.has(token)) shared += 1;
  }
  const minSize = Math.min(aSet.size, bSet.size);
  return shared >= 2 && shared / minSize >= 0.5;
}

export function areSameMasjid(a: NormalizedMasjid, b: NormalizedMasjid): boolean {
  // 1. Exact provider ID overlap
  if (a.providerIds.some((id) => b.providerIds.includes(id))) {
    return true;
  }

  // 2. Exact Google Place ID overlap
  if (a.googlePlaceId && b.googlePlaceId && a.googlePlaceId === b.googlePlaceId) {
    return true;
  }

  const distanceM = haversineDistanceMeters(a.lat, a.lng, b.lat, b.lng);
  if (!Number.isFinite(distanceM) || distanceM > 140) {
    return false;
  }

  const normA = normalizeText(a.name);
  const normB = normalizeText(b.name);

  // 3. Exact normalized full name within 140 m
  if (normA && normA === normB && distanceM <= 140) {
    return true;
  }

  // 4. Unnamed vs named at virtually the same point (<= 30 m)
  if ((a.isUnnamed || b.isUnnamed) && distanceM <= 30) {
    return true;
  }

  const tokensA = getDistinctiveTokens(a.name);
  const tokensB = getDistinctiveTokens(b.name);

  // 5. Generic-only masjid names (e.g. "Jamia Masjid" vs "Sunni Jamia Masjid") within 65 m
  if (tokensA.length === 0 && tokensB.length === 0 && distanceM <= 65) {
    return true;
  }

  // If both have distinct non-generic name tokens, never merge unless tokens actually match
  if (tokensA.length > 0 && tokensB.length > 0) {
    const setB = new Set(tokensB);
    const shared = tokensA.filter((t) => setB.has(t));
    if (shared.length === 0) {
      // Different distinct names — do NOT merge even if close together!
      return false;
    }
    const maxLen = Math.max(tokensA.length, tokensB.length);
    const similarity = shared.length / maxLen;
    if (similarity >= 0.6 && distanceM <= 120) {
      return true;
    }
    if (shared.length >= 1 && distanceM <= 60 && addressesOverlapStrong(a.address, b.address)) {
      return true;
    }
  }

  // 6. One has generic/short name and same address within 45 m
  if (distanceM <= 45 && addressesOverlapStrong(a.address, b.address)) {
    return true;
  }

  return false;
}

function chooseRicherAddress(a: string, b: string): string {
  const isFallbackDist = (s: string) => /^\d+(\.\d+)?\s*km\s+[NESW]+$/i.test(s.trim());
  const aFallback = isFallbackDist(a);
  const bFallback = isFallbackDist(b);
  if (aFallback && !bFallback) return b;
  if (bFallback && !aFallback) return a;
  return b.length > a.length ? b : a;
}

function pickScore(m: NormalizedMasjid): number {
  let score = 0;
  if (!m.isUnnamed) score += 100;
  if (m.verified) score += 50;
  if (m.provider === 'masjidnearme') score += 20;
  if (m.timings) score += 10;
  score += m.facilities.length * 3;
  score += Math.min(20, m.address.length / 4);
  return score;
}

export function mergeMasjidPair(a: NormalizedMasjid, b: NormalizedMasjid): NormalizedMasjid {
  const primary = pickScore(b) > pickScore(a) ? b : a;
  const secondary = primary === a ? b : a;

  const mergedProviderIds = Array.from(new Set([...a.providerIds, ...b.providerIds]));
  const mergedFacilities = Array.from(new Set([...a.facilities, ...b.facilities]));
  const chosenName = !primary.isUnnamed ? primary.name : secondary.name;

  // Keep closest distanceMeters between merged entries (usually primary)
  const closer = a.distanceMeters <= b.distanceMeters ? a : b;

  return {
    ...primary,
    id: primary.id,
    name: chosenName,
    nameAr: primary.nameAr || secondary.nameAr,
    address: chooseRicherAddress(primary.address, secondary.address),
    lat: primary.lat,
    lng: primary.lng,
    distance: closer.distance,
    distanceMeters: closer.distanceMeters,
    bearing: closer.bearing,
    cardinal: closer.cardinal,
    facilities: mergedFacilities,
    googleMapsUrl: primary.googleMapsUrl,
    appleMapsUrl: primary.appleMapsUrl,
    providerIds: mergedProviderIds,
    googlePlaceId: primary.googlePlaceId || secondary.googlePlaceId,
    timings: primary.timings || secondary.timings,
    verified: Boolean(a.verified || b.verified),
    isUnnamed: primary.isUnnamed && secondary.isUnnamed,
  };
}

/**
 * Deduplicates normalized masjid records while preserving distinct nearby mosques
 * and merging metadata + provider IDs when records refer to the same mosque.
 */
export function deduplicateMasjids(records: NormalizedMasjid[]): NormalizedMasjid[] {
  const out: NormalizedMasjid[] = [];

  for (const candidate of records) {
    const existingIdx = out.findIndex((existing) => areSameMasjid(existing, candidate));
    if (existingIdx >= 0) {
      out[existingIdx] = mergeMasjidPair(out[existingIdx], candidate);
    } else {
      out.push(candidate);
    }
  }

  return out;
}
