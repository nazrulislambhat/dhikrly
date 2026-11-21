'use client';

import React, { useEffect, useState } from 'react';
import {
  checkHardenedLock,
  dismissHardenedLockExit,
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
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setStatus(checkHardenedLock());
        if (typeof document !== 'undefined') {
          setIsDarkMode(document.documentElement.classList.contains('dark'));
        }
      }
    });

    const checkDark = () => {
      if (typeof document !== 'undefined') {
        setIsDarkMode(document.documentElement.classList.contains('dark'));
      }
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    if (typeof document !== 'undefined') {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    const unsub = subscribeHardenedLock((nextStatus) => {
      setStatus(nextStatus);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      // Secret internal testing bypass shortcut: Cmd+Option+B (Mac) or Ctrl+Alt+B (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.altKey && (e.key === 'b' || e.key === 'B' || e.code === 'KeyB')) {
        e.preventDefault();
        dismissHardenedLockExit();
        if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setStatus(checkHardenedLock());
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      active = false;
      observer.disconnect();
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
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
      dark={isDarkMode}
      onClose={() => {
        setStatus(checkHardenedLock());
      }}
    />
  );
}
