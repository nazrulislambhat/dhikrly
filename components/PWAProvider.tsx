/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useState } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { DhikrlyMark } from '@/components/ui/Logo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PWA_DISMISSED_KEY = 'dhikrly_pwa_install_dismissed_v1';

export default function PWAProvider({
  children,
  hasTabBar = false,
}: {
  children?: React.ReactNode;
  dark: boolean;
  hasTabBar?: boolean;
}) {
  useServiceWorker();

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(PWA_DISMISSED_KEY) === '1') {
        setDismissed(true);
      }
    } catch {
      // ignore storage errors
    }

    // Detect if already installed as PWA
    const mq = window.matchMedia('(display-mode: standalone)');
    if (mq.matches) {
      setInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const dismissPrompt = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(PWA_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setInstallPrompt(null);
  };

  if (!installPrompt || installed || dismissed) {
    return children ? <>{children}</> : null;
  }

  return (
    <>
      {children}
      <div
        role="dialog"
        aria-label="Install Dhikrly"
        className={`sheet-panel fixed left-1/2 z-[9998] w-[calc(100%-24px)] max-w-[400px] -translate-x-1/2 rounded-[var(--radius-card)] bg-bg p-5 text-ink shadow-[var(--shadow-dialog)] ring-1 ring-line ${
          hasTabBar
            ? 'bottom-[calc(96px+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(16px+env(safe-area-inset-bottom))]'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <DhikrlyMark size={48} />
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold leading-tight">Install Dhikrly</p>
            <p className="mt-1 text-[14.5px] leading-snug text-ink-2">
              Open it from your home screen, read the Qur’an offline and get prayer reminders.
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={dismissPrompt}
            className="h-11 flex-1 cursor-pointer rounded-[var(--radius-button)] bg-fill text-[15px] font-semibold text-ink"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleInstall}
            className="s-btn s-btn--primary h-11 flex-1 text-[15px]"
          >
            Install
          </button>
        </div>
      </div>
    </>
  );
}
