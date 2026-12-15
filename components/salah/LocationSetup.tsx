'use client';

import { useState } from 'react';
import { SearchOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import type { SalahLocation } from '@/types/salah';

interface LocationSetupProps {
  dark: boolean;
  onLocation: (loc: SalahLocation) => void;
}

const CITIES: SalahLocation[] = [
  { lat: 21.3891, lng: 39.8579, city: 'Makkah',    country: 'Saudi Arabia', timezone: 'Asia/Riyadh'   },
  { lat: 24.4672, lng: 39.6150, city: 'Madinah',   country: 'Saudi Arabia', timezone: 'Asia/Riyadh'   },
  { lat: 24.6877, lng: 46.7219, city: 'Riyadh',    country: 'Saudi Arabia', timezone: 'Asia/Riyadh'   },
  { lat: 25.2048, lng: 55.2708, city: 'Dubai',     country: 'UAE',          timezone: 'Asia/Dubai'    },
  { lat: 33.6844, lng: 73.0479, city: 'Islamabad', country: 'Pakistan',     timezone: 'Asia/Karachi'  },
  { lat: 24.8607, lng: 67.0011, city: 'Karachi',   country: 'Pakistan',     timezone: 'Asia/Karachi'  },
  { lat: 31.5204, lng: 74.3587, city: 'Lahore',    country: 'Pakistan',     timezone: 'Asia/Karachi'  },
  { lat: 32.5680, lng: 76.5760, city: 'Jammu',     country: 'India',        timezone: 'Asia/Kolkata'  },
  { lat: 28.6139, lng: 77.2090, city: 'Delhi',     country: 'India',        timezone: 'Asia/Kolkata'  },
  { lat: 19.0760, lng: 72.8777, city: 'Mumbai',    country: 'India',        timezone: 'Asia/Kolkata'  },
  { lat: 23.8103, lng: 90.4125, city: 'Dhaka',     country: 'Bangladesh',   timezone: 'Asia/Dhaka'    },
  { lat: 33.3152, lng: 44.3661, city: 'Baghdad',   country: 'Iraq',         timezone: 'Asia/Baghdad'  },
  { lat: 30.0444, lng: 31.2357, city: 'Cairo',     country: 'Egypt',        timezone: 'Africa/Cairo'  },
  { lat: 34.0209, lng: -6.8416, city: 'Rabat',     country: 'Morocco',      timezone: 'Africa/Casablanca' },
  { lat: 36.8065, lng: 10.1815, city: 'Tunis',     country: 'Tunisia',      timezone: 'Africa/Tunis'  },
  { lat: 51.5074, lng: -0.1278, city: 'London',    country: 'UK',           timezone: 'Europe/London' },
  { lat: 40.7128, lng: -74.0060,city: 'New York',  country: 'USA',          timezone: 'America/New_York' },
  { lat: 34.0522, lng: -118.244,city: 'Los Angeles',country: 'USA',         timezone: 'America/Los_Angeles' },
  { lat: 43.6532, lng: -79.3832,city: 'Toronto',   country: 'Canada',       timezone: 'America/Toronto' },
  { lat: -33.8688,lng: 151.2093,city: 'Sydney',    country: 'Australia',    timezone: 'Australia/Sydney' },
  { lat: 3.1390,  lng: 101.6869,city: 'Kuala Lumpur',country:'Malaysia',    timezone: 'Asia/Kuala_Lumpur' },
  { lat: 1.3521,  lng: 103.8198,city: 'Singapore', country: 'Singapore',    timezone: 'Asia/Singapore' },
  { lat: 41.0082, lng: 28.9784, city: 'Istanbul',  country: 'Turkey',       timezone: 'Europe/Istanbul' },
];

export default function LocationSetup({ onLocation }: LocationSetupProps) {
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const filtered = search.length > 1
    ? CITIES.filter(c =>
        c.city.toLowerCase().includes(search.toLowerCase()) ||
        c.country.toLowerCase().includes(search.toLowerCase())
      )
    : CITIES;

  const handleGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lng } = pos.coords;
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

          let city = 'My Location';
          let country = '';

          // 1. Try BigDataCloud reverse geocode (fast, no rate limits, CORS friendly)
          try {
            const bdcRes = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
            );
            if (bdcRes.ok) {
              const bdcData = await bdcRes.json();
              city = bdcData.city || bdcData.locality || bdcData.principalSubdivision || city;
              country = bdcData.countryName || '';
            }
          } catch {
            // 2. Fallback to OpenStreetMap
            try {
              const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
                { headers: { Accept: 'application/json' } }
              );
              if (res.ok) {
                const data = await res.json();
                city = data.address?.city || data.address?.town || data.address?.village || data.address?.suburb || city;
                country = data.address?.country || '';
              }
            } catch {}
          }

          onLocation({ lat, lng, city, country, timezone });
        } catch (e) {
          console.warn('Location resolution fallback:', e);
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          onLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            city: 'My Location',
            country: '',
            timezone,
          });
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setLoading(false);
        console.warn('Geolocation error:', err);
        if (err.code === 1) {
          setError('Location permission was denied. Please allow location access in macOS System Settings > Privacy & Security > Location Services, or select your city below.');
        } else if (err.code === 3) {
          setError('Location request timed out. Please try again or select your city below.');
        } else {
          setError('Could not fetch location. Please select your city below.');
        }
      },
      { timeout: 15000, enableHighAccuracy: false, maximumAge: 300000 }
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center justify-start px-4 py-8 text-ink">
      <InlayFlower
        size={34}
        stroke="var(--lapis)"
        center="var(--jasper)"
        className="mb-4"
      />
      <h1 className="font-display text-2xl font-medium text-ink">
        Set Your Location
      </h1>
      <p className="mb-8 mt-2 text-center text-sm text-ink-3">
        Needed for accurate prayer times
      </p>

      {/* GPS button */}
      <button
        type="button"
        onClick={handleGPS}
        disabled={loading}
        className="pk-btn pk-btn--primary mb-6 min-h-[44px] w-full max-w-sm text-sm disabled:opacity-60"
      >
        {loading ? 'Detecting location…' : 'Use my current location'}
      </button>

      {error && (
        <p className="mb-4 text-center text-xs text-carnelian">{error}</p>
      )}

      {/* Search */}
      <label className="relative mb-3 w-full max-w-sm">
        <SearchOutlineIcon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Search city…"
          aria-label="Search cities"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pk-field__input min-h-[44px] w-full pl-10 pr-4 text-sm"
        />
      </label>

      {/* City list */}
      <div className="w-full max-w-sm space-y-2">
        {filtered.slice(0, 12).map((city) => (
          <button
            key={`${city.city}-${city.country}`}
            type="button"
            onClick={() => onLocation(city)}
            className="flex min-h-[52px] w-full items-center justify-between border border-line bg-bg-raised px-4 py-3 text-left transition-colors hover:border-line-strong"
          >
            <div>
              <p className="text-sm font-medium text-ink">{city.city}</p>
              <p className="text-[11px] text-ink-3">{city.country}</p>
            </div>
            <span className="font-mono text-xs text-lapis" aria-hidden="true">
              Select
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
