'use client';

import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Avatar } from '@astryxdesign/core/Avatar';
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from '@astryxdesign/core/DropdownMenu';
import { HStack } from '@astryxdesign/core/HStack';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import SanctuaryIcon from '@/components/SanctuaryIcon';
import type { SyncStatus } from '@/hooks/useSync';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useUserProfile } from '@/hooks/useUserProfile';

interface UserMenuProps {
  user: User;
  /** Kept for existing callers; the menu follows the theme on its own. */
  dark?: boolean;
  onSignOut: () => void;
  syncStatus: SyncStatus;
  onManualSync?: () => Promise<boolean | void> | boolean | void;
  lastSyncedAt?: number | null;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  return `${Math.floor(diffSec / 3600)} h ago`;
}

/** Clears the queued offline writes, for when a queue keeps failing to sync. */
function resetSyncQueues() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('adhkar_sync_queue') || key.startsWith('salah_sync_queue')) {
        localStorage.removeItem(key);
      }
    }
    window.location.reload();
  } catch (e) {
    console.error(e);
  }
}

/** The signed-in account: sync state, a manual sync, settings and sign out. */
export default function UserMenu({ user, onSignOut, syncStatus, onManualSync, lastSyncedAt }: UserMenuProps) {
  const [manualSyncing, setManualSyncing] = useState(false);
  const profile = useUserProfile();

  const name = profile.displayName || (user.user_metadata?.full_name as string | undefined) || user.email || 'Account';
  const avatarUrl = profile.avatarUrl || (user.user_metadata?.avatar_url as string | undefined);
  const isSyncing = syncStatus === 'syncing' || manualSyncing;

  const sync = !hasSupabaseConfig
    ? { variant: 'neutral' as const, short: 'On this device', long: 'Cloud sync is off on this build' }
    : isSyncing
      ? { variant: 'accent' as const, short: 'Syncing', long: 'Syncing your changes' }
      : syncStatus === 'synced'
        ? { variant: 'success' as const, short: 'Synced', long: 'All changes synced' }
        : syncStatus === 'offline'
          ? { variant: 'neutral' as const, short: 'Offline', long: 'Offline, changes are queued' }
          : { variant: 'error' as const, short: 'Not synced', long: 'Sync failed, retrying' };

  const handleManualSync = async () => {
    if (!onManualSync || isSyncing) return;
    setManualSyncing(true);
    try {
      await onManualSync();
    } finally {
      setManualSyncing(false);
    }
  };

  return (
    <DropdownMenu
      button={{
        label: sync.short,
        variant: 'ghost',
        size: 'sm',
        icon: (
          <Avatar
            size="sm"
            name={name}
            src={avatarUrl}
            tooltip={false}
            status={<StatusDot variant={sync.variant} label={sync.long} isPulsing={isSyncing} />}
          />
        ),
      }}
      alignment="end"
      menuWidth={260}
      header={
        <VStack gap={2} className="px-3 pt-2">
          <VStack gap={0}>
            <Text weight="semibold" className="truncate">
              {name}
            </Text>
            {user.email && user.email !== name ? (
              <Text type="supporting" color="secondary" className="truncate">
                {user.email}
              </Text>
            ) : null}
          </VStack>
          <HStack gap={2} vAlign="center">
            <StatusDot variant={sync.variant} label={sync.long} />
            <Text type="supporting" color="secondary">
              {sync.long}
              {lastSyncedAt && hasSupabaseConfig ? `, ${formatRelativeTime(lastSyncedAt)}` : ''}
            </Text>
          </HStack>
        </VStack>
      }
    >
      {hasSupabaseConfig && onManualSync ? (
        <DropdownMenuItem
          label={isSyncing ? 'Syncing' : 'Sync now'}
          icon={<SanctuaryIcon glyph="sync" size={16} />}
          isDisabled={isSyncing}
          hasCloseOnSelect={false}
          onClick={() => void handleManualSync()}
        />
      ) : null}
      {hasSupabaseConfig && syncStatus === 'error' ? (
        <DropdownMenuItem
          label="Clear the sync queue and reload"
          description="Use this if the same changes keep failing to sync"
          variant="destructive"
          onClick={resetSyncQueues}
        />
      ) : null}
      {hasSupabaseConfig ? <DropdownMenuDivider /> : null}
      <DropdownMenuItem label="Profile and settings" icon={<SanctuaryIcon glyph="settings" size={16} />} href="/settings" />
      <DropdownMenuItem label="Support Dhikrly" href="/pro" />
      <DropdownMenuDivider />
      <DropdownMenuItem label="Sign out" variant="destructive" onClick={onSignOut} />
    </DropdownMenu>
  );
}
