'use client';

import { useEffect, useRef, useState } from 'react';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import { requestBackgroundSync } from '@/lib/offlinePack';
import {
  SYNC_REQUESTED_EVENT,
  SYNC_STATUS_EVENT,
  aggregateSyncStatus,
  type SyncStatusDetail,
} from '@/lib/syncStatus';
import type { SyncStatus } from '@/hooks/useSync';

type Phase = 'hidden' | 'offline' | 'syncing' | 'synced' | 'error';

/** Sync hooks need a moment to flip to `syncing` after we ask them to drain. */
const GRACE_MS = 1200;
const MAX_WAIT_MS = 20_000;

/**
 * Connection pill. Offline → "Saved on this device". Back online → asks every
 * sync hook to drain, and reports "Up to date" only once they all have.
 */
export default function OfflineSyncNotifier() {
  const [phase, setPhase] = useState<Phase>('hidden');
  const statuses = useRef<Record<string, SyncStatus>>({});
  const waiting = useRef(false);
  const graceUntil = useRef(0);

  useEffect(() => {
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };

    const finish = (result: 'synced' | 'error') => {
      waiting.current = false;
      clearTimers();
      setPhase(result);
      later(() => setPhase('hidden'), result === 'synced' ? 3500 : 6000);
    };

    const evaluate = () => {
      if (!waiting.current || Date.now() < graceUntil.current) return;
      const overall = aggregateSyncStatus(statuses.current);
      if (overall === 'syncing' || overall === 'offline') return;
      finish(overall === 'error' ? 'error' : 'synced');
    };

    const goOffline = () => {
      waiting.current = false;
      clearTimers();
      setPhase('offline');
      void requestBackgroundSync();
    };

    const goOnline = () => {
      waiting.current = true;
      graceUntil.current = Date.now() + GRACE_MS;
      clearTimers();
      setPhase('syncing');
      window.dispatchEvent(new Event(SYNC_REQUESTED_EVENT));
      later(evaluate, GRACE_MS + 50);
      later(() => {
        if (waiting.current) finish('error');
      }, MAX_WAIT_MS);
    };

    const onStatus = (e: Event) => {
      const { source, status } = (e as CustomEvent<SyncStatusDetail>).detail;
      statuses.current = { ...statuses.current, [source]: status };
      evaluate();
    };

    // Background Sync fired in the service worker: drain queues in this page.
    const onWorkerMessage = (e: MessageEvent<{ type?: string }>) => {
      if (e.data?.type === 'SYNC_REQUESTED' && navigator.onLine) {
        window.dispatchEvent(new Event(SYNC_REQUESTED_EVENT));
      }
    };

    if (!navigator.onLine) later(goOffline, 0);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    window.addEventListener(SYNC_STATUS_EVENT, onStatus);
    navigator.serviceWorker?.addEventListener('message', onWorkerMessage);
    return () => {
      clearTimers();
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      window.removeEventListener(SYNC_STATUS_EVENT, onStatus);
      navigator.serviceWorker?.removeEventListener('message', onWorkerMessage);
    };
  }, []);

  if (phase === 'hidden') return null;

  const content = {
    offline: { glyph: 'offline' as const, title: 'Offline', detail: 'Saved on this device' },
    syncing: { glyph: 'sync' as const, title: 'Back online', detail: 'Syncing…' },
    synced: { glyph: 'check' as const, title: 'Back online', detail: 'All up to date' },
    error: { glyph: 'sync' as const, title: 'Not synced yet', detail: 'Saved here · will retry' },
  }[phase];

  return (
    <aside
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-[calc(max(0.5rem,env(safe-area-inset-top))+3.75rem)] z-[60] md:top-[4.75rem] w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2"
    >
      <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-deep-line bg-deep px-4 py-2 text-[13px] whitespace-nowrap text-deep-fg shadow-xl">
        <SanctuaryIcon
          glyph={content.glyph}
          size={18}
          className={`shrink-0 ${phase === 'synced' ? 'text-[#6FCF9F]' : 'text-gold'} ${
            phase === 'syncing' ? 'motion-safe:animate-spin' : ''
          }`}
        />
        <span className="font-bold">{content.title}</span>
        <span className="text-deep-muted">{content.detail}</span>
        {phase === 'synced' || phase === 'error' ? (
          <button
            type="button"
            onClick={() => setPhase('hidden')}
            aria-label="Dismiss"
            className="-mr-2 grid h-8 w-8 place-items-center rounded-full text-deep-muted hover:text-deep-fg"
          >
            <SanctuaryIcon glyph="close" size={14} />
          </button>
        ) : null}
      </div>
    </aside>
  );
}
