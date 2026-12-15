'use client';

import { useState, useEffect } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

export default function OfflineSyncNotifier() {
  const [isOffline, setIsOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    queueMicrotask(() => setIsOffline(!navigator.onLine));

    const handleOffline = () => {
      setIsOffline(true);
      setJustSynced(false);
      setIsSyncing(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setIsSyncing(true);

      window.dispatchEvent(new Event('dhikrly:sync-requested'));

      const timer = window.setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);

        window.setTimeout(() => {
          setJustSynced(false);
        }, 3500);
      }, 2200);

      return () => window.clearTimeout(timer);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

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

  if (!isOffline && !isSyncing && !justSynced) {
    return null;
  }

  if (justSynced) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Cloud sync complete"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] pointer-events-auto"
      >
        <div
          className="inline-flex items-center gap-2.5 border-[1.5px] border-frame bg-bg-raised text-ink px-4 py-2 text-[14px]"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-malachite shrink-0" aria-hidden="true" />
          <span className="font-semibold text-malachite whitespace-nowrap">Back online</span>
          <span className="text-ink-subtle text-[13px] whitespace-nowrap">Synced</span>
          <button
            type="button"
            onClick={() => setJustSynced(false)}
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] -my-2 -mr-2 place-items-center text-ink-subtle hover:text-ink cursor-pointer"
            title="Dismiss"
            aria-label="Dismiss status"
          >
            <CloseOutlineIcon className="h-4 w-4" />
          </button>
        </div>
      </aside>
    );
  }

  if (isSyncing) {
    return (
      <aside
        aria-live="polite"
        role="status"
        aria-label="Synchronizing offline data"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] pointer-events-auto"
      >
        <div
          className="inline-flex items-center gap-2.5 border-[1.5px] border-frame bg-bg-raised text-ink px-4 py-2 text-[14px]"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-lapis shrink-0" aria-hidden="true" />
          <span className="font-semibold text-lapis whitespace-nowrap">Connection restored</span>
          <span className="text-ink-subtle text-[13px] hidden sm:inline">Syncing local records</span>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-live="polite"
      role="status"
      aria-label="Offline Mode Active"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-1.5rem)] pointer-events-auto"
    >
      <div
        className="inline-flex items-center gap-2.5 border-[1.5px] border-frame bg-bg-raised text-ink px-4 py-2 text-[14px]"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-carnelian shrink-0" aria-hidden="true" />
        <span className="font-semibold text-carnelian whitespace-nowrap">Offline</span>
        <span className="text-ink-subtle text-[13px] whitespace-nowrap">Changes stay on this device</span>
        <button
          type="button"
          onClick={handleManualCheck}
          className="pk-btn pk-btn--quiet !py-0 !min-h-[var(--tap-min)] text-[13px] ml-1 shrink-0"
          title="Check connection"
        >
          Check
        </button>
      </div>
    </aside>
  );
}
