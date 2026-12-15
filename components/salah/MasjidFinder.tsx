'use client';

import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import type { SalahLocation } from '@/types/salah';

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
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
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
      x: Math.max(10, Math.min(90, 50 + (dxKm / 3) * 38)),
      y: Math.max(10, Math.min(90, 50 + (dyKm / 3) * 38)),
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
      if (results.length === 0) setError('No masjids found within 3 km.');
    } catch {
      setError('The search didn’t go through. Check your connection and try again.');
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

  const distanceLabel = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`);

  return (
    <Card>
      <VStack gap={4}>
        <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={2} className="text-base">
              Masjids near you
            </Heading>
            <Text type="supporting" color="secondary">
              {location
                ? `Within 3 km of ${location.city}, from OpenStreetMap`
                : 'Set your location first to find nearby masjids'}
            </Text>
          </VStack>
          {location && (
            <Button
              label={searched ? 'Search again' : 'Find masjids'}
              variant={searched ? 'secondary' : 'primary'}
              isLoading={loading}
              icon={<SanctuaryIcon glyph="pin" size={16} />}
              onClick={searchMasjids}
            />
          )}
        </HStack>

        {error && <Banner status="warning" title={error} collapsible={false} />}

        {masjids.length > 0 && (
          <>
            {/* Where each result sits from you, drawn to scale on 1, 2 and 3 km rings. */}
            <svg
              viewBox="0 0 100 100"
              className="mx-auto h-64 w-64 sm:h-72 sm:w-72"
              role="img"
              aria-label={`Plot of ${masjids.length} masjids around you, up to 3 km away`}
            >
              {[38, 25.3, 12.7].map((r) => (
                <circle key={r} cx={50} cy={50} r={r} fill="none" stroke="var(--color-border)" strokeWidth={0.5} />
              ))}
              <text x={50} y={10} textAnchor="middle" fontSize={3.5} fill="var(--color-text-secondary)">
                3 km
              </text>
              {masjids.slice(0, 10).map((m) => {
                const pt = mapPoint(m);
                return (
                  <circle key={m.placeId} cx={pt.x} cy={pt.y} r={2.2} fill="var(--color-accent)">
                    <title>{`${m.name}, ${distanceLabel(m.distance)}`}</title>
                  </circle>
                );
              })}
              <circle cx={50} cy={50} r={2.6} fill="var(--dhikrly-color-prayer-now)" stroke="var(--color-background-card)" strokeWidth={1}>
                <title>You</title>
              </circle>
            </svg>

            <List hasDividers edge="flush">
              {masjids.map((m) => (
                <ListItem
                  key={m.placeId}
                  label={m.name}
                  description={distanceLabel(m.distance)}
                  endContent={
                    <HStack gap={1}>
                      {onSelectLocalMasjid && (
                        <Button
                          label={`Add ${m.name} to your masjids`}
                          variant="secondary"
                          size="sm"
                          onClick={() => onSelectLocalMasjid(m.name)}
                        >
                          Add
                        </Button>
                      )}
                      <Button
                        label={`Directions to ${m.name}`}
                        variant="ghost"
                        size="sm"
                        onClick={() => openInMaps(m)}
                      >
                        Directions
                      </Button>
                    </HStack>
                  }
                />
              ))}
            </List>
          </>
        )}
      </VStack>
    </Card>
  );
}
