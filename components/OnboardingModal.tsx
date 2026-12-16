'use client';

import { useState } from 'react';
import { LocateFixed, Search, X, ArrowRight } from 'lucide-react';
import type { SalahLocation, CalcMethod, SalahSettings } from '@/types/salah';
import { loadSalah, saveSalah, saveSalahSettings, getSalahSettings } from '@/lib/salahStorage';
import { requestNotificationPermission } from '@/lib/azanNotificationService';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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
  { id: 'Karachi', label: 'University of Islamic Sciences, Karachi', desc: 'Common in South Asia' },
  { id: 'MuslimWorldLeague', label: 'Muslim World League', desc: 'Standard in Europe and globally' },
  { id: 'NorthAmerica', label: 'ISNA, North America', desc: 'Used in the US and Canada' },
  { id: 'UmmAlQura', label: 'Umm al-Qurā, Makkah', desc: 'Used in Saudi Arabia' },
  { id: 'Egyptian', label: 'Egyptian General Authority', desc: 'Used in Africa and the Arab world' },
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
          c.country.toLowerCase().includes(searchQuery.toLowerCase()),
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

          try {
            const bdcRes = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            );
            if (bdcRes.ok) {
              const bdcData = await bdcRes.json();
              city = bdcData.city || bdcData.locality || bdcData.principalSubdivision || city;
              country = bdcData.countryName || '';
            }
          } catch {}

          setSelectedLocation({ lat, lng, city, country, timezone });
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
            ? 'Location permission declined. Choose a city below.'
            : 'Could not read GPS location. Choose a city below.',
        );
      },
      { timeout: 10000, enableHighAccuracy: false },
    );
  };

  const handleFinish = () => {
    const existing = getSalahSettings();
    const updated: SalahSettings = {
      ...existing,
      location: selectedLocation || existing.location || POPULAR_CITIES[2],
      asrMethod,
      calcMethod,
    };
    saveSalahSettings(updated);

    try {
      window.localStorage.setItem('dhikrly_onboarding_completed_v1', 'true');
    } catch {}

    requestNotificationPermission().catch(() => {});
    onComplete();
    onClose();
  };

  const handleSkip = () => {
    try {
      window.localStorage.setItem('dhikrly_onboarding_completed_v1', 'true');
    } catch {}
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 overflow-y-auto"
    >
      <div className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-[22px] border border-hairline bg-tile text-ink shadow-dialog overflow-hidden">
        {/* Patterned Zellige top band (matching 22-dialogs mockup) */}
        <div className="relative h-24 z-pattern-cobalt shrink-0 flex items-start justify-end p-3">
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip setup"
            className="grid h-8 w-8 place-items-center rounded-full bg-cobalt-deep/85 text-white hover:bg-cobalt-deep transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Heading Block */}
        <div className="px-6 pt-5 pb-2 shrink-0">
          <p className="text-xs font-medium text-ink-3">Step {step} of 2</p>
          <h2 id="onboarding-title" className="mt-1 font-display text-2xl font-bold text-ink">
            {step === 1 ? 'Where should we work out prayer times?' : 'How should we work out prayer times?'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">
            {step === 1
              ? 'Used only on your device to calculate astronomical prayer times and the Qibla.'
              : 'Pick the method closest to masjids near you. You can change it later in Settings.'}
          </p>
        </div>

        {/* Content Body */}
        <div className="px-6 py-4 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {step === 1 ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGPSDetect}
                disabled={isLocating}
                className="z-pill z-pill-primary w-full h-11 justify-center text-xs disabled:opacity-60"
              >
                <LocateFixed className={`h-4 w-4 ${isLocating ? 'animate-spin' : ''}`} />
                <span>
                  {isLocating
                    ? 'Detecting location…'
                    : selectedLocation
                      ? `Selected: ${selectedLocation.city}${selectedLocation.country ? `, ${selectedLocation.country}` : ''}`
                      : 'Use current location'}
                </span>
              </button>

              {locatingError && (
                <p className="text-xs text-garnet text-center font-medium">{locatingError}</p>
              )}

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Or search your city…"
                  className="w-full rounded-[14px] border border-hairline bg-page pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-ink-3 mb-2">Cities</p>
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
                        className={`flex items-center justify-between p-2.5 rounded-[12px] border text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-cobalt bg-cobalt-soft font-semibold text-ink'
                            : 'border-hairline bg-page text-ink-2 hover:text-ink'
                        }`}
                      >
                        <span className="truncate">{city.city}</span>
                        {isSelected && <KhatamStar state="prayed" size={14} className="shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink-3 mb-2">
                  ‘Asr calculation
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAsrMethod('Standard')}
                    className={`p-3.5 rounded-[14px] border text-left transition-colors cursor-pointer ${
                      asrMethod === 'Standard'
                        ? 'border-cobalt bg-cobalt-soft text-ink'
                        : 'border-hairline bg-page text-ink-2'
                    }`}
                  >
                    <p className="font-semibold text-sm text-ink">Standard</p>
                    <p className="text-xs text-ink-3 mt-0.5">Shāfi‘ī, Mālikī, Ḥanbalī</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAsrMethod('Hanafi')}
                    className={`p-3.5 rounded-[14px] border text-left transition-colors cursor-pointer ${
                      asrMethod === 'Hanafi'
                        ? 'border-cobalt bg-cobalt-soft text-ink'
                        : 'border-hairline bg-page text-ink-2'
                    }`}
                  >
                    <p className="font-semibold text-sm text-ink">Ḥanafī</p>
                    <p className="text-xs text-ink-3 mt-0.5">Later ‘Asr time</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-3 mb-2">
                  Authority
                </label>
                <div className="space-y-2">
                  {CALC_METHODS.map((m) => {
                    const isSelected = calcMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCalcMethod(m.id)}
                        className={`w-full flex items-center gap-3 p-3 rounded-[14px] border text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-cobalt bg-cobalt-soft text-ink'
                            : 'border-hairline bg-page text-ink-2 hover:text-ink'
                        }`}
                      >
                        <KhatamStar state={isSelected ? 'prayed' : 'later'} size={18} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm text-ink">{m.label}</p>
                          <p className="text-xs text-ink-3">{m.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-hairline bg-tile flex items-center justify-between shrink-0">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-medium text-cobalt hover:underline cursor-pointer"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSkip}
              className="text-xs font-medium text-ink-3 hover:text-ink cursor-pointer"
            >
              Skip
            </button>
          )}

          {step === 1 ? (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="z-pill z-pill-primary h-10 px-5 text-xs"
            >
              <span>Continue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="z-pill z-pill-primary h-10 px-5 text-xs"
            >
              <span>Continue</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
