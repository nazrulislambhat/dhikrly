'use client';

import { useState, useEffect, useCallback } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, ChevronUp, ChevronDown, Database, Cloud } from 'lucide-react';

export default function OfflineSyncNotifier() {
  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const [minimized, setMinimized] = useState(false);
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

      // Allow 2.2 seconds for background queues (useSync, useSalahSync) to drain
      const timer = window.setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);
        updatePending();

        // Auto-dismiss the success confirmation toast after 4 seconds
        const dismissTimer = window.setTimeout(() => {
          setJustSynced(false);
        }, 4000);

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

  // ── Render 1: Just Synced Success Confirmation Toast ──
  if (justSynced) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Cloud sync complete"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(calc(100%-2rem),36rem)] animate-in fade-in slide-in-from-top-2 duration-300"
      >
        <div className="rounded-xl border border-[#08A045]/50 bg-[#073B3A]/95 text-white shadow-xl backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#08A045]/20 border border-[#08A045]/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4 text-[#6BBF59]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-white tracking-wide">Back Online</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#08A045]/30 text-[#6BBF59] font-bold">
                  SYNCED
                </span>
              </div>
              <p className="text-xs text-[#E2ECE9] truncate">
                All prayers, tasbīḥ, and adhkār are synchronized with the cloud.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setJustSynced(false)}
            className="text-xs text-[#D8EAD2]/70 hover:text-white transition px-2 py-1 rounded shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </aside>
    );
  }

  // ── Render 2: Reconnection In-Progress Synchronization ──
  if (isSyncing) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Synchronizing offline data"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(calc(100%-2rem),36rem)] animate-in fade-in slide-in-from-top-2 duration-300"
      >
        <div className="rounded-xl border border-[#DDB771]/40 bg-[#073B3A]/95 text-white shadow-xl backdrop-blur-md px-4 py-3 flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#DDB771]/20 border border-[#DDB771]/30 flex items-center justify-center shrink-0">
            <RefreshCw className="h-4 w-4 text-[#DDB771] animate-spin" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white">Connection Restored</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#DDB771]/20 text-[#DDB771] font-bold">
                SYNCING
              </span>
            </div>
            <p className="text-xs text-[#E2ECE9]">
              Synchronizing offline records with your cloud sanctuary…
            </p>
          </div>
        </div>
      </aside>
    );
  }

  // ── Render 3: Minimized Offline Pill (Floating in bottom corner) ──
  if (minimized) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Offline mode active, minimized"
        className="fixed bottom-4 right-4 z-50 animate-in fade-in duration-200"
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="rounded-full border border-[#DDB771]/40 bg-[#073B3A]/95 hover:bg-[#0B6E4F] text-white shadow-xl backdrop-blur-md px-3.5 py-2 flex items-center gap-2 text-xs font-semibold cursor-pointer transition active:scale-95 group"
          title="Click to view offline storage details"
        >
          <span className="h-2 w-2 rounded-full bg-[#DDB771] animate-pulse" />
          <WifiOff className="h-3.5 w-3.5 text-[#DDB771]" />
          <span>Offline Mode</span>
          {pendingCount > 0 && (
            <span className="bg-[#DDB771]/20 text-[#DDB771] text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold">
              {pendingCount}
            </span>
          )}
          <ChevronUp className="h-3.5 w-3.5 text-white/60 group-hover:text-white transition" />
        </button>
      </aside>
    );
  }

  // ── Render 4: Expanded Sanctuary Offline Notification Banner ──
  return (
    <aside
      aria-live="polite"
      role="status"
      aria-label="Offline Mode Active: Dhikrly works fully offline"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(calc(100%-2rem),46rem)] animate-in fade-in slide-in-from-top-3 duration-300"
    >
      <div className="rounded-2xl border border-[#DDB771]/40 bg-[#073B3A]/95 text-white shadow-2xl backdrop-blur-md p-4 sm:p-4.5 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          
          {/* Header Left: Icon + Title */}
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#DDB771]/20 border border-[#DDB771]/40 flex items-center justify-center shrink-0 mt-0.5">
              <WifiOff className="h-4.5 w-4.5 text-[#DDB771]" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white tracking-tight font-display">
                  Offline Mode Active
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#DDB771]/20 text-[#DDB771] font-bold border border-[#DDB771]/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DDB771] animate-pulse" />
                  100% OFFLINE-READY
                </span>
              </div>

              <p className="text-xs sm:text-[13px] text-[#E2ECE9] leading-relaxed mt-1">
                Dhikrly works fully offline. All your prayers, adhkār, and tasbīḥ are saved safely on this device and will <strong className="text-[#DDB771] font-semibold">automatically sync</strong> as soon as your connection is restored.
              </p>
            </div>
          </div>

          {/* Minimize Button */}
          <button
            type="button"
            onClick={() => setMinimized(true)}
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            title="Minimize banner"
            aria-label="Minimize offline notice"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Footer Meta Bar: Queue status & Action */}
        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-white/80">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#D8EAD2]">
              <Database className="h-3 w-3 text-[#6BBF59]" />
              {pendingCount > 0
                ? `${pendingCount} update${pendingCount === 1 ? '' : 's'} queued locally`
                : 'Local device storage active'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#D8EAD2]">
              <Cloud className="h-3 w-3 text-[#DDB771]" />
              Auto-sync on reconnect
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleManualCheck}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium text-xs transition cursor-pointer active:scale-95 border border-white/10"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Check Connection</span>
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="text-xs text-[#D8EAD2]/80 hover:text-white transition px-2 py-1"
            >
              Hide
            </button>
          </div>
        </div>

      </div>
    </aside>
  );
}
