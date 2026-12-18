'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { HeartHandshake } from '@/components/icons/glyphs';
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
    ? 'bg-tint'
    : syncStatus === 'synced'
      ? 'bg-tint'
      : syncStatus === 'error'
        ? 'bg-danger'
        : syncStatus === 'offline'
          ? 'bg-ink-3'
          : 'bg-tint animate-pulse';

  const panel = 'border-line bg-alt text-ink shadow-2xl';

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
        className="flex items-center cursor-pointer gap-2 rounded-full border border-line bg-alt hover:bg-fill px-2 py-1 transition-all hover:scale-105 active:scale-95 shadow-xs"
      >
        {/* Avatar */}
        <div className="relative">
          {avatarUrl ? (
            // Remote avatar from the sign-in provider at 24px; next/image adds nothing here.
            // eslint-disable-next-line @next/next/no-img-element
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
            className={`h-6 w-6 items-center justify-center rounded-full text-[9px] font-bold bg-tint/20 text-tint border border-tint/30 ${avatarUrl ? 'hidden' : 'flex'}`}
          >
            {initials}
          </div>
          {/* Sync indicator dot */}
          <span
            className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-alt ${syncColor}`}
          />
        </div>

        {/* Sync label */}
        <span
          className={`text-[10px] ${
            dark ? 'text-ink-3' : 'text-ink-2'
          }`}
        >
          {syncLabel}
        </span>

        {/* Chevron */}
        <svg
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''} ${
            dark ? 'text-ink-2' : 'text-ink-3'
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
              dark ? 'bg-white/[0.03]' : 'bg-alt'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <p
                className={`text-[11px] font-bold truncate ${
                  dark ? 'text-ink-3' : 'text-ink'
                }`}
              >
                {profile.displayName || user.user_metadata?.full_name || 'Signed in'}
              </p>
            </div>
            <p
              className={`truncate text-[10px] ${
                dark ? 'text-ink-2' : 'text-ink-3'
              }`}
            >
              {user.email}
            </p>
          </div>

          {/* Sync status & Manual Sync Button */}
          {!hasSupabaseConfig ? (
            <div className="mb-2 rounded-[12px] bg-tint-soft px-3 py-2 text-[10px] text-on-tint">
              <div className="flex items-center gap-1.5 font-medium mb-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-on-tint" />
                Local Mode
              </div>
              <p className="text-[9px] text-on-tint/80">
                Cloud sync disabled (Supabase not configured in .env.local).
              </p>
            </div>
          ) : (
            <div className="mb-2 space-y-2">
              <div
                className={`flex items-center justify-between rounded-[12px] px-3 py-2 ${
                  isSynced
                    ? 'bg-tint-soft'
                    : syncStatus === 'error'
                      ? 'bg-danger-soft'
                      : 'bg-tint-soft'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${syncColor}`} />
                  <span
                    className={`text-[10px] font-medium ${
                      isSynced
                        ? 'text-tint'
                        : syncStatus === 'error'
                          ? 'text-danger'
                          : 'text-on-tint'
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
                  <span className="text-[9px] text-ink-3 dark:text-ink-2">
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
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] px-3 py-2 text-[11px] font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed bg-tint-soft text-tint hover:bg-tint hover:text-on-tint border border-tint/25"
                >
                  <svg
                    className={`h-3.5 w-3.5 ${
                      isSyncInProgress ? 'animate-spin text-tint' : 'text-current'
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
                      ? 'bg-danger/15 text-danger hover:bg-danger/25'
                      : 'bg-danger-soft text-danger hover:bg-danger-soft'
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
                  ? 'text-ink-3 hover:bg-white/[0.05]'
                  : 'text-ink hover:bg-alt'
              }`}
            >
              <span>Profile & Settings</span>
              <span className="text-[10px] text-ink-2"></span>
            </Link>
            <Link
              href="/pro"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-bold bg-tint/10 hover:bg-tint/20 text-ink dark:text-tint transition-colors no-underline"
            >
              <span className="flex items-center gap-1.5">
                <HeartHandshake className="h-3.5 w-3.5 text-tint dark:text-tint" />
                Support Dhikrly (Donations)
              </span>
              <span className="text-[10px]"></span>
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
                ? 'text-danger/80 hover:bg-danger/10 hover:text-danger'
                : 'text-danger hover:bg-danger-soft'
            }`}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
