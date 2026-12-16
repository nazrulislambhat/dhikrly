/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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
        aria-label="Install Dhikrly web app"
        className={`fixed left-1/2 z-[9998] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-[22px] border border-hairline bg-tile text-ink p-4 shadow-dialog ${
          hasTabBar
            ? 'bottom-[calc(5.5rem+env(safe-area-inset-bottom))] min-[900px]:bottom-6'
            : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))] min-[900px]:bottom-6'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-cobalt-soft text-cobalt">
            <KhatamStar state="next" size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-bold text-ink leading-tight">
              Install Dhikrly
            </p>
            <p className="mt-1 text-[12px] text-ink-2 leading-snug">
              Add to your home screen for offline Qur’ān access and prayer reminders.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissPrompt}
            aria-label="Dismiss install prompt"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-page text-ink-3 hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3.5 flex gap-2">
          <button
            type="button"
            onClick={dismissPrompt}
            className="z-pill z-pill-outline flex-1 h-9 justify-center text-[12px] cursor-pointer"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleInstall}
            className="z-pill z-pill-primary flex-1 h-9 justify-center text-[12px] cursor-pointer"
          >
            Install app
          </button>
        </div>
      </div>
    </>
  );
}
