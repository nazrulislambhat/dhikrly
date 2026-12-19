'use client';

import { useEffect, useState } from 'react';
import { useSync } from '@/hooks/useSync';

function ago(at: number | null, now: number): string {
  if (!at) return 'Not synced on this device yet';
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return 'Synced just now';
  const m = Math.round(s / 60);
  if (m < 60) return `Synced ${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `Synced ${h} hr ago` : 'Synced over a day ago';
}

/** Says how this device stands with the account, and syncs on demand. */
export default function SyncNowButton() {
  const { status, lastSyncedAt, live, manualSync } = useSync();
  const [now, setNow] = useState(() => Date.now());
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(tick);
  }, []);

  const press = async () => {
    setPressed(true);
    await manualSync();
    setNow(Date.now());
    setPressed(false);
  };

  const text =
    status === 'offline'
      ? 'Offline. Changes are kept here and sent when you are back.'
      : status === 'error'
        ? 'Could not sync. Check your connection.'
        : status === 'syncing' || pressed
          ? 'Syncing'
          : live
            ? `Live. ${ago(lastSyncedAt, now)}`
            : ago(lastSyncedAt, now);

  return (
    <div className="flex items-center gap-3">
      <span className="text-right text-[12.5px] text-ink-2" aria-live="polite">
        {text}
      </span>
      <button type="button" onClick={press} disabled={pressed} className="s-btn s-btn--secondary shrink-0 px-4 text-[14px]">
        Sync now
      </button>
    </div>
  );
}
