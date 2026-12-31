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
  onSelect: (id: string) => void;
}

/**
 * Interactive OpenStreetMap view matching Android's FlutterMap (_MasjidMap):
 * user dot in ink, numbered rounded-square pins in tint, fitted to the pins.
 */
export default function MasjidMap({
  centre,
  masjids,
  selectedId,
  exact = false,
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
          zoomControl: true,
          scrollWheelZoom: false,
          attributionControl: true,
        }).setView([centre.lat, centre.lng], 14);

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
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

      const userIcon = L.divIcon({
        className: 'dhikrly-map-user-pin',
        html: `<div style="width:20px;height:20px;border-radius:9999px;background:var(--ink);border:3px solid #ffffff;"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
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

        const pinIcon = L.divIcon({
          className: 'dhikrly-map-masjid-pin',
          html: `<div style="width:32px;height:32px;border-radius:10px;background:${
            isSelected ? 'var(--ink)' : 'var(--tint)'
          };color:${
            isSelected ? 'var(--bg)' : 'var(--on-tint)'
          };border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;font-family:var(--font-sans);cursor:pointer;">${
            idx + 1
          }</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const marker = L.marker([m.lat, m.lng], {
          icon: pinIcon,
          title: `${m.name} (${distLabel})`,
          zIndexOffset: isSelected ? 400 : 100 + (masjids.length - idx),
        });
        marker.on('click', () => onSelectRef.current(m.id));
        marker.addTo(layer);
      });

      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 16 });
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
    <div
      ref={containerRef}
      role="region"
      aria-label={`Map of ${masjids.length} masjids near ${exact ? 'you' : 'your city'}`}
      className="h-[300px] sm:h-[340px] w-full overflow-hidden rounded-[var(--radius-card)] bg-fill z-0"
    />
  );
}
