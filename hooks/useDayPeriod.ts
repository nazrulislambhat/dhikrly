'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculatePrayerTimes } from '@/lib/prayerTimes';
import { getSalahSettings } from '@/lib/salahStorage';
import { getEffectiveLocation } from '@/lib/dailySanctuary';
import {
  getActiveFridayKhutbahTime,
  getSidebarFollowsTime,
  resolveDayPeriod,
  setSidebarFollowsTime as persistSidebarFollowsTime,
  type DayPeriodState,
} from '@/lib/dayPeriod';
import type { PrayerTimesResult, SalahLocation } from '@/types/salah';

function getCalendarKey(date: Date, timezone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function isTransitionBlocked(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return true;
  if ((window as unknown as { __dhikrlyAudioPlaying?: boolean }).__dhikrlyAudioPlaying) {
    return true;
  }
  const audios = document.querySelectorAll('audio');
  for (const audio of audios) {
    if (!audio.paused && !audio.ended) return true;
  }
  return false;
}

export interface UseDayPeriodResult extends DayPeriodState {
  /** Whether the setting "Sidebar follows the time" is enabled (on by default). */
  sidebarFollowsTime: boolean;
  /** Toggle or set "Sidebar follows the time". */
  setSidebarFollowsTime: (enabled: boolean) => void;
  /** Current prayer times for today (when resolved). */
  todayTimes: PrayerTimesResult | null;
  /** Current effective location. */
  location: SalahLocation;
  /** True after initial client prayer times resolve. */
  ready: boolean;
}

const FALLBACK_LOCATION: SalahLocation = {
  lat: 21.4225,
  lng: 39.8262,
  city: 'Makkah',
  country: 'Saudi Arabia',
  timezone: 'Asia/Riyadh',
};

function buildFallbackTimes(now: Date): PrayerTimesResult {
  const mk = (h: number, m: number) => {
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    return d;
  };
  return {
    fajr: mk(5, 12),
    sunrise: mk(6, 30),
    dhuhr: mk(12, 15),
    asr: mk(15, 34),
    maghrib: mk(17, 56),
    isha: mk(19, 13),
    lastThirdOfNight: mk(2, 47),
  };
}

export function useDayPeriod(): UseDayPeriodResult {
  const [sidebarFollowsTime, setSidebarFollowsTimeState] = useState<boolean>(() =>
    typeof window !== 'undefined' ? getSidebarFollowsTime() : true,
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [todayTimes, setTodayTimes] = useState<PrayerTimesResult | null>(null);
  const [tomorrowTimes, setTomorrowTimes] = useState<PrayerTimesResult | null>(null);
  const [deferredState, setDeferredState] = useState<DayPeriodState | null>(null);
  const lastUnblockedStateRef = useRef<DayPeriodState | null>(null);

  const salahSettings = useMemo(() => {
    void settingsVersion;
    return typeof window !== 'undefined' ? getSalahSettings() : null;
  }, [settingsVersion]);

  const location = useMemo<SalahLocation>(() => {
    void settingsVersion;
    if (typeof window === 'undefined') return FALLBACK_LOCATION;
    return salahSettings?.location ?? getEffectiveLocation();
  }, [salahSettings, settingsVersion]);

  const calcMethod = salahSettings?.calcMethod ?? 'Karachi';
  const asrMethod = salahSettings?.asrMethod ?? 'Standard';
  const dayKey = getCalendarKey(now, location.timezone);

  const fridayKhutbahTime = useMemo(() => {
    void settingsVersion;
    return getActiveFridayKhutbahTime(location);
  }, [location, settingsVersion]);

  // Calculate today & tomorrow prayer times whenever location, method, or calendar date changes.
  useEffect(() => {
    let active = true;
    const baseDate = new Date();
    const tomorrowDate = new Date(baseDate.getTime() + 86_400_000);

    Promise.all([
      calculatePrayerTimes(location, baseDate, calcMethod, asrMethod),
      calculatePrayerTimes(location, tomorrowDate, calcMethod, asrMethod),
    ])
      .then(([todayRes, tomorrowRes]) => {
        if (!active) return;
        setTodayTimes(todayRes);
        setTomorrowTimes(tomorrowRes);
      })
      .catch(() => {
        // Retain prior times if adhan computation throws
      });

    return () => {
      active = false;
    };
  }, [location, calcMethod, asrMethod, dayKey]);

  const latestComputed = useMemo<DayPeriodState>(() => {
    const timesToUse = todayTimes ?? buildFallbackTimes(now);
    const tomorrowToUse =
      tomorrowTimes ??
      (todayTimes ? null : buildFallbackTimes(new Date(now.getTime() + 86_400_000)));
    return resolveDayPeriod({
      now,
      todayTimes: timesToUse,
      tomorrowTimes: tomorrowToUse,
      timezone: location.timezone,
      fridayKhutbahTime,
    });
  }, [now, todayTimes, tomorrowTimes, location.timezone, fridayKhutbahTime]);

  // Defer live boundary color/period transitions while a dialog is open or audio is playing.
  useEffect(() => {
    const prev = lastUnblockedStateRef.current;

    if (!prev || prev.period === latestComputed.period) {
      lastUnblockedStateRef.current = latestComputed;
      queueMicrotask(() => setDeferredState(null));
      return;
    }

    if (!isTransitionBlocked()) {
      lastUnblockedStateRef.current = latestComputed;
      queueMicrotask(() => setDeferredState(null));
      return;
    }

    queueMicrotask(() => setDeferredState(prev));

    const tryUnblock = () => {
      if (!isTransitionBlocked()) {
        lastUnblockedStateRef.current = latestComputed;
        setDeferredState(null);
      }
    };

    const observer = new MutationObserver(tryUnblock);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    window.addEventListener('dhikrly:audio-state', tryUnblock);
    document.addEventListener('pause', tryUnblock, true);
    document.addEventListener('ended', tryUnblock, true);

    return () => {
      observer.disconnect();
      window.removeEventListener('dhikrly:audio-state', tryUnblock);
      document.removeEventListener('pause', tryUnblock, true);
      document.removeEventListener('ended', tryUnblock, true);
    };
  }, [latestComputed]);

  const effectiveState = deferredState ?? latestComputed;

  // Sync data-period & data-period-sidebar on <html> for tokens in period-tokens.css.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-period', effectiveState.period);
    if (sidebarFollowsTime) {
      root.removeAttribute('data-period-sidebar');
    } else {
      root.setAttribute('data-period-sidebar', 'off');
    }
  }, [effectiveState.period, sidebarFollowsTime]);

  // Schedule exact boundary transition timer + minute tick + wake/focus rechecks.
  useEffect(() => {
    const refreshNow = () => setNow(new Date());

    const msUntilBoundary = Math.max(
      100,
      Math.min(2_147_000_000, latestComputed.boundaryAt.getTime() - Date.now() + 30),
    );
    const boundaryTimer = setTimeout(refreshNow, msUntilBoundary);

    // Also update countdown smoothly every 20 seconds (catches OS sleep drift too).
    const intervalTimer = setInterval(refreshNow, 20_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshNow();
      }
    };

    window.addEventListener('focus', refreshNow);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(boundaryTimer);
      clearInterval(intervalTimer);
      window.removeEventListener('focus', refreshNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [latestComputed.boundaryAt]);

  // Listen to settings / storage updates across tabs or settings edits.
  useEffect(() => {
    const syncPref = (e?: Event) => {
      const detail = (e as CustomEvent<{ enabled?: boolean }> | undefined)?.detail;
      if (typeof detail?.enabled === 'boolean') {
        setSidebarFollowsTimeState(detail.enabled);
      } else {
        setSidebarFollowsTimeState(getSidebarFollowsTime());
      }
    };
    const syncSalah = () => {
      setSettingsVersion((v) => v + 1);
      setNow(new Date());
    };
    const syncStorage = () => {
      setSidebarFollowsTimeState(getSidebarFollowsTime());
      setSettingsVersion((v) => v + 1);
    };

    window.addEventListener('dhikrly:period-sidebar-pref-changed', syncPref);
    window.addEventListener('dhikrly:salah-settings-updated', syncSalah);
    window.addEventListener('storage', syncStorage);

    return () => {
      window.removeEventListener('dhikrly:period-sidebar-pref-changed', syncPref);
      window.removeEventListener('dhikrly:salah-settings-updated', syncSalah);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  const updateSidebarFollowsTime = useCallback((enabled: boolean) => {
    persistSidebarFollowsTime(enabled);
    setSidebarFollowsTimeState(enabled);
  }, []);

  return {
    ...effectiveState,
    sidebarFollowsTime,
    setSidebarFollowsTime: updateSidebarFollowsTime,
    todayTimes,
    location,
    ready: todayTimes !== null,
  };
}
