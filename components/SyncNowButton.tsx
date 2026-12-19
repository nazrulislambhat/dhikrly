'use client';

import { useEffect, useState } from 'react';
import { ACCOUNT_SYNC_EVENT, LAST_SYNC_KEY, syncAccount } from '@/lib/accountSync';
import { SYNC_REQUEST_EVENT } from '@/components/DeviceSync';

function ago(at: number | null, now: number): string {
  if (!at) return 'Not synced on this device yet';
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return 'Synced just now';
  const m = Math.round(s / 60);
  if (m < 60) return `Synced ${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `Synced ${h} hr ago` : 'Synced over a day ago';
}

/** Fetches the latest from the account now, and says when this device last synced. */
export default function SyncNowButton({ userId }: { userId: string }) {
  const [last, setLast] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [state, setState] = useState<'idle' | 'syncing' | 'failed'>('idle');

  useEffect(() => {
    const read = () => {
      const v = Number(localStorage.getItem(LAST_SYNC_KEY));
      setLast(Number.isFinite(v) && v > 0 ? v : null);
      setNow(Date.now());
    };
    queueMicrotask(read);
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    window.addEventListener(ACCOUNT_SYNC_EVENT, read);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener(ACCOUNT_SYNC_EVENT, read);
    };
  }, []);

  const press = async () => {
    setState('syncing');
    // Pages with their own sync (Adhkār, Ṣalāh) flush theirs too.
    window.dispatchEvent(new Event(SYNC_REQUEST_EVENT));
    const res = await syncAccount(userId);
    setState(res.ok ? 'idle' : 'failed');
  };

  return (
    <div className="flex items-center gap-3">
      <span className="text-right text-[12.5px] text-ink-2" aria-live="polite">
        {state === 'syncing' ? 'Syncing' : state === 'failed' ? 'Could not sync. Check your connection.' : ago(last, now)}
      </span>
      <button type="button" onClick={press} disabled={state === 'syncing'} className="s-btn s-btn--secondary shrink-0 px-4 text-[14px]">
        Sync now
      </button>
    </div>
  );
}
