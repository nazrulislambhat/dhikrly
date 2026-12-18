'use client';

import { useState } from 'react';
import { ArrowRight, LocateFixed, Search } from '@/components/icons/glyphs';
import type { SalahLocation } from '@/types/salah';
import { DhikrlyIcon } from '@/components/icons/DhikrlyIcon';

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
        } catch {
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
        if (err.code === 1) {
          setError('Location permission was denied. Allow access in Settings, or pick your city below.');
        } else if (err.code === 3) {
          setError('Location request timed out. Please try again or pick your city below.');
        } else {
          setError('Could not fetch location. Please pick your city below.');
        }
      },
      { timeout: 15000, enableHighAccuracy: false, maximumAge: 300000 }
    );
  };

  return (
    <div className="z-content-wrap flex flex-col items-center justify-start py-10">
      <div className="flex w-full max-w-md flex-col items-center">
        <div className="mb-4">
        <DhikrlyIcon name="compass" size={40} className="text-tint" />
      </div>
      <h1 className="font-sans text-2xl font-bold text-ink">
        Set your location
      </h1>
      <p className="mt-1.5 mb-6 text-center text-sm text-ink-2">
        Used only on your device to calculate prayer times and Qibla.
      </p>

      <button
        type="button"
        onClick={handleGPS}
        disabled={loading}
        className="z-pill z-pill-primary mb-5 w-full max-w-sm h-11 justify-center disabled:opacity-60"
      >
        <LocateFixed className="h-4 w-4" aria-hidden="true" />
        <span>{loading ? 'Detecting location…' : 'Use current location'}</span>
      </button>

      {error && (
        <p className="mb-4 text-center text-xs text-danger">{error}</p>
      )}

      <label className="relative mb-3 w-full max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
        <input
          type="text"
          placeholder="Search city…"
          aria-label="Search cities"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="min-h-11 w-full rounded-[14px] border border-line bg-alt pl-10 pr-4 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-tint"
        />
      </label>

      <div className="w-full max-w-sm space-y-2">
        {filtered.slice(0, 12).map(city => (
          <button
            key={`${city.city}-${city.country}`}
            type="button"
            onClick={() => onLocation(city)}
            className="z-tile flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:border-tint cursor-pointer"
          >
            <div>
              <p className="text-sm font-medium text-ink">{city.city}</p>
              <p className="text-xs text-ink-3">{city.country}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
