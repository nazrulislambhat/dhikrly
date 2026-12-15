'use client';

import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import type { SalahLocation } from '@/types/salah';

interface LocationSetupProps {
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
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
      setError('This browser can’t share your location. Choose your city below.');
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
          setError('Location access is turned off. Allow it in your browser or system settings, or choose your city below.');
        } else if (err.code === 3) {
          setError('Finding your location took too long. Try again or choose your city below.');
        } else {
          setError('Your location couldn’t be found. Choose your city below.');
        }
      },
      { timeout: 15000, enableHighAccuracy: false, maximumAge: 300000 }
    );
  };

  return (
    <VStack gap={6} className="mx-auto w-full max-w-md px-5 pb-8 pt-8">
      <VStack gap={1.5}>
        <Heading level={1}>Set your location</Heading>
        <Text color="secondary">Prayer times are calculated for where you are.</Text>
      </VStack>

      <Button
        label={loading ? 'Finding your location' : 'Use my current location'}
        variant="primary"
        width="100%"
        isLoading={loading}
        icon={<SanctuaryIcon glyph="pin" size={16} />}
        onClick={handleGPS}
      />

      {error && <Banner status="error" title={error} collapsible={false} />}

      <Divider label="or choose a city" />

      <VStack gap={3}>
        <TextInput
          label="Search cities"
          isLabelHidden
          placeholder="Search"
          startIcon="search"
          value={search}
          onChange={setSearch}
        />
        <List hasDividers edge="flush">
          {filtered.slice(0, 12).map((city) => (
            <ListItem
              key={`${city.city}-${city.country}`}
              label={city.city}
              description={city.country}
              onClick={() => onLocation(city)}
            />
          ))}
        </List>
        {filtered.length === 0 && (
          <Text color="secondary">No city matches. Use your current location instead.</Text>
        )}
      </VStack>
    </VStack>
  );
}
