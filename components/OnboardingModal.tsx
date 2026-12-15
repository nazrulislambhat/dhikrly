'use client';

import { useState } from 'react';
import {
  CloseOutlineIcon,
  CheckOutlineIcon,
  SearchOutlineIcon,
} from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import type { SalahLocation, CalcMethod, SalahSettings } from '@/types/salah';
import { loadSalah, saveSalah, saveSalahSettings, getSalahSettings } from '@/lib/salahStorage';
import { requestNotificationPermission } from '@/lib/azanNotificationService';

interface OnboardingModalProps {
  dark: boolean;
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const POPULAR_CITIES: SalahLocation[] = [
  { lat: 21.3891, lng: 39.8579, city: 'Makkah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
  { lat: 24.4672, lng: 39.615, city: 'Madinah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
  { lat: 51.5074, lng: -0.1278, city: 'London', country: 'UK', timezone: 'Europe/London' },
  { lat: 40.7128, lng: -74.006, city: 'New York', country: 'USA', timezone: 'America/New_York' },
  { lat: 25.2048, lng: 55.2708, city: 'Dubai', country: 'UAE', timezone: 'Asia/Dubai' },
  { lat: 41.0082, lng: 28.9784, city: 'Istanbul', country: 'Turkey', timezone: 'Europe/Istanbul' },
  { lat: 28.6139, lng: 77.209, city: 'Delhi', country: 'India', timezone: 'Asia/Kolkata' },
  { lat: 24.8607, lng: 67.0011, city: 'Karachi', country: 'Pakistan', timezone: 'Asia/Karachi' },
  { lat: 23.8103, lng: 90.4125, city: 'Dhaka', country: 'Bangladesh', timezone: 'Asia/Dhaka' },
  { lat: 3.139, lng: 101.6869, city: 'Kuala Lumpur', country: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
  { lat: 43.6532, lng: -79.3832, city: 'Toronto', country: 'Canada', timezone: 'America/Toronto' },
  { lat: -33.8688, lng: 151.2093, city: 'Sydney', country: 'Australia', timezone: 'Australia/Sydney' },
];

const CALC_METHODS: { id: CalcMethod; label: string; desc: string }[] = [
  { id: 'Karachi', label: 'Univ. of Islamic Sciences, Karachi', desc: 'Default for South Asia' },
  { id: 'MuslimWorldLeague', label: 'Muslim World League (MWL)', desc: 'Standard for Europe & Global' },
  { id: 'NorthAmerica', label: 'ISNA (North America)', desc: 'Standard for USA & Canada' },
  { id: 'UmmAlQura', label: 'Umm Al-Qura (Makkah)', desc: 'Standard for Saudi Arabia & Gulf' },
  { id: 'Egyptian', label: 'Egyptian General Authority', desc: 'Standard for Africa & Arab world' },
];

export default function OnboardingModal({
  isOpen,
  onClose,
  onComplete,
}: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedLocation, setSelectedLocation] = useState<SalahLocation | null>(null);
  const [asrMethod, setAsrMethod] = useState<'Standard' | 'Hanafi'>('Standard');
  const [calcMethod, setCalcMethod] = useState<CalcMethod>('Karachi');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [locatingError, setLocatingError] = useState('');

  if (!isOpen) return null;

  const filteredCities = searchQuery.trim().length > 1
    ? POPULAR_CITIES.filter(
        (c) =>
          c.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.country.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : POPULAR_CITIES;

  const handleGPSDetect = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocatingError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setLocatingError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lng } = pos.coords;
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          let city = 'Current Location';
          let country = '';

          // Try reverse geocode via BigDataCloud or fallback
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
            // Fallback
          }

          const loc: SalahLocation = { lat, lng, city, country, timezone };
          setSelectedLocation(loc);
          setIsLocating(false);
        } catch {
          setIsLocating(false);
          setLocatingError('Could not resolve location coordinates.');
        }
      },
      (err) => {
        setIsLocating(false);
        setLocatingError(
          err.code === 1
            ? 'Location access was declined. Select a city below.'
            : 'Could not retrieve your GPS location. Pick a city below.'
        );
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const handleFinish = async () => {
    const current = getSalahSettings();
    const updated: SalahSettings = {
      ...current,
      location: selectedLocation || current.location || POPULAR_CITIES[0],
      calcMethod,
      asrMethod,
    };
    saveSalahSettings(updated);

    // Prompt for notifications in background if supported
    try {
      await requestNotificationPermission();
    } catch {
      // Non-blocking
    }

    localStorage.setItem('dhikrly_onboarding_completed_v1', 'true');
    window.dispatchEvent(new Event('dhikrly:salah-logs-updated'));
    onComplete();
  };

  const handleSkip = () => {
    localStorage.setItem('dhikrly_onboarding_completed_v1', 'true');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-3 sm:p-5"
    >
      <div className="pk-frame pk-frame--raised relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden bg-bg-raised text-ink shadow-overlay">
        {/* Header */}
        <div className="relative shrink-0 border-b border-line bg-bg px-5 py-5 sm:px-7 sm:py-6">
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip setup"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="mb-2 flex items-center gap-2.5 pr-12">
            <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
              Welcome to Dhikrly
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              · Step {step} of 2
            </span>
          </div>

          <h2 id="onboarding-title" className="font-display text-2xl font-medium text-ink">
            {step === 1 ? 'Calibrate Your Prayer Times' : 'Madhhab & Jurisprudence'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-3 sm:text-sm">
            {step === 1
              ? 'Dhikrly calculates astronomical prayer times and accepted du‘ā windows locally on your device.'
              : 'Choose your calculation standard and ‘Asr method to ensure conformity with your local masjid.'}
          </p>
        </div>

        {/* Content Body */}
        <div className="space-y-4 overflow-y-auto p-4 text-xs sm:p-6 sm:text-sm">
          {step === 1 ? (
            <div className="space-y-4">
              {/* GPS Auto-Detect Button */}
              <button
                type="button"
                onClick={handleGPSDetect}
                disabled={isLocating}
                className="pk-btn pk-btn--primary min-h-[44px] w-full disabled:opacity-60"
              >
                <span>
                  {isLocating
                    ? 'Detecting your GPS location…'
                    : selectedLocation
                      ? `Current: ${selectedLocation.city}, ${selectedLocation.country}`
                      : 'Auto-Detect My Location (GPS)'}
                </span>
              </button>

              {locatingError && (
                <p className="text-center text-xs font-medium text-carnelian">
                  {locatingError}
                </p>
              )}

              {/* City Search Bar */}
              <div className="relative">
                <SearchOutlineIcon
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Or search your city (e.g. London, Toronto, Dubai)…"
                  className="pk-field__input w-full pl-10 pr-4 text-xs sm:text-sm"
                />
              </div>

              {/* Popular City Grid */}
              <div>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Popular Hubs
                </p>
                <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                  {filteredCities.map((city) => {
                    const isSelected =
                      selectedLocation?.city === city.city &&
                      selectedLocation?.country === city.country;
                    return (
                      <button
                        key={`${city.city}-${city.country}`}
                        type="button"
                        onClick={() => setSelectedLocation(city)}
                        className={`flex min-h-[44px] items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-lapis bg-lapis-wash font-medium text-lapis'
                            : 'border-line bg-bg text-ink hover:border-line-strong hover:bg-bg-sunken'
                        }`}
                      >
                        <span className="truncate">{city.city}</span>
                        {isSelected && (
                          <CheckOutlineIcon className="ml-1 h-3.5 w-3.5 shrink-0 text-lapis" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Asr Madhhab */}
              <div>
                <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  ‘Asr Calculation (Madhhab)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAsrMethod('Standard')}
                    className={`min-h-[44px] border p-3 text-left transition-colors ${
                      asrMethod === 'Standard'
                        ? 'border-lapis bg-lapis-wash text-lapis'
                        : 'border-line bg-bg text-ink hover:border-line-strong'
                    }`}
                  >
                    <p className="text-xs font-medium sm:text-sm">Standard (Jamhoor)</p>
                    <p className="mt-0.5 text-[11px] text-ink-3">Shāfi‘ī, Mālikī, Ḥanbalī (Shadow 1×)</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAsrMethod('Hanafi')}
                    className={`min-h-[44px] border p-3 text-left transition-colors ${
                      asrMethod === 'Hanafi'
                        ? 'border-lapis bg-lapis-wash text-lapis'
                        : 'border-line bg-bg text-ink hover:border-line-strong'
                    }`}
                  >
                    <p className="text-xs font-medium sm:text-sm">Ḥanafī</p>
                    <p className="mt-0.5 text-[11px] text-ink-3">Later ‘Asr (Shadow 2×)</p>
                  </button>
                </div>
              </div>

              {/* Calculation Authority */}
              <div>
                <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Calculation Method
                </label>
                <div className="space-y-1.5">
                  {CALC_METHODS.map((m) => {
                    const isSelected = calcMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCalcMethod(m.id)}
                        className={`flex min-h-[44px] w-full items-center justify-between border px-3 py-2.5 text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-lapis bg-lapis-wash text-lapis'
                            : 'border-line bg-bg text-ink hover:border-line-strong'
                        }`}
                      >
                        <div>
                          <p className="font-medium">{m.label}</p>
                          <p className="text-[11px] text-ink-3">{m.desc}</p>
                        </div>
                        {isSelected && (
                          <CheckOutlineIcon className="h-4 w-4 shrink-0 text-lapis" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex shrink-0 items-center justify-between border-t border-line bg-bg px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleSkip}
            className="min-h-[44px] px-2 text-xs text-ink-3 transition-colors hover:text-ink"
          >
            Skip for now
          </button>

          <div className="flex items-center gap-2">
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="pk-btn min-h-[44px] px-4 text-xs"
              >
                Back
              </button>
            )}

            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="pk-btn pk-btn--primary min-h-[44px] px-5 text-xs"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="pk-btn pk-btn--primary min-h-[44px] px-5 text-xs"
              >
                Enter Dhikrly
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

