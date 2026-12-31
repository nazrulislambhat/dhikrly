import type { NominatimItem, OsmElement } from '@/lib/masjids/classifier';

export type { NominatimItem, OsmElement };

export interface MasjidItem {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number; // straight-line distance in km
  routeDistance?: number; // walking route distance in km (when available)
  walkMinutes?: number; // walking route duration in minutes (when available)
  distanceSource?: 'route' | 'straight_line';
  bearing: number; // in degrees
  cardinal: string; // 'N', 'NE', etc.
  facilities: string[];
  googleMapsUrl: string;
  appleMapsUrl: string;
}

export type ProviderSource = 'masjidnearme' | 'overpass' | 'nominatim' | 'community';

export interface MasjidTimings {
  fajr?: string;
  zuhr?: string;
  asr?: string;
  maghrib?: string;
  isha?: string;
  jumah?: string;
}

export interface NormalizedMasjid extends MasjidItem {
  /** Exact straight-line Haversine distance in metres from query point. */
  distanceMeters: number;
  provider: ProviderSource;
  providerIds: string[];
  googlePlaceId?: string;
  timings?: MasjidTimings;
  verified?: boolean;
  /** True when the source had no custom mosque name. */
  isUnnamed?: boolean;
}

export interface ProviderFetchResult {
  ok: boolean;
  provider: ProviderSource;
  records: NormalizedMasjid[];
  error?: string;
}

export type DiscoverySourceLabel =
  | 'masjidnearme'
  | 'overpass'
  | 'masjidnearme+overpass'
  | 'nominatim'
  | 'community'
  | 'cache';

export interface PendingCommunityMasjid {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number; // straight-line km from viewer
  facilities: string[];
  confirmations: number;
  rejections: number;
  neededConfirmations: number;
  submittedBy?: string | null;
}

export interface DiscoveryResult {
  ok: boolean;
  source: DiscoverySourceLabel | 'error';
  providersUsed: ProviderSource[];
  providerErrors: string[];
  fromCache: boolean;
  count: number;
  radiusKm: number;
  radiusMeters: number;
  masjids: MasjidItem[];
  error?: string;
}

export interface MasjidNearMeRawAddress {
  description?: string;
  street?: string;
  zipcode?: string;
  country?: string;
  state?: string;
  city?: string;
  locality?: string;
  phone?: string;
  googlePlaceId?: string;
}

export interface MasjidNearMeRaw {
  _id?: string;
  masjidName?: string;
  masjidAddress?: MasjidNearMeRawAddress;
  masjidLocation?: {
    type?: string;
    coordinates?: [number, number]; // GeoJSON [lng, lat]
  };
  masjidTimings?: MasjidTimings;
  notMasjid?: boolean;
  verified?: boolean;
}
