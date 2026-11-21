'use client';

import React, { useEffect, useState } from 'react';
import {
  checkHardenedLock,
  subscribeHardenedLock,
  type HardenedLockStatus,
} from '@/lib/istighfar10k';
import Istighfar10kModal from './Istighfar10kModal';

/**
 * HardenedLockEnforcer
 *
 * Global guardian mounted at the root layout.
 * Ensures that if a user starts a Hardened 10K Astaghfār session,
 * refreshing the page, closing and reopening the tab, or navigating
 * to any URL cannot bypass the lock.
 *
 * The full-screen locked sanctuary automatically re-engages immediately
 * upon reload until the user either:
 * 1. Completes 10,000 Astaghfār
 * 2. Waits out the fixed 2-hour window
 * 3. Clears browser cache/localStorage
 */
export default function HardenedLockEnforcer() {
  const [status, setStatus] = useState<HardenedLockStatus | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setStatus(checkHardenedLock());
      }
    });

    const unsub = subscribeHardenedLock((nextStatus) => {
      setStatus(nextStatus);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Only render when session is actively locked or showing an exit result
  if (
    !status ||
    (!status.isLocked && status.reason !== 'completed' && status.reason !== 'timeout')
  ) {
    return null;
  }

  return (
    <Istighfar10kModal
      isOpen={true}
      onClose={() => {
        setStatus(checkHardenedLock());
      }}
    />
  );
}
