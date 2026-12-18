'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';

export const PROFILE_STORAGE_KEY = 'dhikrly_profile_settings_v1';

export interface UserProfileData {
  displayName: string;
  avatarUrl: string | null;
  initials: string;
}

export function computeInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.trim().slice(0, 2).toUpperCase();
  }
  return 'U';
}

export function resolveProfileData(
  local: { displayName?: string; avatarUrl?: string },
  userMeta?: { avatar_url?: string; picture?: string; full_name?: string; name?: string },
  email?: string
): UserProfileData {
  const avatarUrl =
    local.avatarUrl ||
    (typeof userMeta?.avatar_url === 'string' && userMeta.avatar_url ? userMeta.avatar_url : null) ||
    (typeof userMeta?.picture === 'string' && userMeta.picture ? userMeta.picture : null) ||
    null;
  const displayName =
    local.displayName ||
    userMeta?.full_name ||
    userMeta?.name ||
    email?.split('@')[0] ||
    '';
  return {
    displayName,
    avatarUrl,
    initials: computeInitials(displayName, email),
  };
}

function loadProfileFromStorage(): { displayName?: string; avatarUrl?: string } {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function useUserProfile(): UserProfileData {
  const { user } = useAuth();

  const [profile, setProfile] = useState<UserProfileData>(() => {
    const local = loadProfileFromStorage();
    return resolveProfileData(local, user?.user_metadata, user?.email);
  });

  const refreshProfile = useCallback(() => {
    const local = loadProfileFromStorage();
    setProfile(resolveProfileData(local, user?.user_metadata, user?.email));
  }, [user]);

  useEffect(() => {
    queueMicrotask(refreshProfile);
    const handleUpdate = () => refreshProfile();
    window.addEventListener('dhikrly:profile-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('dhikrly:profile-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [refreshProfile]);

  return profile;
}

