'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MasjidMapPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distance: number;
  routeDistance?: number;
  distanceSource?: 'route' | 'straight_line';
}

interface MasjidMapProps {
  centre: { lat: number; lng: number };
  masjids: MasjidMapPoint[];
  selectedId?: string | null;
  exact?: boolean;
  summaryText?: string;
  onSelect: (id: string) => void;
}

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/**
 * Interactive Leaflet map styled with Dhikrly's previous flat Swiss design:
 * OpenStreetMap tiles (free, no API key — same source as Android's FlutterMap)
 * toned with CSS filters for light and dark themes, "You" next-state square
 * marker, numbered masjid Mark squares, flat zoom controls, and summary badge.
 */
export default function MasjidMap({
  centre,
  masjids,
  selectedId,
  exact = false,
  summaryText,
  onSelect,
}: MasjidMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const layerRef = useRef<import('leaflet').LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = await import('leaflet');
      if (cancelled || !containerRef.current) return;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          zoomControl: false,
          scrollWheelZoom: false,
          attributionControl: true,
        }).setView([centre.lat, centre.lng], 14);

        L.control.zoom({ position: 'topright' }).addTo(map);

        L.tileLayer(OSM_TILES, {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        layerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
      }

      const map = mapRef.current;
      const layer = layerRef.current;
      if (!map || !layer) return;

      layer.clearLayers();

      // User pin styled like <Mark state="next" size={34}>You</Mark>
      const userIcon = L.divIcon({
        className: 'dhikrly-map-pin-wrap',
        html: `<div class="dhikrly-map-you">You</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      L.marker([centre.lat, centre.lng], {
        icon: userIcon,
        title: exact ? 'Your location' : 'Search centre',
        zIndexOffset: 500,
      }).addTo(layer);

      const boundsPoints: [number, number][] = [[centre.lat, centre.lng]];

      masjids.forEach((m, idx) => {
        if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return;
        boundsPoints.push([m.lat, m.lng]);
        const isSelected = selectedId === m.id;
        const distLabel =
          m.distanceSource === 'route' && typeof m.routeDistance === 'number'
            ? `${m.routeDistance.toFixed(1)} km walk`
            : `${m.distance.toFixed(1)} km straight line`;

        // Numbered masjid pin styled like <Mark state="prayed" | "qibla" size={28}>
        const pinIcon = L.divIcon({
          className: 'dhikrly-map-pin-wrap',
          html: `<div class="dhikrly-map-pin${isSelected ? ' is-selected' : ''}">${idx + 1}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([m.lat, m.lng], {
          icon: pinIcon,
          title: `${m.name} (${distLabel})`,
          zIndexOffset: isSelected ? 600 : 100 + (masjids.length - idx),
        });
        marker.on('click', () => onSelectRef.current(m.id));
        marker.addTo(layer);
      });

      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [38, 38], maxZoom: 16 });
      } else {
        map.setView([centre.lat, centre.lng], 14);
      }
    }

    void init();

    return () => {
      cancelled = true;
    };
  }, [centre.lat, centre.lng, exact, masjids, selectedId]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-[18px] border border-line bg-tint-soft">
      <div
        ref={containerRef}
        role="region"
        aria-label={`Map of ${masjids.length} masjids near ${exact ? 'you' : 'your city'}`}
        className="dhikrly-leaflet h-full w-full z-0"
      />
      {summaryText && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] inline-flex items-center gap-2 rounded-[12px] border border-line bg-alt px-3 py-1.5 text-xs font-medium text-ink">
          <span>{summaryText}</span>
        </div>
      )}
    </div>
  );
}
