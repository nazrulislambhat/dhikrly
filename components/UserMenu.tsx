'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { HeartHandshake } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type { SyncStatus } from '@/hooks/useSync';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useUserProfile } from '@/hooks/useUserProfile';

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

  // Close on outside click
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
  const initials = profile.initials || (user.email ? user.email.slice(0, 2).toUpperCase() : '??');
  const avatarUrl = profile.avatarUrl || (user.user_metadata?.avatar_url as string | undefined);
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
          : 'Sync failed';

  const syncColor = !hasSupabaseConfig
    ? 'bg-saffron'
    : syncStatus === 'synced'
      ? 'bg-cobalt'
      : syncStatus === 'error'
        ? 'bg-garnet'
        : syncStatus === 'offline'
          ? 'bg-ink-3'
          : 'bg-saffron animate-pulse';

  const panel = 'border-border bg-surface text-ink shadow-2xl';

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
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center cursor-pointer gap-2 rounded-full border border-border bg-surface hover:bg-surface-hover px-2 py-1 transition-all hover:scale-105 active:scale-95 shadow-xs"
      >
        {/* Avatar */}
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
            className={`h-6 w-6 items-center justify-center rounded-full text-[9px] font-bold bg-primary/20 text-primary border border-primary/30 ${avatarUrl ? 'hidden' : 'flex'}`}
          >
            {initials}
          </div>
          {/* Sync indicator dot */}
          <span
            className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-surface ${syncColor}`}
          />
        </div>

        {/* Sync label */}
        <span
          className={`text-[10px] ${
            dark ? 'text-stone-400' : 'text-stone-500'
          }`}
        >
          {syncLabel}
        </span>

        {/* Chevron */}
        <svg
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''} ${
            dark ? 'text-stone-500' : 'text-stone-400'
          }`}
          viewBox="0 0 12 12"
          fill="none"
        >
          <path
            d="M2 4l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className={`absolute right-0 top-10 z-50 w-60 rounded-2xl border p-2.5 ${panel}`}
        >
          {/* User info */}
          <div
            className={`mb-2 rounded-xl px-3 py-2.5 ${
              dark ? 'bg-white/[0.03]' : 'bg-stone-50'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <p
                className={`text-[11px] font-bold truncate ${
                  dark ? 'text-stone-200' : 'text-stone-700'
                }`}
              >
                {profile.displayName || user.user_metadata?.full_name || 'Signed in'}
              </p>
            </div>
            <p
              className={`truncate text-[10px] ${
                dark ? 'text-stone-500' : 'text-stone-400'
              }`}
            >
              {user.email}
            </p>
          </div>

          {/* Sync status & Manual Sync Button */}
          {!hasSupabaseConfig ? (
            <div className="mb-2 rounded-[12px] bg-saffron-soft px-3 py-2 text-[10px] text-on-saffron">
              <div className="flex items-center gap-1.5 font-medium mb-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-on-saffron" />
                Local Mode
              </div>
              <p className="text-[9px] text-on-saffron/80">
                Cloud sync disabled (Supabase not configured in .env.local).
              </p>
            </div>
          ) : (
            <div className="mb-2 space-y-2">
              <div
                className={`flex items-center justify-between rounded-[12px] px-3 py-2 ${
                  isSynced
                    ? 'bg-cobalt-soft'
                    : syncStatus === 'error'
                      ? 'bg-garnet-soft'
                      : 'bg-saffron-soft'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${syncColor}`} />
                  <span
                    className={`text-[10px] font-medium ${
                      isSynced
                        ? 'text-cobalt'
                        : syncStatus === 'error'
                          ? 'text-garnet'
                          : 'text-on-saffron'
                    }`}
                  >
                    {isSyncInProgress
                      ? 'Syncing changes…'
                      : syncStatus === 'synced'
                        ? 'All changes synced'
                        : syncStatus === 'offline'
                          ? 'Offline (Queued)'
                          : 'Sync issue; retrying'}
                  </span>
                </div>
                {lastSyncedAt ? (
                  <span className="text-[9px] text-stone-400 dark:text-stone-500">
                    {formatRelativeTime(lastSyncedAt)}
                  </span>
                ) : null}
              </div>

              {/* Manual Sync Button */}
              {onManualSync && (
                <button
                  type="button"
                  onClick={handleManualSyncClick}
                  disabled={isSyncInProgress}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] px-3 py-2 text-[11px] font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-on-cobalt border border-cobalt/25"
                >
                  <svg
                    className={`h-3.5 w-3.5 ${
                      isSyncInProgress ? 'animate-spin text-saffron' : 'text-current'
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
                  </svg>
                  <span>{isSyncInProgress ? 'Syncing Now…' : 'Sync Now'}</span>
                </button>
              )}

              {syncStatus === 'error' && (
                <button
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
                  className={`w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-center text-[10px] font-medium transition-colors ${
                    dark
                      ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  Reset Sync Queue & Reload
                </button>
              )}
            </div>
          )}

          {/* Profile & Settings Link */}
          <div className="mb-1 space-y-1">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-semibold transition-colors no-underline ${
                dark
                  ? 'text-stone-300 hover:bg-white/[0.05]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>Profile & Settings</span>
              <span className="text-[10px] text-muted">→</span>
            </Link>
            <Link
              href="/pro"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 transition-colors no-underline"
            >
              <span className="flex items-center gap-1.5">
                <HeartHandshake className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Support Dhikrly (Donations)
              </span>
              <span className="text-[10px]">→</span>
            </Link>
          </div>

          {/* Sign out */}
          <button
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className={`w-full cursor-pointer rounded-xl px-3 py-2 text-left text-[12px] font-medium transition-colors ${
              dark
                ? 'text-red-400/80 hover:bg-red-500/10 hover:text-red-400'
                : 'text-red-500 hover:bg-red-50'
            }`}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
