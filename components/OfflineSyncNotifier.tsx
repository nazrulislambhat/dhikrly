'use client';

import { useState, useEffect, useCallback } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';

export default function OfflineSyncNotifier() {
  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Initial state check
    const online = navigator.onLine;
    setIsOffline(!online);

    const handleOffline = () => {
      setIsOffline(true);
      setJustSynced(false);
      setIsSyncing(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setIsSyncing(true);

      // Dispatch both the native online event and dhikrly custom sync trigger
      window.dispatchEvent(new Event('dhikrly:sync-requested'));

      // Allow 2.2 seconds for background queues to drain
      const timer = window.setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);

        // Auto-dismiss the success confirmation toast after 3.5 seconds
        const dismissTimer = window.setTimeout(() => {
          setJustSynced(false);
        }, 3500);

        return () => window.clearTimeout(dismissTimer);
      }, 2200);

      return () => window.clearTimeout(timer);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    // Heartbeat check every 6 seconds to catch subtle network drops or restores
    const heartbeat = setInterval(() => {
      const currentOnline = navigator.onLine;
      if (!currentOnline && !isOffline) {
        handleOffline();
      } else if (currentOnline && isOffline) {
        handleOnline();
      }
    }, 6000);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      clearInterval(heartbeat);
    };
  }, [isOffline]);

  // Test manual sync or re-check online connection
  const handleManualCheck = () => {
    if (typeof window === 'undefined') return;
    if (navigator.onLine) {
      setIsOffline(false);
      setIsSyncing(true);
      window.dispatchEvent(new Event('online'));
      window.dispatchEvent(new Event('dhikrly:sync-requested'));
      setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);
        setTimeout(() => setJustSynced(false), 3500);
      }, 1800);
    }
  };

  // If online, not syncing, and no recent sync toast, render nothing
  if (!isOffline && !isSyncing && !justSynced) {
    return null;
  }

  // ── Render 1: Just Synced Success Pill ──
  if (justSynced) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Cloud sync complete"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] animate-in fade-in slide-in-from-top-2 duration-300 pointer-events-auto"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-saffron/45 bg-cobalt-deep text-white shadow-dialog px-3.5 py-1.5 text-xs font-medium">
          <KhatamStar state="qibla" size={14} />
          <span className="font-semibold text-white whitespace-nowrap">Back Online</span>
          <span className="text-white/75 text-[11px] whitespace-nowrap">• All data synced</span>
          <button
            type="button"
            onClick={() => setJustSynced(false)}
            className="text-[11px] text-white/75 hover:text-white transition ml-1 shrink-0 cursor-pointer"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      </aside>
    );
  }

  // ── Render 2: Reconnection In-Progress Synchronization Pill ──
  if (isSyncing) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Synchronizing offline data"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] animate-in fade-in slide-in-from-top-2 duration-300 pointer-events-auto"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-saffron/45 bg-cobalt-deep text-white shadow-dialog px-3.5 py-1.5 text-xs font-medium">
          <RefreshCw className="h-3.5 w-3.5 text-saffron animate-spin shrink-0" />
          <span className="font-semibold whitespace-nowrap">Connection Restored</span>
          <span className="text-white/80 text-[11px] hidden sm:inline">• Syncing with cloud…</span>
          <span className="rounded-full bg-saffron text-on-saffron text-[10px] font-mono px-1.5 py-0.5 font-bold shrink-0">
            SYNCING
          </span>
        </div>
      </aside>
    );
  }

  // ── Render 3: Compact Offline Floating Pill ──
  return (
    <aside
      aria-live="polite"
      role="status"
      aria-label="Offline Mode Active"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] animate-in fade-in slide-in-from-top-2 duration-300 pointer-events-auto"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-saffron/45 bg-cobalt-deep text-white shadow-dialog px-3.5 py-1.5 text-xs font-medium">
        <span className="h-2 w-2 rounded-full bg-saffron animate-pulse shrink-0" />
        <WifiOff className="h-3.5 w-3.5 text-saffron shrink-0" />
        <span className="font-semibold whitespace-nowrap">Offline</span>
        <span className="text-white/80 text-[11px] whitespace-nowrap">• Will sync once online</span>
        <button
          type="button"
          onClick={handleManualCheck}
          className="inline-flex items-center gap-1 text-[11px] text-white/80 hover:text-white transition ml-1 shrink-0 cursor-pointer"
          title="Check connection"
        >
          <RefreshCw className="h-2.5 w-2.5" />
          <span className="hidden sm:inline">Check</span>
        </button>
      </div>
    </aside>
  );
}
