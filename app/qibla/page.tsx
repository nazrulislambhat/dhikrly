'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { BigNumber, Button, Row, SectionHead, TopBar } from '@/components/ui';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings, saveSalahSettings } from '@/lib/salahStorage';
import type { SalahLocation } from '@/types/salah';
import {
  calculateDistanceToKaaba,
  calculateQiblaBearing,
  POPULAR_CITIES,
  type CityPreset,
} from '@/lib/qibla';
import { playCheck } from '@/lib/sounds';

export default function QiblaPage() {
  const [dark, setDark] = useState<boolean>(false);

  const [location, setLocation] = useState<SalahLocation>({
    lat: 51.5074,
    lng: -0.1278,
    city: 'London',
    country: 'UK',
    timezone: 'Europe/London',
  });

  const [heading, setHeading] = useState<number>(0);
  const [deviceSensorActive, setDeviceSensorActive] = useState<boolean>(false);
  const [permissionRequired, setPermissionRequired] = useState<boolean>(false);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [isAligned, setIsAligned] = useState<boolean>(false);

  const targetHeadingRef = useRef<number>(0);
  const currentContinuousHeadingRef = useRef<number>(0);
  const dialRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);

  // Device-dependent values are read after mount so the server and client render the same page.
  useEffect(() => {
    queueMicrotask(() => {
      setDark(load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark);
      const saved = getSalahSettings().location;
      if (saved) setLocation(saved);
      setPermissionRequired(
        'DeviceOrientationEvent' in window &&
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          typeof (DeviceOrientationEvent as any).requestPermission === 'function',
      );
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const qiblaBearing = useMemo(() => {
    return calculateQiblaBearing(location.lat, location.lng);
  }, [location]);

  const distance = useMemo(() => {
    return calculateDistanceToKaaba(location.lat, location.lng);
  }, [location]);


  const currentHeading = deviceSensorActive ? heading : manualHeading;
  const qiblaRelativeAngle = (qiblaBearing - currentHeading + 360) % 360;

  const hasVibratedRef = useRef(false);
  useEffect(() => {
    if (isAligned && !hasVibratedRef.current) {
      hasVibratedRef.current = true;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate([40, 50, 60]); } catch {}
      }
    } else if (!isAligned) {
      hasVibratedRef.current = false;
    }
  }, [isAligned]);

  useEffect(() => {
    let absoluteActive = false;

    const handleAbsoluteOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null && typeof e.alpha === 'number') {
        absoluteActive = true;
        targetHeadingRef.current = (360 - e.alpha) % 360;
        setDeviceSensorActive(true);
      }
    };

    const handleStandardOrientation = (e: DeviceOrientationEvent) => {
      if (absoluteActive) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const webkitCompass = (e as any).webkitCompassHeading;
      if (typeof webkitCompass === 'number' && !isNaN(webkitCompass)) {
        targetHeadingRef.current = webkitCompass;
        setDeviceSensorActive(true);
      } else if (e.alpha !== null && typeof e.alpha === 'number') {
        targetHeadingRef.current = (360 - e.alpha) % 360;
        setDeviceSensorActive(true);
      }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    window.addEventListener('deviceorientationabsolute' as any, handleAbsoluteOrientation, true);
    window.addEventListener('deviceorientation', handleStandardOrientation, true);

    return () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      window.removeEventListener('deviceorientationabsolute' as any, handleAbsoluteOrientation);
      window.removeEventListener('deviceorientation', handleStandardOrientation);
    };
  }, []);

  useEffect(() => {
    let animId: number;
    let lastStateTime = 0;

    const shortestDiff = (target: number, current: number) => {
      const normCurrent = ((current % 360) + 360) % 360;
      return ((target - normCurrent + 540) % 360) - 180;
    };

    const tick = (time: number) => {
      const target = deviceSensorActive ? targetHeadingRef.current : manualHeading;
      const diff = shortestDiff(target, currentContinuousHeadingRef.current);
      const speedFactor = Math.min(0.24, Math.max(0.08, Math.abs(diff) * 0.015));
      currentContinuousHeadingRef.current += diff * speedFactor;

      const wrappedHeading = ((currentContinuousHeadingRef.current % 360) + 360) % 360;
      const relative = qiblaBearing - wrappedHeading;
      const aligned = Math.min(Math.abs(((relative + 540) % 360) - 180), 360) <= 2;

      if (dialRef.current) {
        dialRef.current.style.transform = `rotate(${-currentContinuousHeadingRef.current}deg)`;
      }
      if (needleRef.current) {
        needleRef.current.style.transform = `rotate(${relative}deg)`;
      }

      if (time - lastStateTime > 90) {
        lastStateTime = time;
        setHeading(Math.round(wrappedHeading));
        setIsAligned(aligned);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [deviceSensorActive, manualHeading, qiblaBearing]);

  const requestIosSensor = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const DO = DeviceOrientationEvent as any;
    if (typeof DO.requestPermission === 'function') {
      try {
        const res = await DO.requestPermission();
        if (res === 'granted') {
          setPermissionRequired(false);
          setDeviceSensorActive(true);
        }
      } catch {}
    }
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let city = 'Your location';
        let country = '';
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
          );
          if (res.ok) {
            const data = await res.json();
            city = data.city || data.locality || city;
            country = data.countryName || '';
          }
        } catch {}
        const newLoc: SalahLocation = {
          lat,
          lng,
          city,
          country,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        };
        setLocation(newLoc);
        const s = getSalahSettings();
        saveSalahSettings({ ...s, location: newLoc });
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  };

  const handleCitySelect = (city: CityPreset) => {
    playCheck();
    const newLoc: SalahLocation = {
      lat: city.lat,
      lng: city.lng,
      city: city.name,
      country: city.country,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };
    setLocation(newLoc);
    const s = getSalahSettings();
    saveSalahSettings({ ...s, location: newLoc });
  };

  const signed = ((qiblaBearing - currentHeading + 540) % 360) - 180;
  const turn = Math.round(Math.abs(signed));
  const instruction = !deviceSensorActive
    ? `Face ${Math.round(qiblaBearing)}° from north.`
    : isAligned || turn <= 2
      ? 'You are facing the qibla.'
      : `Turn ${turn}° ${signed < 0 ? 'left' : 'right'}.`;

  const ticks = Array.from({ length: 72 }, (_, k) => k * 5);

  return (
    <AppShell active="qibla" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <TopBar
        title="Qibla"
        subtitle={`${location.city} to Makkah, ${distance.km.toLocaleString('en-GB')} km`}
        action={
          <button type="button" onClick={detectLocation} disabled={gpsLoading} className="text-tint disabled:opacity-50">
            {gpsLoading ? 'Locating…' : 'Use my location'}
          </button>
        }
      />

      <div className="text-center">
        <BigNumber tint size={60} className="inline-block">
          {Math.round(qiblaBearing)}°
        </BigNumber>
      </div>

      <div className="relative mx-auto mt-3 mb-5 h-[300px] w-[300px]" aria-hidden="true">
        <div ref={dialRef} className="absolute inset-0 rounded-full bg-alt will-change-transform">
          <svg viewBox="0 0 300 300" className="h-full w-full">
            {ticks.map((a) => {
              const big = a % 90 === 0;
              const mid = a % 10 === 0;
              const r1 = 132;
              const r2 = big ? 112 : mid ? 120 : 125;
              const rad = (a * Math.PI) / 180;
              return (
                <line
                  key={a}
                  x1={(150 + r1 * Math.sin(rad)).toFixed(2)}
                  y1={(150 - r1 * Math.cos(rad)).toFixed(2)}
                  x2={(150 + r2 * Math.sin(rad)).toFixed(2)}
                  y2={(150 - r2 * Math.cos(rad)).toFixed(2)}
                  stroke="var(--ink-3)"
                  strokeWidth={big ? 2 : 1}
                />
              );
            })}
            <text x="150" y="44" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink-2)">N</text>
          </svg>
        </div>
        <div ref={needleRef} className="absolute inset-0 will-change-transform">
          <div className="absolute left-1/2 top-[38px] h-[112px] w-[6px] -translate-x-1/2 rounded-full bg-tint" />
        </div>
        <div className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" />
        <div className="absolute left-1/2 -top-1 h-0 w-0 -translate-x-1/2 border-x-[7px] border-b-[12px] border-x-transparent border-b-ink" />
      </div>

      <p className="m-0 px-[var(--gutter)] text-center text-[20px] font-bold" aria-live="polite">{instruction}</p>
      <p className="m-0 mt-1.5 px-[var(--gutter)] text-center text-[14px] text-ink-2">
        {deviceSensorActive ? 'Hold the phone flat, away from metal.' : 'The dial turns with your phone’s compass where it has one.'}
      </p>

      {permissionRequired && !deviceSensorActive && (
        <div className="mx-[var(--gutter)] mt-4 md:mx-8">
          <Button block size="lg" onClick={requestIosSensor}>
            Use the compass
          </Button>
        </div>
      )}

      {!deviceSensorActive && (
        <div className="mx-[var(--gutter)] mt-5 md:mx-8">
          <label htmlFor="manual-heading" className="text-[13px] font-semibold text-ink-2">
            Which way you face: {manualHeading}°
          </label>
          <input
            id="manual-heading"
            type="range"
            min={0}
            max={359}
            value={manualHeading}
            onChange={(e) => setManualHeading(parseInt(e.target.value, 10))}
            className="mt-2 w-full accent-[var(--tint)]"
          />
        </div>
      )}

      <SectionHead>Other cities</SectionHead>
      {POPULAR_CITIES.map((c) => (
        <Row
          key={c.name}
          title={c.name}
          sub={c.country}
          detail={`${Math.round(calculateQiblaBearing(c.lat, c.lng))}°`}
          emphasis={c.name === location.city}
          onClick={() => handleCitySelect(c)}
        />
      ))}
    </AppShell>
  );
}
