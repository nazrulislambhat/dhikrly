'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import AppShell from '@/components/AppShell';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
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
  const [dark, setDark] = useState<boolean>(false);
  const [darkHydrated, setDarkHydrated] = useState<boolean>(false);

  const [location, setLocation] = useState<SalahLocation>({
    lat: 51.5074,
    lng: -0.1278,
    city: 'London',
    country: 'UK',
    timezone: 'Europe/London',
  });

  const [heading, setHeading] = useState<number>(0); // Current device direction (0-360)
  const [deviceSensorActive, setDeviceSensorActive] = useState<boolean>(false);
  const [permissionRequired, setPermissionRequired] = useState<boolean>(false);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [showCalibrationHelp, setShowCalibrationHelp] = useState<boolean>(false);
  const [isAligned, setIsAligned] = useState<boolean>(false);
  void showCalibrationHelp;
  void setShowCalibrationHelp;

  const targetHeadingRef = useRef<number>(0);
  const currentContinuousHeadingRef = useRef<number>(0);
  const dialRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedDark = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
    const savedLoc = getSalahSettings().location;
    queueMicrotask(() => {
      setDark(savedDark);
      if (savedLoc) setLocation(savedLoc);
      setDarkHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!darkHydrated) return;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark, darkHydrated]);

  // Qibla bearing from user's current location to Kaaba
  const qiblaBearing = useMemo(() => {
    return calculateQiblaBearing(location.lat, location.lng);
  }, [location]);

  // Distance to Kaaba
  const distance = useMemo(() => {
    return calculateDistanceToKaaba(location.lat, location.lng);
  }, [location]);

  // Compass cardinal direction
  const cardinal = useMemo(() => {
    return getCompassDirection(qiblaBearing);
  }, [qiblaBearing]);

  // The active heading to display (sensor or manual slider)
  const currentHeading = deviceSensorActive ? heading : manualHeading;

  // The needle angle pointing directly toward Kaaba
  const qiblaRelativeAngle = (qiblaBearing - currentHeading + 360) % 360;

  // Haptic feedback when device aligns with Qibla
  const hasVibratedRef = useRef(false);
  useEffect(() => {
    if (isAligned && !hasVibratedRef.current) {
      hasVibratedRef.current = true;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([40, 50, 60]);
        } catch {
          // Ignore
        }
      }
    } else if (!isAligned) {
      hasVibratedRef.current = false;
    }
  }, [isAligned]);

  // Setup DeviceOrientation listener (single source to prevent double-event conflicts)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'DeviceOrientationEvent' in window &&
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      typeof (DeviceOrientationEvent as any).requestPermission === 'function'
    ) {
      queueMicrotask(() => setPermissionRequired(true));
    }

    let absoluteActive = false;

    const handleAbsoluteOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null && typeof e.alpha === 'number') {
        absoluteActive = true;
        // Standard Android / Web absolute orientation (alpha is counter-clockwise)
        const compass = (360 - e.alpha) % 360;
        targetHeadingRef.current = compass;
        setDeviceSensorActive(true);
      }
    };

    const handleStandardOrientation = (e: DeviceOrientationEvent) => {
      if (absoluteActive) return; // Don't fight with absolute sensor

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const webkitCompass = (e as any).webkitCompassHeading;
      if (typeof webkitCompass === 'number' && !isNaN(webkitCompass)) {
        // iOS Safari gives direct clockwise heading (0-360)
        targetHeadingRef.current = webkitCompass;
        setDeviceSensorActive(true);
      } else if (e.alpha !== null && typeof e.alpha === 'number') {
        const compass = (360 - e.alpha) % 360;
        targetHeadingRef.current = compass;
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

  // Physics animation loop: continuous angle unwrapping + adaptive Exponential Moving Average (EMA) damping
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

      // Deadband: ignore sensor micro-tremors < 0.25° when phone is held steady
      if (Math.abs(diff) > 0.25) {
        // Adaptive EMA filter:
        // Responsive tracking when device turns quickly (> 18° delta)
        // Heavy, stable, liquid-damped feel when steady or fine-turning (0.09)
        const alpha = Math.abs(diff) > 18 ? 0.22 : 0.09;
        currentContinuousHeadingRef.current += diff * alpha;
      }

      const continuousHeading = currentContinuousHeadingRef.current;
      const normalizedHeading = ((continuousHeading % 360) + 360) % 360;

      // Update rotating dial in DOM at native refresh rate (60/120Hz)
      if (dialRef.current) {
        dialRef.current.style.transform = `rotate(${-continuousHeading}deg)`;
      }

      // Update central needle in DOM pointing towards Kaaba
      const needleAngle = qiblaBearing - continuousHeading;
      if (needleRef.current) {
        needleRef.current.style.transform = `rotate(${needleAngle}deg)`;
      }

      // Alignment check (within 3.5° of Kaaba)
      const angleDiffToQibla = Math.abs((((qiblaBearing - normalizedHeading + 540) % 360) - 180));
      const aligned = angleDiffToQibla <= 3.5;

      // Throttle React state updates to 20fps (every 50ms) to avoid re-render thrashing
      if (time - lastStateTime > 50) {
        lastStateTime = time;
        setHeading(normalizedHeading);
        setIsAligned(aligned);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [deviceSensorActive, manualHeading, qiblaBearing]);

  const requestIosSensor = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = await (DeviceOrientationEvent as any).requestPermission();
        if (res === 'granted') {
          setPermissionRequired(false);
          setDeviceSensorActive(true);
        }
      } catch {
        // Permission denied
      }
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLoc: SalahLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          city: 'Current Location',
          country: '',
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

  const cardClass = 'pk-frame bg-bg-raised';

  return (
    <AppShell active="qibla" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),1200px)] px-2 py-6 sm:py-8 lg:px-4">
        {/* Header */}
        <header className="mb-6 flex flex-col justify-between gap-4 border-b border-line pb-5 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <InlayFlower tone="lapis" size={20} />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                High-Precision Qibla Compass
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Qibla Direction
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-ink-3">
              Face the Sacred Mosque (Al-Masjid Al-Ḥarām) from anywhere on earth using spherical trigonometry and device orientation sensors.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={detectLocation}
              disabled={gpsLoading}
              className="pk-btn pk-btn--primary min-h-[44px] px-4 text-xs disabled:opacity-60"
            >
              <span>{gpsLoading ? 'Locating…' : 'Use GPS Location'}</span>
            </button>
          </div>
        </header>

        {/* Permission Request for iOS Safari */}
        {permissionRequired && (
          <div className="mb-6 flex flex-col items-center justify-between gap-3 border border-lapis bg-lapis-wash p-4 sm:flex-row">
            <div className="text-xs">
              <strong className="font-medium text-ink">Enable Compass Motion Sensors</strong>
              <p className="mt-0.5 text-ink-3">
                iOS requires permission to access your device’s magnetometer for live compass orientation.
              </p>
            </div>
            <button
              type="button"
              onClick={requestIosSensor}
              className="pk-btn pk-btn--primary min-h-[44px] shrink-0 px-4 text-xs"
            >
              Grant Sensor Access
            </button>
          </div>
        )}

        {/* Main Compass Rose Display */}
        <div className="mb-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Compass Visualizer Column (7 cols) */}
          <section
            className={`${cardClass} pk-frame--raised relative flex flex-col items-center justify-center overflow-hidden p-6 sm:p-10 lg:col-span-7 ${
              isAligned ? 'border-malachite' : ''
            }`}
          >
            {/* Alignment status banner */}
            <div className="mb-6 flex items-center justify-center">
              {isAligned ? (
                <div className="border border-malachite bg-malachite px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-on-accent">
                  Facing the Holy Ka’bah
                </div>
              ) : (
                <div className="border border-line bg-bg px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
                  Align needle toward the Ka’bah
                </div>
              )}
            </div>

            {/* Marble & Inlay Compass Rose */}
            <div className="relative my-4 grid h-80 w-80 select-none place-items-center sm:h-96 sm:w-96">
              {/* Outer Rings */}
              <div className="absolute inset-0 rounded-full border-2 border-line-strong bg-bg" />
              <div className="absolute inset-3 rounded-full border border-dashed border-line" />

              {/* Rotating Compass Dial with Cardinals */}
              <div
                ref={dialRef}
                className="will-change-transform absolute inset-6 flex items-center justify-center rounded-full"
                style={{ transform: `rotate(${-currentHeading}deg)` }}
              >
                <span className="absolute top-2 font-mono text-xs font-medium text-carnelian">
                  N <span className="font-arabic text-[10px]">(شمال)</span>
                </span>
                <span className="absolute bottom-2 font-mono text-xs text-ink-3">
                  S <span className="font-arabic text-[10px]">(جنوب)</span>
                </span>
                <span className="absolute right-2 font-mono text-xs text-ink-3">
                  E <span className="font-arabic text-[10px]">(شرق)</span>
                </span>
                <span className="absolute left-2 font-mono text-xs text-ink-3">
                  W <span className="font-arabic text-[10px]">(غرب)</span>
                </span>

                {/* Kaaba Target Marker on the Dial */}
                <div
                  className="absolute inset-0 flex items-start justify-center"
                  style={{ transform: `rotate(${qiblaBearing}deg)` }}
                >
                  <div className="-mt-3.5 flex flex-col items-center">
                    <div
                      className="grid h-8 w-8 place-items-center border border-jasper bg-ink"
                      title="Holy Ka’bah"
                    >
                      <span className="h-2.5 w-5 border-t-2 border-jasper" />
                    </div>
                    <span className="mt-1 border border-line bg-bg-raised px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lapis">
                      Qibla
                    </span>
                  </div>
                </div>
              </div>

              {/* Central Needle pointing to Kaaba relative to device heading */}
              <div
                ref={needleRef}
                className="will-change-transform relative z-20 flex h-64 w-8 items-center justify-center"
                style={{ transform: `rotate(${qiblaRelativeAngle}deg)` }}
              >
                {/* Top Arrow */}
                <div
                  className={`h-0 w-0 border-b-[90px] border-l-[12px] border-r-[12px] border-l-transparent border-r-transparent transition-colors ${
                    isAligned ? 'border-b-malachite' : 'border-b-lapis'
                  }`}
                />
                {/* Center Pivot Gem */}
                <div className="absolute left-1/2 top-1/2 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-carnelian bg-jasper">
                  <div className="h-2 w-2 rounded-full bg-bg" />
                </div>
                {/* Bottom Tail */}
                <div className="absolute top-1/2 h-0 w-0 border-l-[10px] border-r-[10px] border-t-[80px] border-l-transparent border-r-transparent border-t-line-strong" />
              </div>
            </div>

            {/* Heading Angle Indicator */}
            <div className="mt-4 text-center">
              <span className="font-display text-3xl font-medium tabular-nums text-ink">
                {Math.round(currentHeading)}°
              </span>
              <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                {deviceSensorActive ? 'Live Sensor Heading' : 'Simulated Heading (Desktop Mode)'}
              </span>
            </div>

            {/* Slider for Desktop / Manual adjustment */}
            {!deviceSensorActive && (
              <div className="mt-4 flex w-full max-w-xs items-center gap-3">
                <span className="font-mono text-xs text-ink-3">0°</span>
                <input
                  type="range"
                  min="0"
                  max="359"
                  value={manualHeading}
                  onChange={(e) => setManualHeading(parseInt(e.target.value, 10))}
                  className="h-1.5 flex-1 cursor-pointer accent-[var(--lapis)]"
                  aria-label="Rotate compass heading"
                />
                <span className="font-mono text-xs text-ink-3">360°</span>
              </div>
            )}
          </section>

          {/* Details & Location Selection Column (5 cols) */}
          <div className="space-y-4 lg:col-span-5">
            {/* Location & Qibla Stats Card */}
            <section className={`${cardClass} p-6`}>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                    Current Location
                  </span>
                  <h2 className="mt-0.5 font-display text-xl font-medium text-ink">
                    {location.city || `${location.lat.toFixed(2)}°, ${location.lng.toFixed(2)}°`}
                  </h2>
                </div>
                <span className="pk-badge pk-badge--lapis font-mono">
                  {qiblaBearing}° {cardinal.en}
                </span>
              </div>

              <div className="mb-4 grid grid-cols-2 border border-line bg-bg">
                <div className="border-r border-line p-3.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Bearing
                  </span>
                  <span className="mt-1 block font-display text-2xl font-medium tabular-nums text-ink">
                    {qiblaBearing}°
                  </span>
                  <span className="font-arabic text-xs text-lapis" dir="rtl" lang="ar">
                    {cardinal.ar}
                  </span>
                </div>

                <div className="p-3.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Distance to Ka’bah
                  </span>
                  <span className="mt-1 block font-display text-2xl font-medium tabular-nums text-ink">
                    {distance.km.toLocaleString()} km
                  </span>
                  <span className="font-mono text-[10px] text-ink-3">
                    ~{distance.miles.toLocaleString()} mi
                  </span>
                </div>
              </div>

              <VineDivider variant="card" className="mb-3" />

              <p className="font-mono text-[11px] text-ink-3">
                Coordinates: {location.lat.toFixed(4)}°N, {location.lng.toFixed(4)}°E · Holy Ka’bah: 21.4225°N, 39.8262°E
              </p>
            </section>

            {/* Popular City Selector */}
            <section className={`${cardClass} p-6`}>
              <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                Select City Preset
              </h3>

              <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                {POPULAR_CITIES.map((c) => {
                  const isCur = location.city?.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleCitySelect(c)}
                      className={`min-h-[44px] border p-2.5 text-left text-xs transition-colors ${
                        isCur
                          ? 'border-lapis bg-lapis-wash text-lapis'
                          : 'border-line bg-bg text-ink hover:border-line-strong'
                      }`}
                    >
                      <span className="block font-medium">{c.name}</span>
                      <span className="block truncate font-mono text-[10px] text-ink-3">
                        {c.country}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Accuracy & Calibration Guide */}
            <section className={`${cardClass} p-5 text-xs leading-relaxed text-ink-3`}>
              <strong className="font-medium text-ink">Calibration Tip: </strong>
              Keep your phone flat (horizontal) and away from metal objects or laptops. If the compass drifts, move your device in a smooth figure-8 motion.
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
