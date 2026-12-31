'use client';

import { useState } from 'react';
import type { SalahLocation } from '@/types/salah';
import { Compass, Landmark, LocateFixed, Navigation } from '@/components/icons/glyphs';
import { Mark } from '@/components/ui/Mark';

interface Masjid {
  name: string;
  vicinity: string;
  lat: number;
  lng: number;
  distance: number;
  routeDistance?: number;
  distanceSource?: 'route' | 'straight_line';
  placeId: string;
}

interface MasjidFinderProps {
  location: SalahLocation | null;
  dark: boolean;
  onSelectLocalMasjid?: (masjidName: string) => void;
}

export default function MasjidFinder({ location, onSelectLocalMasjid }: MasjidFinderProps) {
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);

  const mapPoint = (masjid: Masjid) => {
    if (!location) return { x: 50, y: 50 };
    const dxKm = (masjid.lng - location.lng) * 111.32 * Math.cos((location.lat * Math.PI) / 180);
    const dyKm = (location.lat - masjid.lat) * 110.574;
    return {
      x: Math.max(9, Math.min(91, 50 + (dxKm / scaleKm) * 38)),
      y: Math.max(12, Math.min(88, 50 + (dyKm / scaleKm) * 38)),
    };
  };

  // Fit the map to the farthest masjid shown.
  const scaleKm = Math.max(0.5, ...masjids.map((m) => m.distance));

  const searchMasjids = async () => {
    if (!location) return;
    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const res = await fetch(`/api/masjids?lat=${location.lat}&lng=${location.lng}&min=30`);
      if (!res.ok) throw new Error('Failed to fetch masjids');
      const data = await res.json();

      setRadiusKm(typeof data.radiusKm === 'number' ? data.radiusKm : null);
      const results: Masjid[] = (data.masjids ?? [])
        .map((m: {
          name: string;
          address?: string;
          lat: number;
          lng: number;
          distance: number;
          routeDistance?: number;
          distanceSource?: 'route' | 'straight_line';
          id: string;
        }) => ({
          name: m.name,
          vicinity: m.address || '',
          lat: m.lat,
          lng: m.lng,
          distance: m.distance,
          routeDistance: m.routeDistance,
          distanceSource: m.distanceSource,
          placeId: m.id,
        }))
        .slice(0, 10);

      setMasjids(results);
      if (results.length === 0) setError('No masjids found nearby.');
    } catch {
      setError('Could not search for masjids. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const openInMaps = (m: Masjid) => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (isIOS) {
      window.open(`maps://maps.apple.com/?q=${encodeURIComponent(m.name)}&ll=${m.lat},${m.lng}`, '_blank');
    } else {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.name)}&query_place_id=${m.placeId}&center=${m.lat},${m.lng}`, '_blank');
    }
  };

  return (
    <div className="z-tile p-4 sm:p-6 min-w-0 max-w-full overflow-hidden">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-sans text-lg font-semibold text-ink">
            Masjids near you
          </h3>
          <p className="mt-0.5 text-xs text-ink-3">
            {radiusKm ? `Nearest masjids within ${radiusKm} km` : 'Find nearby masjids and add one to your schedule'}
          </p>
        </div>
        {location && (
          <button
            type="button"
            onClick={searchMasjids}
            disabled={loading}
            className="z-pill z-pill-primary h-10 text-xs disabled:opacity-60"
          >
            {loading ? <Compass className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LocateFixed className="h-4 w-4" aria-hidden="true" />}
            <span>{loading ? 'Searching…' : searched ? 'Refresh map' : 'Find masjids'}</span>
          </button>
        )}
      </div>

      {!location && (
        <p className="text-xs text-ink-3">Set your location first to find nearby masjids.</p>
      )}

      {error && (
        <p role="status" className="mb-4 rounded-[14px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
          {error}
        </p>
      )}

      {/* Flat tile map matching Zellige 13-masjids mockup */}
      <div
        className="relative mb-4 h-64 sm:h-80 overflow-hidden rounded-[22px] border border-line bg-tint-soft"
        role="img"
        aria-label={masjids.length ? `Map showing your location and ${masjids.length} nearby masjids` : 'Map preview for nearby masjids'}
      >
        <div className="grid h-full w-full grid-cols-4 grid-rows-3 gap-3 p-4 opacity-80" aria-hidden="true">
          <div className="rounded-[14px] bg-alt" />
          <div className="rounded-[14px] bg-alt col-span-2" />
          <div className="rounded-[14px] bg-alt" />
          <div className="rounded-[14px] bg-alt" />
          <div className="rounded-[14px] bg-alt" />
          <div className="rounded-[14px] bg-alt" />
          <div className="rounded-[14px] bg-alt row-span-2" />
          <div className="rounded-[14px] bg-alt col-span-2" />
          <div className="rounded-[14px] bg-alt" />
        </div>

        {/* User star pin */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center"
          aria-label="Your location"
        >
          <Mark state="next" size={34}>
            You
          </Mark>
        </div>

        {/* Numbered masjid star pins */}
        {masjids.slice(0, 8).map((masjid, idx) => {
          const point = mapPoint(masjid);
          return (
            <span
              key={masjid.placeId}
              className="absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              title={`${masjid.name}, ${masjid.distance.toFixed(1)} km`}
              aria-label={`${idx + 1}. ${masjid.name}, ${masjid.distance.toFixed(1)} km`}
            >
              <Mark state="prayed" size={28}>
                {idx + 1}
              </Mark>
            </span>
          );
        })}

        <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-[12px] border border-line bg-alt px-3 py-1.5 text-xs font-medium text-ink">
          <Mark state="qibla" size={14} />
          <span>{masjids.length ? `${masjids.length} nearest${radiusKm ? ` within ${radiusKm} km` : ''}` : 'Nearby area'}</span>
        </div>
      </div>

      {loading && (
        <div className="py-3 text-xs text-ink-3">Finding nearby masjids…</div>
      )}

      {!loading && masjids.length > 0 && (
        <div className="divide-y divide-line">
          {masjids.map((m, idx) => (
            <div
              key={m.placeId}
              className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3 min-w-0 max-w-full"
            >
              <Mark state="prayed" size={24}>
                {idx + 1}
              </Mark>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{m.name}</p>
                <p className="text-xs text-ink-3 tabular-nums">
                  {(() => {
                    const isRouted = m.distanceSource === 'route' && typeof m.routeDistance === 'number';
                    const km = isRouted ? (m.routeDistance as number) : m.distance;
                    const label = km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
                    return `${label} ${isRouted ? 'walk' : 'straight line'}`;
                  })()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onSelectLocalMasjid && (
                  <button
                    type="button"
                    onClick={() => onSelectLocalMasjid(m.name)}
                    className="z-pill z-pill-primary h-9 px-3 text-xs"
                  >
                    <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Use masjid</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openInMaps(m)}
                  className="z-pill z-pill-ghost h-9 px-3 text-xs"
                >
                  <span>Directions</span>
                  <Navigation className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
