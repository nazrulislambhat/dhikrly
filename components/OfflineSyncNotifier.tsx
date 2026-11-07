'use client';

import { useState, useEffect, useCallback } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function OfflineSyncNotifier() {
  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  // Helper to count queued updates in localStorage
  const countQueuedItems = useCallback((): number => {
    if (typeof window === 'undefined') return 0;
    try {
      let count = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('adhkar_sync_queue') ||
            key.startsWith('salah_sync_queue') ||
            key.startsWith('dhikrly_masjid_sync_queue'))
        ) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              count += parsed.length;
            }
          }
        }
      }
      return count;
    } catch {
      return 0;
    }
  }, []);

  // Update pending queue count
  const updatePending = useCallback(() => {
    setPendingCount(countQueuedItems());
  }, [countQueuedItems]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Initial state check
    const online = navigator.onLine;
    setIsOffline(!online);
    updatePending();

    const handleOffline = () => {
      setIsOffline(true);
      setJustSynced(false);
      setIsSyncing(false);
      updatePending();
    };

    const handleOnline = () => {
      setIsOffline(false);
      setIsSyncing(true);
      updatePending();

      // Dispatch both the native online event and dhikrly custom sync trigger
      window.dispatchEvent(new Event('dhikrly:sync-requested'));

      // Allow 2.2 seconds for background queues to drain
      const timer = window.setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);
        updatePending();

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
      updatePending();
    }, 6000);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      clearInterval(heartbeat);
    };
  }, [isOffline, updatePending]);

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
        updatePending();
        setTimeout(() => setJustSynced(false), 3500);
      }, 1800);
    } else {
      updatePending();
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
        <div className="inline-flex items-center gap-2 rounded-full border border-[#08A045]/50 bg-[#073B3A]/95 text-white shadow-xl backdrop-blur-md px-3.5 py-1.5 text-xs font-medium">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#6BBF59] shrink-0" />
          <span className="font-semibold text-white whitespace-nowrap">Back Online</span>
          <span className="text-[#6BBF59] text-[11px] hidden sm:inline">• All data synced</span>
          <button
            type="button"
            onClick={() => setJustSynced(false)}
            className="text-[11px] text-[#D8EAD2]/70 hover:text-white transition ml-1 shrink-0 cursor-pointer"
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
        <div className="inline-flex items-center gap-2 rounded-full border border-[#DDB771]/40 bg-[#073B3A]/95 text-white shadow-xl backdrop-blur-md px-3.5 py-1.5 text-xs font-medium">
          <RefreshCw className="h-3.5 w-3.5 text-[#DDB771] animate-spin shrink-0" />
          <span className="font-semibold whitespace-nowrap">Connection Restored</span>
          <span className="text-[#D8EAD2]/80 text-[11px] hidden sm:inline">• Syncing with cloud…</span>
          <span className="rounded-full bg-[#DDB771]/20 text-[#DDB771] text-[10px] font-mono px-1.5 py-0.2 font-bold shrink-0">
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
      <div className="inline-flex items-center gap-2 rounded-full border border-[#DDB771]/40 bg-[#073B3A]/95 text-white shadow-xl backdrop-blur-md px-3.5 py-1.5 text-xs font-medium">
        <span className="h-2 w-2 rounded-full bg-[#DDB771] animate-pulse shrink-0" />
        <WifiOff className="h-3.5 w-3.5 text-[#DDB771] shrink-0" />
        <span className="font-semibold whitespace-nowrap">Offline</span>
        <span className="text-[#D8EAD2]/80 text-[11px] hidden sm:inline">• Saved locally, will auto-sync</span>
        {pendingCount > 0 && (
          <span className="rounded-full bg-[#DDB771]/20 text-[#DDB771] text-[10px] font-mono px-1.5 py-0.2 font-bold shrink-0">
            {pendingCount} queued
          </span>
        )}
        <button
          type="button"
          onClick={handleManualCheck}
          className="inline-flex items-center gap-1 text-[11px] text-[#D8EAD2]/80 hover:text-white transition ml-1 shrink-0 cursor-pointer active:scale-95"
          title="Check connection"
        >
          <RefreshCw className="h-2.5 w-2.5" />
          <span>Check</span>
        </button>
      </div>
    </aside>
  );
}
