'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  Compass,
  Globe,
  LocateFixed,
  MapPin,
  MoonStar,
  Search,
  Sparkles,
  X,
  ArrowRight,
} from 'lucide-react';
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
  dark,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto backdrop-blur-md bg-black/60 animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          dark
            ? 'bg-[#101b17] border-emerald-500/30 text-stone-100 shadow-[0_0_50px_rgba(10,30,22,0.8)]'
            : 'bg-white border-emerald-500/30 text-stone-900 shadow-2xl'
        }`}
      >
        {/* Header Header */}
        <div className="relative bg-gradient-to-r from-emerald-900 via-[#133c30] to-emerald-950 px-5 py-5 sm:px-7 sm:py-6 text-white shrink-0">
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip setup"
            className="absolute top-4 right-4 grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              <Sparkles className="h-3 w-3 text-amber-300" />
              <span>Welcome to Dhikrly</span>
            </span>
            <span className="text-xs text-stone-300">· Step {step} of 2</span>
          </div>

          <h2 id="onboarding-title" className="font-serif text-xl sm:text-2xl font-bold text-amber-100">
            {step === 1 ? 'Calibrate Your Prayer Times' : 'Madhhab & Jurisprudence'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-200/90 leading-relaxed">
            {step === 1
              ? 'Dhikrly calculates astronomical prayer times and accepted du‘ā windows locally on your device.'
              : 'Choose your calculation standard and ‘Asr method to ensure exact conformity with your local masjid.'}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {step === 1 ? (
            <div className="space-y-4">
              {/* GPS Auto-Detect Button */}
              <button
                type="button"
                onClick={handleGPSDetect}
                disabled={isLocating}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-800 dark:bg-emerald-700 text-white p-3.5 font-bold shadow-sm hover:bg-emerald-700 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                <LocateFixed className={`h-4 w-4 ${isLocating ? 'animate-spin' : ''}`} />
                <span>
                  {isLocating
                    ? 'Detecting your GPS location…'
                    : selectedLocation
                    ? `Current: ${selectedLocation.city}, ${selectedLocation.country}`
                    : 'Auto-Detect My Location (GPS)'}
                </span>
              </button>

              {locatingError && (
                <p className="text-xs text-amber-600 dark:text-amber-400 text-center font-medium">
                  {locatingError}
                </p>
              )}

              {/* City Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Or search your city (e.g. London, Toronto, Dubai)…"
                  className="w-full rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[var(--app-ink)] outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              {/* Popular City Grid */}
              <div>
                <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
                  Popular Islamic Hubs
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {filteredCities.map((city) => {
                    const isSelected =
                      selectedLocation?.city === city.city &&
                      selectedLocation?.country === city.country;
                    return (
                      <button
                        key={`${city.city}-${city.country}`}
                        type="button"
                        onClick={() => setSelectedLocation(city)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all text-xs ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-800 dark:text-emerald-300'
                            : 'border-[var(--app-line)] bg-[var(--app-surface)] hover:bg-black/5 dark:hover:bg-white/5 text-[var(--app-ink)]'
                        }`}
                      >
                        <span className="truncate">{city.city}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 ml-1" />}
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
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  ‘Asr Calculation (Madhhab)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAsrMethod('Standard')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      asrMethod === 'Standard'
                        ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-800 dark:text-emerald-300'
                        : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-ink)]'
                    }`}
                  >
                    <p className="font-bold text-xs sm:text-sm">Standard (Jamhoor)</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">Shāfi‘ī, Mālikī, Ḥanbalī (Shadow 1x)</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAsrMethod('Hanafi')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      asrMethod === 'Hanafi'
                        ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-800 dark:text-emerald-300'
                        : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-ink)]'
                    }`}
                  >
                    <p className="font-bold text-xs sm:text-sm">Ḥanafī</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">Later ‘Asr (Shadow 2x)</p>
                  </button>
                </div>
              </div>

              {/* Calculation Authority */}
              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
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
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-800 dark:text-emerald-300'
                            : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-ink)]'
                        }`}
                      >
                        <div>
                          <p className="font-bold">{m.label}</p>
                          <p className="text-[10px] text-stone-500">{m.desc}</p>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-emerald-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 sm:p-5 border-t border-[var(--app-line)] bg-[var(--app-surface)] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-semibold text-stone-500 hover:text-[var(--app-ink)] transition-colors"
          >
            Skip for now
          </button>

          <div className="flex items-center gap-2">
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-[var(--app-line)] px-3 py-2 text-xs font-semibold text-[var(--app-ink)]"
              >
                Back
              </button>
            )}

            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-bold shadow-sm transition-all"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-900 text-white px-5 py-2.5 text-xs font-extrabold shadow-md hover:opacity-95 transition-all"
              >
                <Check className="h-4 w-4" />
                <span>Enter Dhikrly</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

