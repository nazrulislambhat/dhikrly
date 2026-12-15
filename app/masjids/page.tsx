'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Check,
  Compass,
  Footprints,
  Landmark,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  Users,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { getDayLog, getSalahSettings, saveDayLog, saveSalahSettings } from '@/lib/salahStorage';
import { getTodayKey } from '@/lib/dates';
import type { PrayerName, SalahLocation } from '@/types/salah';
import { playCheck } from '@/lib/sounds';

interface Masjid {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number; // km
  bearing: number; // deg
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
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  const [location, setLocation] = useState<SalahLocation | null>(null);
  const [isLiveGPS, setIsLiveGPS] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'nearby' | 'favorites'>('all');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'distance' | 'name' | 'facilities'>('distance');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedMasjidId, setSelectedMasjidId] = useState<string | null>(null);

  // Modals & toasts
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
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    try {
      const savedFavs = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        queueMicrotask(() => setFavorites(parsed));
      }
    } catch {
      // Ignore
    }
  }, [dark]);

  // Fallback to city preset or saved Salah city when live GPS is not granted
  const fallbackToCityPreset = (geoError?: GeolocationPositionError) => {
    const saved = getSalahSettings().location;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const matchingPreset = PRESET_CITIES.find((c) => c.timezone === tz) || PRESET_CITIES[0];
    const fallbackLoc = saved || matchingPreset;

    setLocation(fallbackLoc);
    setIsLiveGPS(false);
    fetchNearbyMasjids(fallbackLoc, radiusKm);

    if (geoError?.code === 1) {
      setError(
        `Location permission was not granted. Showing approximate mosques near ${fallbackLoc.city} city center. For exact walking distances from where you are standing right now, tap "Use My Exact Location (GPS)" and allow location access.`,
      );
    } else if (geoError?.code === 2) {
      setError(
        `Device GPS position unavailable. Showing mosques near ${fallbackLoc.city} city center. Tap "Use My Exact Location (GPS)" to retry.`,
      );
    } else {
      setError(
        `GPS request timed out. Showing mosques near ${fallbackLoc.city} city center. Tap "Use My Exact Location (GPS)" to get exact walking distances.`,
      );
    }
  };

  // Request browser GPS with highest accuracy and zero cache
  const detectExactLocation = () => {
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

        // Fetch masjids immediately with the exact live GPS coordinates!
        fetchNearbyMasjids(initialLoc, radiusKm);

        // Reverse-geocode in the background to get exact local neighborhood (zoom=16)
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
            const s = getSalahSettings();
            saveSalahSettings({ ...s, location: refinedLoc });
          }
        } catch {
          // Ignore reverse geocode failures
        }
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
        maximumAge: 0, // Force fresh live GPS fix from device hardware
      },
    );
  };

  const fetchNearbyMasjids = async (loc: SalahLocation, radius: number) => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/masjids?lat=${loc.lat}&lng=${loc.lng}&radius=${radius}`);
      if (!res.ok) {
        throw new Error('Failed to fetch masjids');
      }

      const data = await res.json();
      const results: Masjid[] = data.masjids ?? [];

      // If 0 found and radius was small, auto-expand to 10km
      if (results.length === 0 && radius < 10) {
        try {
          const expRes = await fetch(`/api/masjids?lat=${loc.lat}&lng=${loc.lng}&radius=10`);
          if (expRes.ok) {
            const expData = await expRes.json();
            if (Array.isArray(expData.masjids) && expData.masjids.length > 0) {
              setRadiusKm(10);
              setMasjids(expData.masjids);
              return;
            }
          }
        } catch {
          // Fall back to original results
        }
      }

      setMasjids(results);
      if (results.length === 0) {
        setError(`No registered masjids found within ${radius}km of ${loc.city || 'your area'}. Try expanding the search radius to 10km or 25km.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error fetching masjids';
      setError(`Could not retrieve nearby masjids (${msg}). Tap "Use My Exact Location (GPS)" to retry.`);
      setMasjids([]);
    } finally {
      setLoading(false);
    }
  };

  // Mount: ALWAYS acquire user's live device GPS on mount
  useEffect(() => {
    detectExactLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When radius changes, re-fetch with current location
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (location && location.lat && location.lng) {
      fetchNearbyMasjids(location, radiusKm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radiusKm]);

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
    setFavorites(next);
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const toggleFacilityFilter = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility]
    );
  };

  const handleSelectRadarMasjid = (id: string) => {
    setSelectedMasjidId(id);
    const element = cardRefs.current[id];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Log specific Jamā'ah prayer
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
      text: `Successfully logged ${prayerObj?.label || selectedPrayer} in Jamā‘ah (+27x Reward)!`,
      masjidName: jamahModalMasjid.name,
    });

    setJamahModalMasjid(null);
    setTimeout(() => setLoggedStatusToast(null), 4000);
  };

  const openNavigation = (m: Masjid) => {
    const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
    const originParam = location ? `&origin=${location.lat},${location.lng}` : '';
    if (isIOS) {
      const appleUrl = location
        ? `maps://maps.apple.com/?saddr=${location.lat},${location.lng}&daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.name)}&dirflg=w`
        : (m.appleMapsUrl || `maps://maps.apple.com/?q=${encodeURIComponent(m.name)}&ll=${m.lat},${m.lng}`);
      window.open(appleUrl, '_blank');
    } else {
      const googleUrl = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`;
      window.open(googleUrl, '_blank');
    }
  };

  const handleShareMasjid = async (m: Masjid) => {
    const originParam = location ? `&origin=${location.lat},${location.lng}` : '';
    const shareText = `🕌 ${m.name}\n📍 ${m.address}\n🗺️ Directions: https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: m.name,
          text: shareText,
          url: `https://www.google.com/maps/dir/?api=1${originParam}&destination=${m.lat},${m.lng}&travelmode=walking`,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  // City search geocode
  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citySearchQuery.trim()) return;

    setCitySearchLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(citySearchQuery)}&limit=5&addressdetails=1`,
        { headers: { 'User-Agent': 'DhikrlyApp/2.3' } }
      );
      if (res.ok) {
        const data = await res.json();
        const mapped: SalahLocation[] = (data || []).map((item: any) => ({
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          city: item.address?.city || item.address?.town || item.address?.suburb || item.display_name?.split(',')[0],
          country: item.address?.country || '',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        }));
        setCitySearchResults(mapped);
      }
    } catch {
      // Ignore
    } finally {
      setCitySearchLoading(false);
    }
  };

  const handleSelectCityPreset = (cityLoc: SalahLocation) => {
    setLocation(cityLoc);
    setIsLiveGPS(false);
    setCityPickerOpen(false);
    setCitySearchResults([]);
    setCitySearchQuery('');
    fetchNearbyMasjids(cityLoc, radiusKm);
  };

  // Filter & Sort
  const filteredMasjids = useMemo(() => {
    return masjids
      .filter((m) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = m.name.toLowerCase().includes(q);
          const matchAr = m.nameAr ? m.nameAr.toLowerCase().includes(q) : false;
          const matchAddr = m.address.toLowerCase().includes(q);
          if (!matchName && !matchAr && !matchAddr) return false;
        }

        // Category filter
        if (activeFilter === 'favorites' && !favorites.includes(m.id)) return false;
        if (activeFilter === 'nearby' && m.distance > 1.5) return false;

        // Facilities filter
        if (selectedFacilities.length > 0) {
          const hasAllFacilities = selectedFacilities.every((fac) =>
            m.facilities.includes(fac)
          );
          if (!hasAllFacilities) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return a.distance - b.distance;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'facilities') return b.facilities.length - a.facilities.length;
        return 0;
      });
  }, [masjids, searchQuery, activeFilter, selectedFacilities, sortBy, favorites]);

  // Selected masjid details on radar
  const selectedRadarMasjid = useMemo(() => {
    return masjids.find((m) => m.id === selectedMasjidId) || null;
  }, [masjids, selectedMasjidId]);

  const cardClass = 'pk-frame';

  return (
    <AppShell active="masjids" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>Community Mosque Finder</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl text-ink">
              Nearby Masjids
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ink-2 max-w-xl">
              Locate nearby houses of Allah, calculate walking and driving distances, view facilities, and join congregation (Jamā‘ah).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={detectExactLocation}
              disabled={loading || locatingGps}
              className="pk-btn pk-btn--primary disabled:opacity-60"
            >
              <LocateFixed className={`h-4 w-4 ${locatingGps ? 'animate-spin' : ''}`} />
              <span>
                {locatingGps
                  ? 'Acquiring Exact GPS…'
                  : isLiveGPS
                  ? 'Live GPS Active'
                  : 'Use My Exact Location (GPS)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCityPickerOpen(true)}
              className="pk-btn pk-btn--outline"
            >
              <Compass className="h-4 w-4 text-lapis" />
              <span>{location?.city ? `${location.city}` : 'Change City'}</span>
            </button>
          </div>
        </header>

        {/* Quick City Presets Strip */}
        <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1.5 max-w-full text-xs">
          <button
            type="button"
            onClick={detectExactLocation}
            className={`min-h-9 border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 cursor-pointer ${
              isLiveGPS
                ? 'border-lapis bg-lapis text-bg-raised'
                : 'bg-bg-raised border-line text-lapis hover:border-line-strong'
            }`}
          >
            <LocateFixed className="h-3 w-3" />
            <span>My Live GPS</span>
          </button>

          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 shrink-0 mx-1 flex items-center gap-1">
            <Compass className="h-3 w-3" /> Cities:
          </span>
          {[
            PRESET_CITIES[0], // Makkah
            PRESET_CITIES[1], // Madinah
            PRESET_CITIES[9], // Delhi
            PRESET_CITIES[11], // Srinagar
            PRESET_CITIES[10], // Mumbai
            PRESET_CITIES[6], // London
            PRESET_CITIES[7], // New York
            PRESET_CITIES[3], // Istanbul
            PRESET_CITIES[5], // Dubai
          ].map((c) => {
            const isCurrent = !isLiveGPS && location?.city === c.city;
            return (
              <button
                key={c.city}
                type="button"
                onClick={() => handleSelectCityPreset(c)}
                className={`min-h-9 border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-carnelian bg-carnelian text-bg-raised'
                    : 'bg-bg-raised border-line text-ink-2 hover:text-ink hover:border-line-strong'
                }`}
              >
                {c.city}
              </button>
            );
          })}
        </div>

        {/* Live GPS Status / Approximate Fallback Notice */}
        {locatingGps && (
          <div className="mb-6 flex items-center gap-3 border border-lapis bg-bg-raised p-4 text-xs font-medium text-ink">
            <RefreshCw className="h-4 w-4 animate-spin text-lapis shrink-0" />
            <span>Acquiring high-accuracy live GPS coordinates from your device to find nearby mosques...</span>
          </div>
        )}

        {!isLiveGPS && !locatingGps && location && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-jasper bg-bg-raised p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <LocateFixed className="h-4 w-4 text-jasper shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-ink">
                  Showing mosques near approximate city center ({location.city})
                </p>
                <p className="text-ink-2 mt-0.5 text-[11px]">
                  For genuine walking &amp; driving distances directly from where you are standing right now, enable live device GPS.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={detectExactLocation}
              disabled={loading}
              className="pk-btn pk-btn--outline shrink-0"
            >
              <LocateFixed className="h-3.5 w-3.5 text-jasper" />
              <span>Use My Exact Location (GPS)</span>
            </button>
          </div>
        )}

        {/* Jamā'ah Logged Toast Banner */}
        {loggedStatusToast && (
          <div className="mb-6 flex items-center justify-between border border-malachite bg-bg-raised p-4 text-xs font-medium text-ink">
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center bg-malachite text-bg-raised">
                <Check className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium text-ink">{loggedStatusToast.text}</p>
                <p className="text-[11px] text-ink-2">At {loggedStatusToast.masjidName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLoggedStatusToast(null)}
              className="min-h-10 min-w-10 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Spatial Radar & Search Controls Section */}
        <section className={`${cardClass} mb-6 p-4 sm:p-6 relative overflow-hidden`}>
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            {/* Visual Spatial Radar */}
            <div className="relative flex flex-col items-center shrink-0">
              <div className="relative grid h-52 w-52 sm:h-56 sm:w-56 place-items-center rounded-full border border-line-strong bg-bg-sunken overflow-hidden">
                {/* Radar Sweep Animated Beam */}
                <div
                  className="absolute inset-0 pointer-events-none animate-radar-sweep"
                  style={{
                    background:
                      'conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(47, 90, 140, 0.16) 45deg, transparent 50deg)',
                  }}
                />

                {/* Cardinal Heading Markers on Rim */}
                <span className="absolute top-1.5 left-1/2 -translate-x-1/2 font-mono text-[10px] font-medium text-carnelian">
                  N
                </span>
                <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 font-mono text-[10px] text-ink-3">
                  S
                </span>
                <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-ink-3">
                  E
                </span>
                <span className="absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-ink-3">
                  W
                </span>

                {/* Concentric distance rings */}
                <div className="absolute h-40 w-40 sm:h-44 sm:w-44 rounded-full border border-dashed border-line-strong" />
                <div className="absolute h-26 w-26 sm:h-28 sm:w-28 rounded-full border border-line" />
                <div className="absolute h-14 w-14 rounded-full border border-line" />

                {/* User Center Pin */}
                <div className="relative z-10 grid h-8 w-8 place-items-center rounded-full bg-lapis text-bg-raised">
                  <MapPin className="h-4 w-4" />
                </div>

                {/* Nearby Masjid Pins on Radar */}
                {masjids.slice(0, 15).map((m) => {
                  const rad = ((m.bearing - 90) * Math.PI) / 180;
                  const distRatio = Math.min(1, m.distance / radiusKm);
                  const maxRadiusPx = 90;
                  const r = distRatio * maxRadiusPx;
                  const centerOffset = 104; // half of 52 (approx 208px)
                  const x = centerOffset + r * Math.cos(rad);
                  const y = centerOffset + r * Math.sin(rad);

                  const isSelected = selectedMasjidId === m.id;

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectRadarMasjid(m.id)}
                      style={{ left: `${x}px`, top: `${y}px` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform cursor-pointer ${
                        isSelected
                          ? 'h-5 w-5 bg-carnelian ring-2 ring-carnelian/40 z-30 scale-125'
                          : 'h-3.5 w-3.5 bg-malachite z-20 hover:scale-150 hover:bg-carnelian'
                      }`}
                      title={`${m.name} (${m.distance} km · ${m.cardinal || ''})`}
                    />
                  );
                })}
              </div>

              {/* Radar Legend and Tooltip */}
              <div className="text-center mt-2 space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                  Live Compass Radar · {radiusKm}km Radius ({masjids.length} plotted)
                </span>

                {selectedRadarMasjid && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 border border-carnelian bg-bg-sunken text-xs text-ink">
                    <span className="truncate max-w-[150px] font-medium">{selectedRadarMasjid.name}</span>
                    <span className="text-lapis font-mono">
                      {selectedRadarMasjid.distance}km
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectRadarMasjid(selectedRadarMasjid.id)}
                      className="text-carnelian underline text-[11px] cursor-pointer"
                    >
                      Jump to card
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Controls, Radius, Search & Advanced Filters */}
            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search input with Clear button */}
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by mosque name, Arabic name, or street…"
                    className="pk-field__input w-full pl-10 pr-9 text-xs text-ink"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Radius Selector */}
                <div className="flex items-center gap-1 border border-line bg-bg-sunken p-1 shrink-0">
                  <span className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.1em] px-2 hidden sm:inline">
                    Range
                  </span>
                  {[1, 3, 5, 10, 25].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRadiusKm(r)}
                      className={`min-h-9 px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                        radiusKm === r
                          ? 'bg-lapis text-bg-raised'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {r}km
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter Pills & Sort Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-line">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className={`min-h-10 border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeFilter === 'all'
                        ? 'border-carnelian bg-carnelian text-bg-raised'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    All Masjids ({masjids.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('nearby')}
                    className={`min-h-10 border px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                      activeFilter === 'nearby'
                        ? 'border-carnelian bg-carnelian text-bg-raised'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    <span>Walking (&lt;1.5km)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('favorites')}
                    className={`min-h-10 border px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                      activeFilter === 'favorites'
                        ? 'border-jasper bg-jasper text-bg-raised'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${activeFilter === 'favorites' ? 'fill-current' : 'text-jasper'}`} />
                    <span>Starred ({favorites.length})</span>
                  </button>
                </div>

                {/* Sort selector */}
                <div className="flex items-center gap-1.5 text-xs text-ink-2 ml-auto">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Sort</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'distance' | 'name' | 'facilities')}
                    className="pk-field__input min-h-10 px-2.5 py-1 text-xs text-ink cursor-pointer"
                  >
                    <option value="distance">Distance (Closest)</option>
                    <option value="name">Name (A → Z)</option>
                    <option value="facilities">Most Facilities</option>
                  </select>
                </div>
              </div>

              {/* Multi-Select Facility Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 flex items-center gap-1 mr-1">
                  <SlidersHorizontal className="h-3 w-3" /> Facilities
                </span>
                {AVAILABLE_FACILITIES.map((facility) => {
                  const isSelected = selectedFacilities.includes(facility);
                  return (
                    <button
                      key={facility}
                      type="button"
                      onClick={() => toggleFacilityFilter(facility)}
                      className={`min-h-9 border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-lapis bg-lapis text-bg-raised'
                          : 'border-line bg-bg-sunken text-ink-2 hover:text-ink hover:border-line-strong'
                      }`}
                    >
                      {isSelected ? `✓ ${facility}` : `+ ${facility}`}
                    </button>
                  );
                })}

                {selectedFacilities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFacilities([])}
                    className="text-xs text-carnelian font-medium hover:underline ml-1 cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}

                {loading && (
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-lapis font-medium">
                    <RefreshCw className="h-3 w-3 animate-spin" /> Fetching mosques…
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 border border-jasper bg-bg-raised p-4 text-xs font-medium text-jasper">
            {error}
          </div>
        )}

        {/* Results Count Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
          <span>
            Showing <strong className="text-ink">{filteredMasjids.length}</strong> of{' '}
            {masjids.length} masjids within {radiusKm}km
          </span>
          {location && (
            <div className="flex items-center gap-2">
              {isLiveGPS ? (
                <span className="pk-badge pk-badge--malachite">
                  <span className="h-2 w-2 rounded-full bg-malachite" />
                  <span>Exact Live Spot: <strong>{location.city}</strong></span>
                  {gpsAccuracy ? <span className="opacity-75">(±{gpsAccuracy}m)</span> : null}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={detectExactLocation}
                  className="pk-badge border-jasper text-jasper cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Approximate: <strong>{location.city}</strong> · Tap for Exact Live GPS</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Masjids Cards Grid */}
        {filteredMasjids.length === 0 && !loading ? (
          <div className={`${cardClass} mb-8 p-8 text-center`}>
            <div className="mx-auto grid h-14 w-14 place-items-center border border-line bg-bg-sunken text-lapis mb-3">
              <Landmark className="h-7 w-7" />
            </div>
            <h3 className="font-display text-xl font-semibold text-ink">
              No masjids matching your criteria
            </h3>
            <p className="mt-1 text-xs text-ink-2 max-w-md mx-auto">
              Try clearing facility filters, expanding search radius to 10km or 25km, or switching your city.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {selectedFacilities.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedFacilities([])}
                  className="pk-btn pk-btn--outline"
                >
                  Clear Facility Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setRadiusKm(10)}
                className="pk-btn pk-btn--outline"
              >
                Expand to 10 km
              </button>
              <button
                type="button"
                onClick={() => setRadiusKm(25)}
                className="pk-btn pk-btn--outline"
              >
                Expand to 25 km
              </button>
              <button
                type="button"
                onClick={() => setCityPickerOpen(true)}
                className="pk-btn pk-btn--primary"
              >
                Choose Another City
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {filteredMasjids.map((masjid) => {
              const isFav = favorites.includes(masjid.id);
              const walkMins = Math.round((masjid.distance / 4.5) * 60);
              const driveMins = Math.max(2, Math.round((masjid.distance / 30) * 60));
              const isSelected = selectedMasjidId === masjid.id;

              return (
                <div
                  key={masjid.id}
                  ref={(el) => {
                    cardRefs.current[masjid.id] = el;
                  }}
                  className={`${cardClass} p-5 flex flex-col justify-between transition-colors ${
                    isSelected ? 'border-carnelian bg-bg-sunken' : 'hover:border-line-strong'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-semibold text-ink break-words">
                          {masjid.name}
                        </h3>
                        {masjid.nameAr && (
                          <p
                            className="text-sm text-lapis font-arabic mt-0.5"
                            dir="rtl"
                            lang="ar"
                          >
                            {masjid.nameAr}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShareMasjid(masjid)}
                          className="min-h-10 min-w-10 grid place-items-center border border-line bg-bg-sunken text-ink-3 hover:text-lapis transition-colors cursor-pointer"
                          title="Share mosque location"
                          aria-label="Share mosque"
                        >
                          {copiedId === masjid.id ? (
                            <Check className="h-4 w-4 text-malachite" />
                          ) : (
                            <Share2 className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(masjid.id)}
                          className="min-h-10 min-w-10 grid place-items-center border border-line bg-bg-sunken text-ink-3 hover:text-jasper transition-colors cursor-pointer"
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          aria-label="Star favorite"
                        >
                          <Star className={`h-4 w-4 ${isFav ? 'fill-jasper text-jasper' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-ink-2 mb-3 leading-relaxed break-words">
                      {masjid.address}
                    </p>

                    {/* Travel Distance & Directional Heading */}
                    <div className="flex flex-wrap items-center gap-2 mb-3.5">
                      <span className="pk-badge pk-badge--lapis">
                        {masjid.distance} km
                      </span>

                      <span
                        className="inline-flex items-center gap-1.5 border border-line bg-bg-sunken px-2 py-0.5 font-mono text-[10px] font-medium text-ink"
                        title={`Heading: ${masjid.cardinal || ''} (${masjid.bearing}° from your location)`}
                      >
                        <Navigation
                          className="h-3 w-3 text-lapis shrink-0"
                          style={{ transform: `rotate(${masjid.bearing}deg)` }}
                        />
                        <span>{masjid.cardinal || 'Dir'} · {masjid.bearing}°</span>
                      </span>

                      <span className="flex items-center gap-1 text-[11px] text-ink-3">
                        <Footprints className="h-3 w-3 shrink-0" /> ~{walkMins}m
                      </span>

                      <span className="flex items-center gap-1 text-[11px] text-ink-3">
                        <Car className="h-3 w-3 shrink-0" /> ~{driveMins}m
                      </span>
                    </div>

                    {/* Facilities Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {masjid.facilities.map((f) => (
                        <span
                          key={f}
                          className="pk-badge"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setJamahModalMasjid(masjid);
                        setSelectedPrayer(getCurrentSuggestedPrayer());
                      }}
                      className="pk-btn pk-btn--outline flex-1 justify-center"
                    >
                      Log Jamā‘ah Here
                    </button>

                    <button
                      type="button"
                      onClick={() => openNavigation(masjid)}
                      className="pk-btn pk-btn--primary shrink-0"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Directions</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Community & Virtue Note */}
        <section className="pk-frame bg-bg-sunken p-4 sm:p-6 mb-8">
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center bg-malachite text-bg-raised">
              <Users className="h-5 w-5" />
            </span>
            <div className="space-y-1 text-xs">
              <h4 className="font-display text-base font-semibold text-ink">
                The Virtue of Walking to the Masjid &amp; Jamā‘ah
              </h4>
              <p className="text-ink-2 leading-relaxed">
                The Prophet ﷺ said: <em>&ldquo;Whoever purifies himself in his house, then walks to one of the houses of Allah to fulfill one of the obligations of Allah, for every step he takes one sin is wiped away and by the other his status is raised.&rdquo;</em> (Ṣaḥīḥ Muslim 666).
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto bg-black/60"
        >
          <div className="pk-frame pk-frame--raised shadow-overlay relative w-full max-w-md p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="pk-badge pk-badge--lapis">
                  <Users className="h-3 w-3" /> Jamā‘ah Prayer Log
                </span>
                <h3 id="jamah-dialog-title" className="font-display text-lg font-semibold text-ink mt-2">
                  Log Congregation at {jamahModalMasjid.name}
                </h3>
                <p className="text-xs text-ink-2">
                  Which Farḍ prayer did you perform together in congregation?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setJamahModalMasjid(null)}
                aria-label="Close dialog"
                className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
              >
                <CloseOutlineIcon className="h-4 w-4" />
              </button>
            </div>

            {/* Prayer Selection Grid */}
            <div className="grid grid-cols-1 gap-2 pt-1">
              {PRAYER_LIST.map((p) => {
                const isSelected = selectedPrayer === p.id;
                const isCurrent = getCurrentSuggestedPrayer() === p.id;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPrayer(p.id)}
                    className={`flex min-h-11 items-center justify-between border p-3 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-lapis bg-bg-sunken text-ink'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{p.label}</span>
                      {isCurrent && (
                        <span className="pk-badge pk-badge--carnelian">
                          Current Prayer
                        </span>
                      )}
                    </div>
                    <span className="font-arabic text-base text-lapis" dir="rtl" lang="ar">
                      {p.labelAr}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Hadith motivation quote */}
            <div className="border border-line bg-bg-sunken p-3 text-xs text-ink-2">
              <p className="leading-snug">
                <strong>27× Multiplier:</strong> Prayer in congregation is 27 times more rewarding than prayer alone. (Ṣaḥīḥ al-Bukhārī).
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setJamahModalMasjid(null)}
                className="pk-btn pk-btn--outline flex-1 justify-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmJamahLog}
                className="pk-btn pk-btn--primary flex-1 justify-center"
              >
                Save Jamā‘ah (+27×)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* City / Location Picker Modal */}
      {cityPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="city-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto bg-black/60"
        >
          <div className="pk-frame pk-frame--raised shadow-overlay relative w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="pk-badge pk-badge--lapis">
                  <Compass className="h-3 w-3" /> Location Switcher
                </span>
                <h3 id="city-dialog-title" className="font-display text-lg font-semibold text-ink mt-2">
                  Change Mosque Location
                </h3>
                <p className="text-xs text-ink-2">
                  Pick a popular city or type any town worldwide to explore nearby masjids.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                aria-label="Close dialog"
                className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
              >
                <CloseOutlineIcon className="h-4 w-4" />
              </button>
            </div>

            {/* City search input */}
            <form onSubmit={handleCitySearch} className="flex gap-2">
              <input
                type="text"
                value={citySearchQuery}
                onChange={(e) => setCitySearchQuery(e.target.value)}
                placeholder="Search any city (e.g. Manchester, Istanbul, Houston)…"
                className="pk-field__input flex-1 text-xs text-ink"
              />
              <button
                type="submit"
                disabled={citySearchLoading}
                className="pk-btn pk-btn--primary shrink-0 disabled:opacity-50"
              >
                {citySearchLoading ? 'Searching…' : 'Search'}
              </button>
            </form>

            {/* Geocode search results */}
            {citySearchResults.length > 0 && (
              <div className="space-y-1 border border-line bg-bg-sunken p-2 max-h-40 overflow-y-auto">
                <p className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.1em] px-2 mb-1">Search Results</p>
                {citySearchResults.map((res, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectCityPreset(res)}
                    className="w-full text-left p-2 text-xs font-medium hover:bg-bg-raised flex items-center justify-between cursor-pointer"
                  >
                    <span>{res.city}, {res.country}</span>
                    <span className="text-[10px] text-ink-3 font-mono">{res.lat.toFixed(2)}°, {res.lng.toFixed(2)}°</span>
                  </button>
                ))}
              </div>
            )}

            {/* Preset Global Cities */}
            <div className="flex-1 overflow-y-auto space-y-2">
              <p className="font-mono text-[10px] text-ink-3 uppercase tracking-[0.12em]">
                Popular Hubs
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_CITIES.map((c) => {
                  const isCurrent = location?.city === c.city;
                  return (
                    <button
                      key={c.city}
                      type="button"
                      onClick={() => handleSelectCityPreset(c)}
                      className={`text-left border p-2.5 transition-colors text-xs cursor-pointer ${
                        isCurrent
                          ? 'border-lapis bg-bg-sunken font-medium'
                          : 'border-line bg-bg-raised hover:border-line-strong'
                      }`}
                    >
                      <div className="font-medium text-ink truncate">{c.city}</div>
                      <div className="text-[10px] text-ink-3 truncate">{c.country}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-line flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setCityPickerOpen(false);
                  detectExactLocation();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-lapis hover:underline cursor-pointer"
              >
                <LocateFixed className="h-3.5 w-3.5" /> Use My Exact GPS Coordinates
              </button>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                className="pk-btn pk-btn--outline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
