/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useState } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PWAProvider({
  children,
  dark,
}: {
  children?: React.ReactNode;
  dark: boolean;
}) {
  useServiceWorker();

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    if (mq.matches) {
      setInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setInstalled(true));

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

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
        className="pk-frame pk-frame--raised fixed bottom-[calc(var(--tabbar-height)+var(--space-3)+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 z-[9998] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 p-[var(--space-5)] text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        data-theme={dark ? 'onyx' : 'marble'}
        role="region"
        aria-label="Install Dhikrly"
      >
        <div className="flex items-start gap-3">
          <InlayFlower tone="lapis" className="mt-1" />
          <div className="min-w-0 flex-1">
            <p className="m-0 pk-display text-[20px] font-bold leading-tight text-ink">
              Install Dhikrly
            </p>
            <p className="m-0 mt-1 text-[13px] text-ink-subtle">
              Keep prayers and adhkār ready offline on your home screen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install prompt"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] -mt-2 -mr-2 place-items-center text-frame cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>
        <div className="mt-[var(--space-4)] flex gap-[var(--space-3)]">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="pk-btn pk-btn--outline flex-1 !py-2.5 text-[14px]"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleInstall}
            className="pk-btn pk-btn--primary flex-1 !py-2.5 text-[14px]"
          >
            Install app
          </button>
        </div>
      </div>
    </>
  );
}
