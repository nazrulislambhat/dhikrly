'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, X } from '@/components/icons/glyphs';
import { supabase } from '@/lib/supabase';

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const FACILITIES = [
  "Women's Section",
  'Wheelchair Accessible',
  'Parking Area',
  'Wuḍū Area',
  'Jumu‘ah Prayers',
] as const;

interface CommunityMasjidModalProps {
  initialLocation: { lat: number; lng: number };
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

/**
 * Modal for submitting a missing masjid to Dhikrly's community database.
 * Starts as `pending` for nearby users to confirm before appearing for all.
 */
export default function CommunityMasjidModal({
  initialLocation,
  onClose,
  onSubmitted,
}: CommunityMasjidModalProps) {
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [address, setAddress] = useState('');
  const [facilities, setFacilities] = useState<string[]>([]);
  const [coords, setCoords] = useState(initialLocation);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = await import('leaflet');
      if (cancelled || !mapElRef.current || mapRef.current) return;

      const map = L.map(mapElRef.current, {
        zoomControl: false,
        scrollWheelZoom: false,
      }).setView([coords.lat, coords.lng], 17);

      L.control.zoom({ position: 'topright' }).addTo(map);
      L.tileLayer(OSM_TILES, {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'dhikrly-map-pin-wrap',
        html: `<div class="dhikrly-map-pin is-selected">+</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([coords.lat, coords.lng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const p = marker.getLatLng();
        setCoords({ lat: p.lat, lng: p.lng });
      });

      map.on('click', (e) => {
        marker.setLatLng(e.latlng);
        setCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      });

      mapRef.current = map;
      markerRef.current = marker;
    }

    void init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // Initialize map once with initial coordinates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
      mapRef.current.panTo([coords.lat, coords.lng]);
    }
  }, [coords.lat, coords.lng]);

  const toggleFacility = (f: string) => {
    setFacilities((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Location is not available in this browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setError('Could not read your location. Tap the map to place the pin.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 3) {
      setError('Enter the masjid name (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        onClose();
        window.dispatchEvent(new Event('dhikrly:open-auth'));
        return;
      }

      const res = await fetch('/api/masjids/community', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          nameAr: nameAr.trim() || undefined,
          address: address.trim() || undefined,
          lat: coords.lat,
          lng: coords.lng,
          facilities,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit masjid. Please try again.');
        return;
      }

      onSubmitted(
        `${name.trim()} submitted for review. Once one more person nearby confirms it, it will appear for everyone.`,
      );
      onClose();
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-masjid-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-[22px] border border-line bg-alt p-6 text-ink space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-masjid-title" className="text-lg font-bold text-ink">
              Add a masjid
            </h2>
            <p className="mt-0.5 text-xs text-ink-2">
              Place the pin on the masjid. Once one more nearby person confirms it, it shows up for everyone on Dhikrly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg text-ink-2 hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink-2 tabular-nums">
              Pin: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="s-quiet min-h-8 text-xs inline-flex items-center gap-1"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locating ? 'Finding you…' : 'Use my location'}</span>
            </button>
          </div>
          <div className="h-48 w-full overflow-hidden rounded-[14px] border border-line bg-tint-soft">
            <div ref={mapElRef} className="dhikrly-leaflet h-full w-full z-0" />
          </div>
          <p className="text-[11px] text-ink-3">Tap the map or drag the pin to adjust the location.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="community-masjid-name" className="block text-xs font-semibold text-ink mb-1">
              Masjid name
            </label>
            <input
              id="community-masjid-name"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Abu Hanifa Masjid"
              className="w-full rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-tint"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="community-masjid-ar" className="block text-xs font-semibold text-ink mb-1">
                Arabic or Urdu name (optional)
              </label>
              <input
                id="community-masjid-ar"
                type="text"
                dir="rtl"
                maxLength={120}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مسجد"
                className="w-full rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-sm font-quran text-ink placeholder:text-ink-3 outline-none focus:border-tint"
              />
            </div>
            <div>
              <label htmlFor="community-masjid-address" className="block text-xs font-semibold text-ink mb-1">
                Area or landmark (optional)
              </label>
              <input
                id="community-masjid-address"
                type="text"
                maxLength={220}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Budshah Nagar, Natipora"
                className="w-full rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-tint"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-ink mb-1.5">Facilities you know are here</p>
            <div className="flex flex-wrap gap-1.5">
              {FACILITIES.map((f) => {
                const on = facilities.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleFacility(f)}
                    className={`s-opt rounded-full px-3 py-1.5 text-xs ${on ? 'is-on' : 'bg-bg border border-line'}`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-[12px] bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="s-btn s-btn--secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="s-btn s-btn--primary flex-1"
            >
              {submitting ? 'Submitting…' : 'Submit for review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
