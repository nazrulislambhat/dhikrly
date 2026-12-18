'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getProStatus,
  applyPromoCode,
  type ProStatus,
  type ProTier,
} from '@/lib/proStorage';

/**
 * usePro Hook:
 * Dhikrly is 100% free forever for all users.
 * All companion worship features, AI coaching, sync, and soundscapes are permanently unlocked.
 */
export function usePro() {
  const [status, setStatus] = useState<ProStatus>(getProStatus());

  useEffect(() => {
    queueMicrotask(() => setStatus(getProStatus()));
    const handleUpdate = () => setStatus(getProStatus());
    window.addEventListener('dhikrly:pro-updated', handleUpdate);
    return () => window.removeEventListener('dhikrly:pro-updated', handleUpdate);
  }, []);

  const activateTier = useCallback((_tier: ProTier) => {
    // All features are already permanently unlocked
  }, []);

  const deactivatePro = useCallback(() => {
    // All features are already permanently unlocked
  }, []);

  const redeemCode = useCallback(async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      return { success: false, message: 'Please enter a code.' };
    }
    return applyPromoCode(clean);
  }, []);

  return {
    isPro: true,
    tier: 'lifetime' as const,
    status,
    activateTier,
    deactivatePro,
    redeemCode,
    openProModal,
    mounted: true,
  };
}

export function openProModal(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dhikrly:open-pro-modal'));
  }
}
