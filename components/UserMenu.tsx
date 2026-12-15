'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import type { SyncStatus } from '@/hooks/useSync';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useUserProfile } from '@/hooks/useUserProfile';
import { InlayFlower } from '@/components/parchinkari/Ornaments';

interface UserMenuProps {
  user: User;
  dark: boolean;
  onSignOut: () => void;
  syncStatus: SyncStatus;
  onManualSync?: () => Promise<boolean | void> | boolean | void;
  lastSyncedAt?: number | null;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

export default function UserMenu({
  user,
  dark,
  onSignOut,
  syncStatus,
  onManualSync,
  lastSyncedAt,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [manualSyncing, setManualSyncing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const profile = useUserProfile();
  const initials =
    profile.initials || (user.email ? user.email.slice(0, 2).toUpperCase() : '??');
  const avatarUrl =
    profile.avatarUrl || (user.user_metadata?.avatar_url as string | undefined);
  const isSynced = !hasSupabaseConfig || syncStatus === 'synced';
  const isSyncInProgress = syncStatus === 'syncing' || manualSyncing;

  const syncLabel = !hasSupabaseConfig
    ? 'Local'
    : isSyncInProgress
      ? 'Syncing…'
      : syncStatus === 'synced'
        ? 'Synced'
        : syncStatus === 'offline'
          ? 'Offline'
          : 'Retry sync';

  const syncDot = !hasSupabaseConfig
    ? 'bg-ink-subtle'
    : syncStatus === 'synced'
      ? 'bg-malachite'
      : syncStatus === 'error'
        ? 'bg-carnelian'
        : syncStatus === 'offline'
          ? 'bg-ink-subtle'
          : 'bg-lapis';

  const handleManualSyncClick = async () => {
    if (!onManualSync || isSyncInProgress) return;
    setManualSyncing(true);
    try {
      await onManualSync();
    } finally {
      setManualSyncing(false);
    }
  };

  return (
    <div ref={ref} className="relative" data-theme={dark ? 'onyx' : 'marble'}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex min-h-[var(--tap-min)] items-center gap-2 border-[1.5px] border-frame bg-bg-raised px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-bg-panel cursor-pointer"
      >
        <div className="relative">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="avatar"
              className="h-6 w-6 rounded-full object-cover"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                img.style.display = 'none';
                const fallback = img.nextElementSibling as HTMLElement | null;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className={`h-6 w-6 items-center justify-center rounded-full bg-lapis-tint text-[11px] font-bold text-lapis border border-lapis ${
              avatarUrl ? 'hidden' : 'flex'
            }`}
          >
            {initials}
          </div>
        </div>
        <span className={`h-2 w-2 rounded-full ${syncDot}`} aria-hidden="true" />
        <span className="text-ink-muted">{syncLabel}</span>
      </button>

      {open && (
        <div
          className="pk-frame pk-frame--raised absolute right-0 top-full mt-2 z-50 w-64 p-[var(--space-4)] text-ink"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          <div className="pb-3 border-b border-vein">
            <p className="text-[14px] font-semibold text-ink truncate m-0">
              {profile.displayName || user.user_metadata?.full_name || 'Signed in'}
            </p>
            <p className="text-[13px] text-ink-subtle truncate m-0">{user.email}</p>
          </div>

          {!hasSupabaseConfig ? (
            <div className="py-3 border-b border-vein text-[13px] text-ink-muted">
              <p className="font-semibold text-ink m-0">Local device mode</p>
              <p className="text-[12px] text-ink-subtle m-0 mt-0.5">
                Cloud sync requires Supabase configuration.
              </p>
            </div>
          ) : (
            <div className="py-3 border-b border-vein space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${syncDot}`} aria-hidden="true" />
                  <span
                    className={
                      isSynced
                        ? 'text-malachite font-medium'
                        : syncStatus === 'error'
                          ? 'text-carnelian font-semibold'
                          : 'text-lapis font-medium'
                    }
                  >
                    {isSyncInProgress
                      ? 'Syncing…'
                      : syncStatus === 'synced'
                        ? 'All changes synced'
                        : syncStatus === 'offline'
                          ? 'Offline, queued'
                          : 'Sync issue'}
                  </span>
                </span>
                {lastSyncedAt && (
                  <span className="text-[12px] text-ink-subtle">
                    {formatRelativeTime(lastSyncedAt)}
                  </span>
                )}
              </div>

              {onManualSync && (
                <button
                  type="button"
                  onClick={handleManualSyncClick}
                  disabled={isSyncInProgress}
                  className="pk-btn pk-btn--outline pk-btn--block !py-2 text-[13px]"
                >
                  {isSyncInProgress ? 'Syncing…' : 'Sync now'}
                </button>
              )}

              {syncStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const keys = Object.keys(localStorage);
                      for (const k of keys) {
                        if (
                          k.startsWith('adhkar_sync_queue') ||
                          k.startsWith('salah_sync_queue')
                        ) {
                          localStorage.removeItem(k);
                        }
                      }
                      window.location.reload();
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className="pk-btn pk-btn--quiet w-full text-[13px] text-carnelian"
                >
                  Reset sync queue and reload
                </button>
              )}
            </div>
          )}

          <div className="py-1">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="pk-row no-underline text-ink hover:bg-bg-panel px-1 min-h-[var(--tap-min)]"
            >
              <InlayFlower tone="lapis" size={16} />
              <span className="pk-row__main text-[14px]">Settings &amp; profile</span>
            </Link>
            <Link
              href="/pro"
              onClick={() => setOpen(false)}
              className="pk-row no-underline text-ink hover:bg-bg-panel px-1 min-h-[var(--tap-min)]"
            >
              <InlayFlower tone="carnelian" size={16} />
              <span className="pk-row__main text-[14px]">Support Dhikrly</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className="w-full min-h-[var(--tap-min)] pt-2 text-left text-[14px] font-semibold text-carnelian bg-transparent border-0 cursor-pointer hover:underline"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
