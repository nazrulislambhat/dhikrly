'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Car,
  Compass,
  Footprints,
  LocateFixed,
  Navigation,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  Users,
  X,
} from '@/components/icons/glyphs';
import AppShell from '@/components/AppShell';
import { Mark } from '@/components/ui/Mark';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { getDayLog, getSalahSettings, saveDayLog, saveSalahSettings } from '@/lib/salahStorage';
import { getTodayKey } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { PrayerName, SalahLocation } from '@/types/salah';
import { playCheck } from '@/lib/sounds';

const CommunityMasjidModal = dynamic(() => import('@/components/salah/CommunityMasjidModal'), {
  ssr: false,
});

interface PendingMasjid {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
  facilities: string[];
  confirmations: number;
  rejections: number;
  neededConfirmations: number;
  submittedBy?: string | null;
}

const MasjidMap = dynamic(() => import('@/components/salah/MasjidMap'), {
  ssr: false,
  loading: () => (
    <div className="h-64 sm:h-80 w-full rounded-[18px] border border-line bg-tint-soft grid place-items-center text-xs text-ink-3">
      Loading map…
    </div>
  ),
});

interface Masjid {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
  routeDistance?: number;
  walkMinutes?: number;
  distanceSource?: 'route' | 'straight_line';
  bearing: number;
  cardinal?: string;
  facilities: string[];
  googleMapsUrl?: string;
  appleMapsUrl?: string;
}

const FAVORITES_STORAGE_KEY = 'dhikrly_favorite_masjids_v1';

const PRESET_CITIES: SalahLocation[] = [
  { lat: 21.3891, lng: 39.8579, city: 'Makkah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
  { lat: 24.4672, lng: 39.6150, city: 'Madinah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
  { lat: 31.7767, lng: 35.2345, city: 'Jerusalem', country: 'Palestine', timezone: 'Asia/Jerusalem' },
  { lat: 41.0082, lng: 28.9784, city: 'Istanbul', country: 'Turkey', timezone: 'Europe/Istanbul' },
  { lat: 30.0444, lng: 31.2357, city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo' },
  { lat: 25.2048, lng: 55.2708, city: 'Dubai', country: 'UAE', timezone: 'Asia/Dubai' },
  { lat: 51.5074, lng: -0.1278, city: 'London', country: 'United Kingdom', timezone: 'Europe/London' },
  { lat: 40.7128, lng: -74.0060, city: 'New York', country: 'United States', timezone: 'America/New_York' },
  { lat: 43.6532, lng: -79.3832, city: 'Toronto', country: 'Canada', timezone: 'America/Toronto' },
  { lat: 28.6139, lng: 77.2090, city: 'Delhi', country: 'India', timezone: 'Asia/Kolkata' },
  { lat: 19.0760, lng: 72.8777, city: 'Mumbai', country: 'India', timezone: 'Asia/Kolkata' },
  { lat: 34.0837, lng: 74.7973, city: 'Srinagar', country: 'India', timezone: 'Asia/Kolkata' },
  { lat: 24.8607, lng: 67.0011, city: 'Karachi', country: 'Pakistan', timezone: 'Asia/Karachi' },
  { lat: 23.8103, lng: 90.4125, city: 'Dhaka', country: 'Bangladesh', timezone: 'Asia/Dhaka' },
  { lat: 3.1390, lng: 101.6869, city: 'Kuala Lumpur', country: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
];

const AVAILABLE_FACILITIES = [
  "Women's Section",
  'Wheelchair Accessible',
  'Parking Area',
  'Wuḍū Area',
  'Jumu‘ah Prayers',
];

const PRAYER_LIST: { id: PrayerName; label: string; labelAr: string }[] = [
  { id: 'fajr', label: 'Fajr', labelAr: 'فجر' },
  { id: 'dhuhr', label: 'Dhuhr / Jumu‘ah', labelAr: 'ظهر / جمعة' },
  { id: 'asr', label: 'Asr', labelAr: 'عصر' },
  { id: 'maghrib', label: 'Maghrib', labelAr: 'مغرب' },
  { id: 'isha', label: 'Isha', labelAr: 'عشاء' },
];

function getCurrentSuggestedPrayer(): PrayerName {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'fajr';
  if (hour >= 11 && hour < 15) return 'dhuhr';
  if (hour >= 15 && hour < 18) return 'asr';
  if (hour >= 18 && hour < 20) return 'maghrib';
  return 'isha';
}

export default function MasjidsPage() {
  const [dark, setDark] = useState<boolean>(
    () => (typeof window !== 'undefined' ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark : false),
  );

  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [isLiveGPS, setIsLiveGPS] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  /** Show only masjids within this many km; 0 shows every one found. */
  const [radiusKm, setRadiusKm] = useState<number>(0);
  /** How far the search had to go to find at least 30. */
  const [searchedKm, setSearchedKm] = useState<number | null>(null);
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [pendingMasjids, setPendingMasjids] = useState<PendingMasjid[]>([]);
  const [addMasjidOpen, setAddMasjidOpen] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewMessage, setReviewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'nearby' | 'favorites'>('all');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'distance' | 'name' | 'facilities'>('distance');
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const savedFavs = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      return savedFavs ? (JSON.parse(savedFavs) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedMasjidId, setSelectedMasjidId] = useState<string | null>(null);

  const [jamahModalMasjid, setJamahModalMasjid] = useState<Masjid | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<PrayerName>(() => getCurrentSuggestedPrayer());
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [citySearchLoading, setCitySearchLoading] = useState(false);
  const [citySearchResults, setCitySearchResults] = useState<SalahLocation[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loggedStatusToast, setLoggedStatusToast] = useState<{ text: string; masjidName: string } | null>(null);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  /** The 30 or more masjids nearest to a point, nearest first (the server widens its search until it has them). */
  const fetchNearbyMasjids = async (loc: SalahLocation, refresh = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/masjids?lat=${loc.lat}&lng=${loc.lng}&min=30${refresh ? '&refresh=1' : ''}`);
      if (!res.ok) throw new Error('the search service did not answer');
      const data = await res.json();
      const results: Masjid[] = data.masjids ?? [];
      setMasjids(results);
      setPendingMasjids(Array.isArray(data.pendingMasjids) ? data.pendingMasjids : []);
      setSearchedKm(typeof data.radiusKm === 'number' ? data.radiusKm : null);
      if (results.length === 0) {
        setError(`No masjids found within ${data.radiusKm ?? 50} km of ${loc.city || 'this spot'}. Try another city.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'unknown error';
      setError(`Could not load nearby masjids (${msg}). Check your connection and try again.`);
      setMasjids([]);
      setPendingMasjids([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewVote = async (pending: PendingMasjid, vote: 'confirm' | 'reject') => {
    setReviewingId(pending.id);
    setReviewMessage('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        window.dispatchEvent(new Event('dhikrly:open-auth'));
        return;
      }
      const res = await fetch(`/api/masjids/community/${pending.id}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          vote,
          ...(isLiveGPS && location ? { lat: location.lat, lng: location.lng } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; status?: string };
      if (!res.ok) {
        setReviewMessage(data.error || 'Could not save your vote.');
        return;
      }
      if (data.status === 'approved') {
        setReviewMessage(`${pending.name} is now confirmed and added to Dhikrly.`);
      } else if (data.status === 'rejected') {
        setReviewMessage(`${pending.name} has been removed from review.`);
      } else {
        setReviewMessage(`Thank you. Your response for ${pending.name} has been recorded.`);
      }
      if (location) {
        await fetchNearbyMasjids(location, true);
      }
    } catch {
      setReviewMessage('Could not save your vote. Check your connection.');
    } finally {
      setReviewingId(null);
    }
  };

  const fallbackToCityPreset = (geoError?: GeolocationPositionError) => {
    const saved = getSalahSettings().location;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const matchingPreset = PRESET_CITIES.find((c) => c.timezone === tz) || PRESET_CITIES[0];
    const fallbackLoc = saved || matchingPreset;

    setLocation(fallbackLoc);
    setIsLiveGPS(false);
    void fetchNearbyMasjids(fallbackLoc);

    if (geoError?.code === 1) {
      setError(
        `Location access not granted. Showing masjids near ${fallbackLoc.city}. Tap "Use exact location" to measure walking distance from your spot.`,
      );
    } else if (geoError?.code === 2) {
      setError(
        `GPS position unavailable. Showing masjids near ${fallbackLoc.city}.`,
      );
    } else if (geoError) {
      setError(
        `Location request timed out. Showing masjids near ${fallbackLoc.city}.`,
      );
    }
  };

  /** Find the person's position. `persist` also makes it the city for prayer times (only when they tap the button). */
  const detectExactLocation = (persist = true) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      fallbackToCityPreset();
      return;
    }

    setLoading(true);
    setLocatingGps(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy || 0);

        setGpsAccuracy(accuracy);
        setIsLiveGPS(true);
        setLocatingGps(false);

        const initialLoc: SalahLocation = {
          lat,
          lng,
          city: 'Your Current Spot',
          country: '',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        };

        setLocation(initialLoc);
        void fetchNearbyMasjids(initialLoc);

        try {
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
            { headers: { 'User-Agent': 'DhikrlyApp/2.3' } },
          );
          if (revRes.ok) {
            const revData = await revRes.json();
            const neighborhood =
              revData.address?.neighbourhood ||
              revData.address?.suburb ||
              revData.address?.quarter ||
              revData.address?.road;
            const city =
              revData.address?.city ||
              revData.address?.town ||
              revData.address?.village ||
              revData.address?.county;
            const country = revData.address?.country || '';

            const friendlyName = neighborhood
              ? (city && city !== neighborhood ? `${neighborhood}, ${city}` : neighborhood)
              : (city || 'Current Location');

            const refinedLoc: SalahLocation = {
              lat,
              lng,
              city: friendlyName,
              country,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            };
            setLocation(refinedLoc);
            if (persist) {
              const s = getSalahSettings();
              saveSalahSettings({ ...s, location: refinedLoc });
            }
          }
        } catch {}
      },
      (err) => {
        setLoading(false);
        setLocatingGps(false);
        setIsLiveGPS(false);
        fallbackToCityPreset(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      },
    );
  };

  // Start from where the person is. If location is blocked or slow, use their saved city.
  useEffect(() => {
    let cancelled = false;
    const startFromSaved = () => {
      const saved = getSalahSettings().location;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const initial = saved || PRESET_CITIES.find((c) => c.timezone === tz) || PRESET_CITIES[0];
      setLocation(initial);
      void fetchNearbyMasjids(initial);
    };
    const perms = typeof navigator !== 'undefined' ? navigator.permissions : undefined;
    if (!navigator.geolocation) {
      startFromSaved();
    } else if (perms?.query) {
      perms
        .query({ name: 'geolocation' as PermissionName })
        .then((p) => {
          if (cancelled) return;
          if (p.state === 'denied') startFromSaved();
          else detectExactLocation(false);
        })
        .catch(() => !cancelled && detectExactLocation(false));
    } else {
      detectExactLocation(false);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
    setFavorites(next);
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const toggleFacilityFilter = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility],
    );
  };

  const handleSelectRadarMasjid = (id: string) => {
    setSelectedMasjidId(id);
    const element = cardRefs.current[id];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleConfirmJamahLog = () => {
    if (!jamahModalMasjid) return;
    playCheck();

    const today = getTodayKey();
    const cur = getDayLog(today);
    const updated = {
      ...cur,
      prayers: {
        ...cur.prayers,
        [selectedPrayer]: 'jamah' as const,
      },
    };
    saveDayLog(updated);

    const prayerObj = PRAYER_LIST.find((p) => p.id === selectedPrayer);
    setLoggedStatusToast({
      text: `Recorded ${prayerObj?.label || selectedPrayer} in Jamā‘ah`,
      masjidName: jamahModalMasjid.name,
    });

    setJamahModalMasjid(null);
    setTimeout(() => setLoggedStatusToast(null), 4000);
  };

  const getDirectionsUrl = (m: Masjid) => {
    const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
    // Only lock origin when live GPS is active; otherwise let Maps route from the user's actual position (matching Android).
    const originParam = isLiveGPS && location ? `&origin=${location.lat},${location.lng}` : '';
    if (isIOS) {
      return isLiveGPS && location
        ? `maps://maps.apple.com/?saddr=${location.lat},${location.lng}&daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.name)}&dirflg=w`
        : `maps://maps.apple.com/?daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.name)}&dirflg=w`;
    }
    return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`;
  };

  const handleShareMasjid = async (m: Masjid) => {
    const originParam = isLiveGPS && location ? `&origin=${location.lat},${location.lng}` : '';
    const shareText = `${m.name}\n${m.address}\nDirections: https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: m.name,
          text: shareText,
          url: `https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`,
        });
        return;
      } catch {}
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {}
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citySearchQuery.trim()) return;

    setCitySearchLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(citySearchQuery)}&limit=5&addressdetails=1`,
        { headers: { 'User-Agent': 'DhikrlyApp/2.3' } },
      );
      if (res.ok) {
        const data = await res.json();
        const mapped: SalahLocation[] = (data || []).map((item: {
          lat: string;
          lon: string;
          display_name?: string;
          address?: { city?: string; town?: string; suburb?: string; country?: string };
        }) => ({
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          city: item.address?.city || item.address?.town || item.address?.suburb || item.display_name?.split(',')[0] || 'City',
          country: item.address?.country || '',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        }));
        setCitySearchResults(mapped);
      }
    } catch {} finally {
      setCitySearchLoading(false);
    }
  };

  const handleSelectCityPreset = (cityLoc: SalahLocation) => {
    setLocation(cityLoc);
    setIsLiveGPS(false);
    setCityPickerOpen(false);
    setCitySearchResults([]);
    setCitySearchQuery('');
    void fetchNearbyMasjids(cityLoc);
  };

  const filteredMasjids = useMemo(() => {
    return masjids
      .filter((m) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = m.name.toLowerCase().includes(q);
          const matchAr = m.nameAr ? m.nameAr.toLowerCase().includes(q) : false;
          const matchAddr = m.address.toLowerCase().includes(q);
          if (!matchName && !matchAr && !matchAddr) return false;
        }
        if (activeFilter === 'favorites' && !favorites.includes(m.id)) return false;
        if (activeFilter === 'nearby' && m.distance > 1.5) return false;
        if (radiusKm > 0 && m.distance > radiusKm) return false;
        if (selectedFacilities.length > 0) {
          const hasAll = selectedFacilities.every((fac) => m.facilities.includes(fac));
          if (!hasAll) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') {
          // Pin saved masjids first when sorting by distance (matching Android).
          const aFav = favorites.includes(a.id) ? 0 : 1;
          const bFav = favorites.includes(b.id) ? 0 : 1;
          if (aFav !== bFav) return aFav - bFav;
          const aDist = a.distanceSource === 'route' && typeof a.routeDistance === 'number' ? a.routeDistance : a.distance;
          const bDist = b.distanceSource === 'route' && typeof b.routeDistance === 'number' ? b.routeDistance : b.distance;
          return aDist - bDist;
        }
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'facilities') return b.facilities.length - a.facilities.length;
        return 0;
      });
  }, [masjids, searchQuery, activeFilter, selectedFacilities, sortBy, favorites, radiusKm]);

  return (
    <AppShell active="masjids" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="z-content-wrap py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-[24px] md:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
              Masjids near you
            </h1>
            <p className="mt-0.5 text-[13.5px] text-ink-2">
              Distance, facilities, and today’s jamā‘ah {location?.city ? `, ${location.city}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={() => detectExactLocation(true)}
              disabled={loading || locatingGps}
              className="z-pill z-pill-primary h-10 text-xs disabled:opacity-60"
            >
              <LocateFixed className={`h-4 w-4 ${locatingGps ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>
                {locatingGps
                  ? 'Acquiring GPS…'
                  : isLiveGPS
                    ? `Live GPS${gpsAccuracy ? ` (±${gpsAccuracy}m)` : ''}`
                    : 'Use exact location'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCityPickerOpen(true)}
              className="z-pill z-pill-ghost h-10 text-xs"
            >
              <Compass className="h-4 w-4 text-tint" aria-hidden="true" />
              <span>{location?.city || 'Choose city'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAddMasjidOpen(true)}
              className="s-btn s-btn--secondary h-10 text-xs"
            >
              Add a masjid
            </button>
          </div>
        </header>

        {/* City presets strip */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          {[
            PRESET_CITIES[0],
            PRESET_CITIES[1],
            PRESET_CITIES[9],
            PRESET_CITIES[11],
            PRESET_CITIES[10],
            PRESET_CITIES[6],
            PRESET_CITIES[7],
            PRESET_CITIES[3],
            PRESET_CITIES[5],
          ].map((c) => {
            const isCurrent = !isLiveGPS && location?.city === c.city;
            return (
              <button
                key={c.city}
                type="button"
                onClick={() => handleSelectCityPreset(c)}
                className={`z-chip shrink-0 ${isCurrent ? 'is-active' : ''}`}
              >
                {c.city}
              </button>
            );
          })}
        </div>

        {/* Jamā'ah Recorded Banner */}
        {loggedStatusToast && (
          <div className="mb-5 flex items-center justify-between rounded-[18px] border border-tint/40 bg-alt p-4 text-xs">
            <div className="flex items-center gap-3">
              <Mark state="qibla" size={20} />
              <div>
                <p className="font-semibold text-ink">{loggedStatusToast.text}</p>
                <p className="text-ink-3 mt-0.5">{loggedStatusToast.masjidName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLoggedStatusToast(null)}
              className="p-1.5 text-ink-3 hover:text-ink cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Two-column Map + List Split (matching 13-masjids mockup) */}
        <section className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.35fr] gap-4 mb-6 items-start">
          {/* Controls & List preview */}
          <div className="space-y-3 order-2 lg:order-1">
            {/* Search & Range Tile */}
            <div className="z-tile p-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mosque name or street…"
                  className="w-full rounded-[12px] border border-line bg-bg pl-10 pr-8 py-2.5 text-xs text-ink placeholder:text-ink-3 outline-none focus:border-tint"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-[12px] border border-line bg-bg p-0.5">
                  {[0, 1, 3, 5, 10].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRadiusKm(r)}
                      className={`s-opt rounded-[9px] px-2.5 py-1 text-xs font-medium ${radiusKm === r ? 'is-on' : ''}`}
                    >
                      {r === 0 ? 'All' : `${r} km`}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'distance' | 'name' | 'facilities')}
                  aria-label="Sort masjids"
                  className="rounded-[12px] border border-line bg-bg px-2.5 py-1.5 text-xs text-ink outline-none cursor-pointer"
                >
                  <option value="distance">Closest</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="facilities">Facilities</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className={`z-chip ${activeFilter === 'all' ? 'is-active' : ''}`}
                >
                  All ({masjids.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('nearby')}
                  className={`z-chip ${activeFilter === 'nearby' ? 'is-active' : ''}`}
                >
                  <Footprints className="h-3 w-3" />
                  <span>&lt;1.5 km</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('favorites')}
                  className={`z-chip ${activeFilter === 'favorites' ? 'is-active' : ''}`}
                >
                  <Star className="h-3 w-3" />
                  <span>Saved ({favorites.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-line">
                <span className="text-[11px] font-medium text-ink-3 flex items-center gap-1 mr-1">
                  <SlidersHorizontal className="h-3 w-3" /> Facilities:
                </span>
                {AVAILABLE_FACILITIES.map((facility) => {
                  const isSelected = selectedFacilities.includes(facility);
                  return (
                    <button
                      key={facility}
                      type="button"
                      onClick={() => toggleFacilityFilter(facility)}
                      className={`z-chip text-[11px] py-1 px-2.5 ${isSelected ? 'is-active' : ''}`}
                    >
                      {facility}
                    </button>
                  );
                })}
                {selectedFacilities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFacilities([])}
                    className="text-xs font-medium text-tint hover:underline ml-1 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="rounded-[18px] border border-tint/40 bg-tint-soft p-3.5 text-xs text-ink">
                {error}
              </div>
            )}

            {loading && (
              <div className="z-tile p-4 flex items-center gap-2 text-xs text-ink-2">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-tint" />
                <span>{locatingGps ? 'Finding where you are…' : 'Finding the nearest masjids…'}</span>
              </div>
            )}
          </div>

          {/* Interactive Leaflet map wearing Dhikrly's flat Swiss design */}
          <div className="order-1 lg:order-2 z-tile p-4">
            {location ? (
              <MasjidMap
                centre={{ lat: location.lat, lng: location.lng }}
                masjids={filteredMasjids.slice(0, 20)}
                selectedId={selectedMasjidId}
                exact={isLiveGPS}
                summaryText={`${filteredMasjids.length} nearest first${
                  radiusKm > 0 ? `, within ${radiusKm} km` : searchedKm ? `, searched ${searchedKm} km` : ''
                }`}
                onSelect={handleSelectRadarMasjid}
              />
            ) : (
              <div className="h-64 sm:h-80 w-full rounded-[18px] border border-line bg-tint-soft grid place-items-center text-xs text-ink-3">
                Set your location to view masjids on the map.
              </div>
            )}
          </div>
        </section>

        {/* Nearby Community Submissions Up For Review */}
        {reviewMessage && (
          <div role="status" className="mb-5 flex items-center justify-between rounded-[14px] bg-tint-soft px-4 py-3 text-xs font-medium text-ink">
            <span>{reviewMessage}</span>
            <button
              type="button"
              onClick={() => setReviewMessage('')}
              aria-label="Dismiss message"
              className="p-1 text-ink-2 hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {pendingMasjids.length > 0 && (
          <section className="mb-6 rounded-[var(--radius-card)] bg-alt p-5 space-y-3" aria-labelledby="pending-masjids-heading">
            <div>
              <h2 id="pending-masjids-heading" className="text-base font-bold text-ink">
                Help confirm nearby masjids
              </h2>
              <p className="mt-0.5 text-xs text-ink-2">
                Submitted by people in this area. Once confirmed, they show up for everyone on Dhikrly.
              </p>
            </div>
            <div className="divide-y divide-line">
              {pendingMasjids.map((pm) => {
                const distLabel = pm.distance < 1 ? `${Math.round(pm.distance * 1000)} m` : `${pm.distance.toFixed(1)} km`;
                const busy = reviewingId === pm.id;
                return (
                  <div key={pm.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{pm.name}</p>
                      {pm.nameAr && (
                        <p className="font-quran text-xs text-ink-2" dir="rtl" lang="ar">{pm.nameAr}</p>
                      )}
                      <p className="mt-0.5 text-xs text-ink-2 tabular-nums">
                        {pm.address ? `${pm.address}, ` : ''}{distLabel} straight line, {pm.confirmations} of {pm.neededConfirmations} confirmed
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewVote(pm, 'confirm')}
                        className="s-btn s-btn--primary min-h-9 h-9 px-3.5 text-xs"
                      >
                        Yes, it’s here
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReviewVote(pm, 'reject')}
                        className="s-btn s-btn--secondary min-h-9 h-9 px-3.5 text-xs bg-bg"
                      >
                        Not a masjid
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Masjids List Grid */}
        {filteredMasjids.length === 0 && !loading ? (
          <div className="z-tile mb-8 p-8 text-center">
            <div className="mx-auto mb-3 grid place-items-center">
              <Mark state="later" size={36} />
            </div>
            <h3 className="font-sans text-lg font-semibold text-ink">
              No masjids found here
            </h3>
            <p className="mt-1 text-xs text-ink-2 max-w-md mx-auto">
              Clear facility filters, expand your range, or choose another city.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {selectedFacilities.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedFacilities([])}
                  className="z-pill z-pill-ghost h-9 text-xs"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setRadiusKm(0)}
                className="z-pill z-pill-ghost h-9 text-xs"
              >
                Show all distances
              </button>
              <button
                type="button"
                onClick={() => setCityPickerOpen(true)}
                className="z-pill z-pill-primary h-9 text-xs"
              >
                Choose city
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {filteredMasjids.map((masjid, idx) => {
              const isFav = favorites.includes(masjid.id);
              const isRouted = masjid.distanceSource === 'route' && typeof masjid.routeDistance === 'number';
              const shownKm = isRouted ? (masjid.routeDistance as number) : masjid.distance;
              const walkMins = isRouted && typeof masjid.walkMinutes === 'number'
                ? masjid.walkMinutes
                : Math.max(1, Math.round((masjid.distance / 4.5) * 60));
              const driveMins = Math.max(2, Math.round((shownKm / 30) * 60));
              const isSelected = selectedMasjidId === masjid.id;

              return (
                <div
                  key={masjid.id}
                  ref={(el) => {
                    cardRefs.current[masjid.id] = el;
                  }}
                  className={`z-tile p-5 flex flex-col justify-between transition-colors ${
                    isSelected ? 'border-tint ring-2 ring-tint/20' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <Mark state="prayed" size={24} className="mt-0.5 shrink-0">
                          {idx + 1}
                        </Mark>
                        <div className="min-w-0">
                          <h3 className="font-sans text-base font-semibold text-ink break-words">
                            {masjid.name}
                          </h3>
                          {masjid.nameAr && (
                            <p className="text-xs text-tint arabic-ui mt-0.5" dir="rtl" lang="ar">
                              {masjid.nameAr}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShareMasjid(masjid)}
                          className="p-1.5 rounded-[10px] border border-line text-ink-3 hover:text-tint cursor-pointer"
                          title="Share mosque location"
                          aria-label="Share mosque"
                        >
                          {copiedId === masjid.id ? (
                            <Mark state="qibla" size={14} />
                          ) : (
                            <Share2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(masjid.id)}
                          className="p-1.5 rounded-[10px] border border-line text-ink-3 hover:text-tint cursor-pointer"
                          title={isFav ? 'Remove saved masjid' : 'Save masjid'}
                          aria-label="Save masjid"
                        >
                          <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-tint text-tint' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-ink-2 mb-3 leading-relaxed break-words">
                      {masjid.address}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mb-3 text-xs tabular-nums">
                      <span className="rounded-[10px] bg-tint-soft px-2.5 py-1 font-semibold text-tint">
                        {shownKm < 1 ? `${Math.round(shownKm * 1000)} m` : `${shownKm.toFixed(1)} km`}{' '}
                        {isRouted ? 'walk' : 'straight line'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ink-2">
                        <Navigation
                          className="h-3 w-3 text-tint shrink-0"
                          style={{ transform: `rotate(${masjid.bearing}deg)` }}
                          aria-hidden="true"
                        />
                        <span>{masjid.cardinal || 'Dir'}, {masjid.bearing}°</span>
                      </span>
                      <span className="flex items-center gap-1 text-ink-3">
                        <Footprints className="h-3 w-3 shrink-0" /> ~{walkMins}m
                      </span>
                      <span className="flex items-center gap-1 text-ink-3">
                        <Car className="h-3 w-3 shrink-0" /> ~{driveMins}m
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {masjid.facilities.map((f) => (
                        <span
                          key={f}
                          className="rounded-full bg-bg border border-line px-2.5 py-0.5 text-[11px] text-ink-2"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setJamahModalMasjid(masjid);
                        setSelectedPrayer(getCurrentSuggestedPrayer());
                      }}
                      className="z-pill z-pill-ghost flex-1 h-9 text-xs justify-center"
                    >
                      Log Jamā‘ah
                    </button>

                    <a
                      href={getDirectionsUrl(masjid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="z-pill z-pill-primary h-9 px-3.5 text-xs shrink-0 no-underline"
                    >
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Directions</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Hadith note */}
        <section className="rounded-[22px] bg-tint-soft border border-line p-5 mb-6">
          <div className="flex items-start gap-3">
            <Mark state="prayed" size={22} className="mt-0.5 shrink-0" />
            <div className="space-y-1 text-xs">
              <h4 className="font-sans text-sm font-semibold text-ink">
                Walking to the masjid
              </h4>
              <p className="text-ink-2 leading-relaxed">
                “Whoever purifies himself in his house, then walks to one of the houses of Allah to fulfill an obligation of Allah, each step erases a sin and raises him a degree.” (Ṣaḥīḥ Muslim 666)
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Jamā'ah Prayer Picker Modal */}
      {jamahModalMasjid && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jamah-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)]"
        >
          <div className="relative w-full max-w-md rounded-[22px] border border-line bg-alt p-6 shadow-dialog space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-tint">
                  <Users className="h-3.5 w-3.5" />
                  <span>Jamā‘ah prayer</span>
                </div>
                <h3 id="jamah-dialog-title" className="font-sans text-lg font-semibold text-ink mt-1">
                  {jamahModalMasjid.name}
                </h3>
                <p className="text-xs text-ink-2">
                  Which prayer did you pray in congregation?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setJamahModalMasjid(null)}
                aria-label="Close dialog"
                className="grid h-8 w-8 place-items-center rounded-full bg-bg text-ink-2 hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {PRAYER_LIST.map((p) => {
                const isSelected = selectedPrayer === p.id;
                const isCurrent = getCurrentSuggestedPrayer() === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPrayer(p.id)}
                    className={`s-opt flex w-full items-center justify-between rounded-[14px] border p-3 text-xs font-medium ${isSelected ? 'is-on' : ''}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Mark state={isSelected ? 'prayed' : 'later'} size={16} />
                      <span>{p.label}</span>
                      {isCurrent && (
                        <span className="rounded-[8px] bg-tint px-1.5 py-0.5 text-[10px] font-semibold text-on-tint">
                          Now
                        </span>
                      )}
                    </div>
                    <span className="arabic-ui text-sm text-ink-2" dir="rtl" lang="ar">
                      {p.labelAr}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setJamahModalMasjid(null)}
                className="z-pill z-pill-ghost flex-1 h-10 text-xs justify-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmJamahLog}
                className="z-pill z-pill-primary flex-1 h-10 text-xs justify-center"
              >
                Save Jamā‘ah
              </button>
            </div>
          </div>
        </div>
      )}

      {/* City Picker Modal */}
      {cityPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="city-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)]"
        >
          <div className="relative w-full max-w-lg rounded-[22px] border border-line bg-alt p-6 shadow-dialog space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="city-dialog-title" className="font-sans text-lg font-semibold text-ink">
                  Choose city
                </h3>
                <p className="text-xs text-ink-2">
                  Pick a city or search anywhere to explore nearby masjids.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                aria-label="Close dialog"
                className="grid h-8 w-8 place-items-center rounded-full bg-bg text-ink-2 hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCitySearch} className="flex gap-2">
              <input
                type="text"
                value={citySearchQuery}
                onChange={(e) => setCitySearchQuery(e.target.value)}
                placeholder="Search any city…"
                className="flex-1 rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-3 outline-none focus:border-tint"
              />
              <button
                type="submit"
                disabled={citySearchLoading}
                className="z-pill z-pill-primary h-10 px-4 text-xs shrink-0 disabled:opacity-50"
              >
                {citySearchLoading ? 'Searching…' : 'Search'}
              </button>
            </form>

            {citySearchResults.length > 0 && (
              <div className="space-y-1 border border-line rounded-[14px] p-2 max-h-40 overflow-y-auto bg-bg">
                {citySearchResults.map((res, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectCityPreset(res)}
                    className="w-full text-left rounded-[10px] p-2 text-xs font-medium text-ink hover:bg-tint-soft flex items-center justify-between cursor-pointer"
                  >
                    <span>{res.city}, {res.country}</span>
                    <span className="text-[11px] text-ink-3 tabular-nums">
                      {res.lat.toFixed(2)}°, {res.lng.toFixed(2)}°
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_CITIES.map((c) => {
                const isCurrent = location?.city === c.city;
                return (
                  <button
                    key={c.city}
                    type="button"
                    onClick={() => handleSelectCityPreset(c)}
                    className={`s-opt text-left rounded-[14px] border p-2.5 text-xs ${isCurrent ? 'is-on' : ''}`}
                  >
                    <div className="font-semibold truncate">{c.city}</div>
                    <div className="text-[11px] text-ink-3 truncate">{c.country}</div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setCityPickerOpen(false);
                  detectExactLocation();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-tint hover:underline cursor-pointer"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                <span>Use exact GPS location</span>
              </button>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                className="z-pill z-pill-ghost h-9 px-3.5 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {addMasjidOpen && (
        <CommunityMasjidModal
          initialLocation={
            location ? { lat: location.lat, lng: location.lng } : { lat: 34.0837, lng: 74.7973 }
          }
          onClose={() => setAddMasjidOpen(false)}
          onSubmitted={(msg) => {
            setReviewMessage(msg);
            if (location) void fetchNearbyMasjids(location, true);
          }}
        />
      )}
    </AppShell>
  );
}
