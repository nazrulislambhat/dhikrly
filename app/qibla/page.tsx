'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Info, LocateFixed } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings, saveSalahSettings } from '@/lib/salahStorage';
import type { SalahLocation } from '@/types/salah';
import {
  calculateDistanceToKaaba,
  calculateQiblaBearing,
  getCompassDirection,
  POPULAR_CITIES,
  type CityPreset,
} from '@/lib/qibla';
import { playCheck } from '@/lib/sounds';

export default function QiblaPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

  const [location, setLocation] = useState<SalahLocation>(() => {
    const saved = getSalahSettings().location;
    if (saved) return saved;
    return {
      lat: 51.5074,
      lng: -0.1278,
      city: 'London',
      country: 'UK',
      timezone: 'Europe/London',
    };
  });

  const [heading, setHeading] = useState<number>(0);
  const [deviceSensorActive, setDeviceSensorActive] = useState<boolean>(false);
  const [permissionRequired, setPermissionRequired] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    'DeviceOrientationEvent' in window &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    typeof (DeviceOrientationEvent as any).requestPermission === 'function',
  );
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [isAligned, setIsAligned] = useState<boolean>(false);

  const targetHeadingRef = useRef<number>(0);
  const currentContinuousHeadingRef = useRef<number>(0);
  const dialRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const qiblaBearing = useMemo(() => {
    return calculateQiblaBearing(location.lat, location.lng);
  }, [location]);

  const distance = useMemo(() => {
    return calculateDistanceToKaaba(location.lat, location.lng);
  }, [location]);

  const cardinal = useMemo(() => {
    return getCompassDirection(qiblaBearing);
  }, [qiblaBearing]);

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

  const strokeColor = dark ? '#84A4FF' : '#204BB3';
  const tileBg = dark ? '#112047' : '#FFFFFF';

  return (
    <AppShell active="qibla" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Qibla
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              Direction of the Ka‘bah from {location.city || 'your location'}
            </p>
          </div>

          <button
            type="button"
            onClick={detectLocation}
            disabled={gpsLoading}
            className="z-pill z-pill-ghost h-10 text-xs self-start md:self-auto"
          >
            <LocateFixed className={`h-4 w-4 text-cobalt ${gpsLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{gpsLoading ? 'Locating…' : 'Use current location'}</span>
          </button>
        </header>

        {permissionRequired && (
          <div className="mb-6 z-tile p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-cobalt/40">
            <div className="text-xs">
              <strong className="text-ink font-semibold block">Enable compass sensor</strong>
              <p className="text-ink-2 mt-0.5">
                Allow motion sensor access so the Qibla dial turns with your phone.
              </p>
            </div>
            <button
              type="button"
              onClick={requestIosSensor}
              className="z-pill z-pill-primary h-9 px-4 text-xs shrink-0"
            >
              Allow sensor
            </button>
          </div>
        )}

        {/* Main 2-column layout matching 09-qibla mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start mb-8">
          {/* Zellige Patterned 8-Point Star Compass */}
          <section className="lg:col-span-7 rounded-[22px] z-pattern-glaze border border-hairline p-6 sm:p-10 flex flex-col items-center justify-center relative">
            <div className="relative my-2 grid h-72 w-72 sm:h-96 sm:w-96 place-items-center select-none">
              {/* Outer degree tick marks */}
              <svg viewBox="0 0 260 260" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
                {Array.from({ length: 24 }, (_, i) => {
                  const angle = (i * 15 * Math.PI) / 180;
                  const r1 = i % 6 === 0 ? 114 : 117;
                  const r2 = 123;
                  return (
                    <line
                      key={i}
                      x1={130 + r1 * Math.sin(angle)}
                      y1={130 - r1 * Math.cos(angle)}
                      x2={130 + r2 * Math.sin(angle)}
                      y2={130 - r2 * Math.cos(angle)}
                      stroke={strokeColor}
                      strokeOpacity={i % 6 === 0 ? 0.65 : 0.3}
                      strokeWidth={i % 6 === 0 ? 1.8 : 1.2}
                    />
                  );
                })}
              </svg>

              {/* Rotating 8-Point Star Compass Dial */}
              <div
                ref={dialRef}
                className="absolute inset-4 flex items-center justify-center will-change-transform"
                style={{ transform: `rotate(${-currentHeading}deg)` }}
              >
                <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
                  <g stroke={strokeColor} strokeWidth="2.2" strokeLinejoin="miter" fill={tileBg}>
                    <rect x="34" y="34" width="132" height="132" />
                    <rect x="34" y="34" width="132" height="132" transform="rotate(45 100 100)" />
                  </g>
                  <g fill={tileBg}>
                    <rect x="35.5" y="35.5" width="129" height="129" />
                    <rect x="35.5" y="35.5" width="129" height="129" transform="rotate(45 100 100)" />
                  </g>
                </svg>

                {/* Cardinal Points inside star */}
                <span className="absolute top-[15%] font-display text-sm font-bold text-ink">N</span>
                <span className="absolute bottom-[15%] font-display text-sm font-bold text-ink-2">S</span>
                <span className="absolute right-[15%] font-display text-sm font-bold text-ink-2">E</span>
                <span className="absolute left-[15%] font-display text-sm font-bold text-ink-2">W</span>

                {/* Ka'bah Square Marker at Qibla bearing */}
                <div
                  className="absolute inset-0 flex items-start justify-center"
                  style={{ transform: `rotate(${qiblaBearing}deg)` }}
                >
                  <div
                    className={`-mt-1 h-7 w-7 rounded-[6px] border-2 border-saffron transition-colors ${
                      isAligned ? 'bg-mint' : 'bg-cobalt-deep'
                    }`}
                    title="Ka‘bah direction"
                  />
                </div>
              </div>

              {/* Central Cobalt Needle & Saffron Center */}
              <div
                ref={needleRef}
                className="relative z-20 flex h-56 w-8 items-center justify-center will-change-transform pointer-events-none"
                style={{ transform: `rotate(${qiblaRelativeAngle}deg)` }}
              >
                <svg viewBox="0 0 40 200" className="h-full w-full" aria-hidden="true">
                  <polygon points="20,24 11,100 29,100" fill={isAligned ? 'var(--mint)' : strokeColor} />
                  <circle cx="20" cy="100" r="9" fill="#F5B400" />
                </svg>
              </div>
            </div>

            <div className="mt-4 text-center">
              <p className="font-display text-2xl font-bold text-ink tabular-nums">
                {qiblaBearing}° from north
              </p>
              <p className="mt-0.5 text-xs text-ink-2">
                {deviceSensorActive
                  ? 'Turn until the square points to the top'
                  : 'Move the dial below to preview heading'}
              </p>
            </div>

            {isAligned && (
              <div className="mt-4 rounded-[18px] bg-mint px-5 py-3 text-center text-white">
                <p className="font-display text-lg font-bold">You’re within 2°</p>
                <p className="text-xs text-white/90">Keep your phone flat and away from metal.</p>
              </div>
            )}

            {!deviceSensorActive && (
              <div className="w-full max-w-xs mt-5 flex items-center gap-3">
                <span className="text-xs text-ink-3 tabular-nums">0°</span>
                <input
                  type="range"
                  min="0"
                  max="359"
                  value={manualHeading}
                  onChange={(e) => setManualHeading(parseInt(e.target.value, 10))}
                  className="flex-1 h-1.5 accent-cobalt cursor-pointer rounded-lg bg-page"
                  aria-label="Rotate compass heading"
                />
                <span className="text-xs text-ink-3 tabular-nums">360°</span>
              </div>
            )}
          </section>

          {/* Right Info Column matching 09-qibla mockup */}
          <div className="lg:col-span-5 space-y-4">
            {/* Solid Cobalt Bearing Card */}
            <section className="rounded-[22px] bg-cobalt text-white p-6">
              <p className="text-xs text-white/75">From {location.city || 'your location'}</p>
              <h2 className="mt-1.5 font-display text-3xl font-bold leading-tight text-white">
                Face {qiblaBearing}°, {cardinal.en}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed">
                On your phone, the square turns mint when you face the Ka‘bah.
              </p>
            </section>

            {/* Details Rows Tile */}
            <section className="z-tile p-5 divide-y divide-hairline text-sm">
              <div className="flex items-center justify-between py-2.5 first:pt-0">
                <span className="text-ink-2">Your location</span>
                <span className="font-semibold text-ink">
                  {location.city}{location.country ? `, ${location.country}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-ink-2">Distance to Makkah</span>
                <span className="font-semibold text-ink tabular-nums">
                  {distance.km.toLocaleString()} km
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-ink-2">Direction</span>
                <span className="font-semibold text-ink tabular-nums">
                  {qiblaBearing}°, {cardinal.en}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 last:pb-0">
                <span className="text-ink-2">Compass sensor</span>
                <span className="font-semibold text-ink">
                  {deviceSensorActive ? 'Active' : 'Desktop preview'}
                </span>
              </div>
            </section>

            {!deviceSensorActive && (
              <div className="z-tile p-4 flex items-start gap-3">
                <KhatamStar state="next" size={20} className="mt-0.5 shrink-0" />
                <div className="text-xs text-ink-2 leading-relaxed">
                  <strong className="text-ink block font-semibold">No compass on this computer</strong>
                  Open Dhikrly on your phone for live sensor rotation, or face {qiblaBearing}° ({cardinal.en}) using landmarks.
                </div>
              </div>
            )}

            {/* City Selector Tile */}
            <section className="z-tile p-5">
              <h3 className="font-display text-base font-semibold text-ink mb-3">
                Switch city
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                {POPULAR_CITIES.map((c) => {
                  const isCur = location.city?.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleCitySelect(c)}
                      className={`text-left p-2.5 rounded-[12px] border text-xs transition-colors cursor-pointer ${
                        isCur
                          ? 'border-cobalt bg-cobalt-soft font-semibold text-ink'
                          : 'border-hairline bg-page text-ink hover:border-cobalt/40'
                      }`}
                    >
                      <span className="block font-medium truncate">{c.name}</span>
                      <span className="block text-[10px] text-ink-3 truncate">{c.country}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="z-tile p-4 flex items-start gap-3">
              <Info className="h-4 w-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-ink-2">
                <strong className="text-ink">Tip:</strong> Hold your phone flat and away from magnets or metal tables. Move it in a figure-8 to calibrate.
              </p>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
