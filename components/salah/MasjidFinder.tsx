'use client';

import { useState } from 'react';
import type { SalahLocation } from '@/types/salah';
import { InlayFlower } from '@/components/parchinkari/Ornaments';

interface Masjid {
  name: string;
  vicinity: string;
  lat: number;
  lng: number;
  distance: number; // km
  placeId: string;
}

interface MasjidFinderProps {
  location: SalahLocation | null;
  dark: boolean;
  onSelectLocalMasjid?: (masjidName: string) => void;
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function MasjidFinder({ location, onSelectLocalMasjid }: MasjidFinderProps) {
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const mapPoint = (masjid: Masjid) => {
    if (!location) return { x: 50, y: 50 };
    const dxKm = (masjid.lng - location.lng) * 111.32 * Math.cos((location.lat * Math.PI) / 180);
    const dyKm = (location.lat - masjid.lat) * 110.574;
    return {
      x: Math.max(9, Math.min(91, 50 + (dxKm / 3) * 38)),
      y: Math.max(12, Math.min(88, 50 + (dyKm / 3) * 38)),
    };
  };

  const searchMasjids = async () => {
    if (!location) return;
    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const res = await fetch(`/api/masjids?lat=${location.lat}&lng=${location.lng}&radius=3`);
      if (!res.ok) throw new Error('Failed to fetch masjids');
      const data = await res.json();

      const results: Masjid[] = (data.masjids ?? [])
        .map((m: { name: string; address?: string; lat: number; lng: number; distance: number; id: string }) => ({
          name: m.name,
          vicinity: m.address || '',
          lat: m.lat,
          lng: m.lng,
          distance: m.distance,
          placeId: m.id,
        }))
        .slice(0, 10);

      setMasjids(results);
      if (results.length === 0) setError('No masjids found within 3km. Try expanding your search area.');
    } catch {
      setError('Could not search for masjids. Please check your connection.');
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
    <div className="pk-frame min-w-0 max-w-full overflow-hidden bg-bg-raised p-4 text-ink sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <InlayFlower size={24} stroke="var(--lapis)" center="var(--jasper)" className="shrink-0" />
          <div>
            <h3 className="font-display text-lg font-medium text-ink">
              Masjids near you
            </h3>
            <p className="mt-0.5 text-xs text-ink-3">Find a place to pray in congregation</p>
          </div>
        </div>
        {location && (
          <button
            type="button"
            onClick={searchMasjids}
            disabled={loading}
            className="pk-btn pk-btn--primary min-h-[44px] px-4 text-xs disabled:opacity-60"
          >
            {loading ? 'Searching…' : searched ? 'Refresh map' : 'Find masjids'}
          </button>
        )}
      </div>

      {!location && (
        <p className="text-xs text-ink-3">Set your location first to find nearby masjids.</p>
      )}

      {error && (
        <p role="status" className="mb-3 border border-carnelian bg-carnelian-wash px-3 py-2 text-xs text-carnelian">
          {error}
        </p>
      )}

      <div
        className="relative mb-4 h-64 overflow-hidden border border-line bg-bg-sunken sm:h-80"
        role="img"
        aria-label={masjids.length ? `Map showing your location and ${masjids.length} nearby masjids` : 'Map preview for nearby masjids'}
      >
        <svg className="h-full w-full" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-20 86 180 138 354 82 630 142M-25 263 166 215 355 273 630 214M120 -20 196 90 156 190 258 380M425 -20 363 92 432 187 394 380" stroke="var(--line-strong)" strokeWidth="28" strokeLinejoin="round" />
          <path d="M-20 86 180 138 354 82 630 142M-25 263 166 215 355 273 630 214M120 -20 196 90 156 190 258 380M425 -20 363 92 432 187 394 380" stroke="var(--bg)" strokeWidth="20" strokeLinejoin="round" />
          <path d="M0 175h600M300 0v360" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="5 8" />
        </svg>

        <div
          className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center border border-on-accent bg-lapis text-on-accent"
          aria-label="Your location"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-on-accent" />
        </div>

        {masjids.slice(0, 8).map((masjid, idx) => {
          const point = mapPoint(masjid);
          return (
            <span
              key={masjid.placeId}
              className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center border border-line-strong bg-bg-raised font-mono text-[10px] font-medium text-carnelian"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              title={`${masjid.name} · ${masjid.distance.toFixed(1)} km`}
              aria-label={`${masjid.name}, ${masjid.distance.toFixed(1)} kilometers away`}
            >
              {idx + 1}
            </span>
          );
        })}

        <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 border border-line bg-bg-raised px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-lapis" />
          {masjids.length ? `${masjids.length} places · within 3 km` : location ? 'Your area · 3 km radius' : 'Set your location to explore'}
        </div>
      </div>

      {loading && (
        <div className="py-3 font-mono text-xs text-ink-3">
          Finding nearby masjids…
        </div>
      )}

      {!loading && masjids.length > 0 && (
        <div className="space-y-2">
          {masjids.map((m, idx) => (
            <div
              key={m.placeId}
              className="flex max-w-full min-w-0 flex-wrap items-center gap-3 border border-line bg-bg p-3 sm:flex-nowrap"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center border border-line bg-bg-raised font-mono text-xs text-lapis">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {m.name}
                </p>
                <p className="font-mono text-[10px] text-ink-3">
                  {m.distance < 1
                    ? `${Math.round(m.distance * 1000)}m away`
                    : `${m.distance.toFixed(1)}km away`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {onSelectLocalMasjid && (
                  <button
                    type="button"
                    onClick={() => onSelectLocalMasjid(m.name)}
                    className="min-h-[40px] border border-lapis bg-lapis-wash px-3 text-xs font-medium text-lapis"
                  >
                    Set as Local
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openInMaps(m)}
                  className="pk-btn min-h-[40px] px-3 text-xs"
                >
                  Maps
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
