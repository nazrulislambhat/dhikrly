'use client';

import { useEffect, useState } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { DhikrlyMark } from '@/components/ui/Logo';
import { siteHref } from '@/lib/hosts';
import { ANDROID_APK_HREF, currentPlatform, megabytes, type AndroidRelease, type InstallPlatform } from '@/lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** "Not now" quiets the offer for two weeks. */
const SNOOZE_KEY = 'dhikrly_install_offer_snoozed_v2';
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

type Offer =
  | { kind: 'android'; release: AndroidRelease }
  | { kind: 'ios' }
  | { kind: 'desktop'; prompt: BeforeInstallPromptEvent };

/**
 * Offers Dhikrly in the way that suits the device. Android phones get the
 * Android app, downloaded straight from its newest GitHub release. iPhone and
 * iPad get Add to Home Screen; computers get the browser's Install. Nothing
 * shows inside an installed app.
 */
export default function PWAProvider({
  children,
  hasTabBar = false,
}: {
  children?: React.ReactNode;
  dark: boolean;
  hasTabBar?: boolean;
}) {
  useServiceWorker();
  const [offer, setOffer] = useState<Offer | null>(null);

  // On Android the native app is the one to install, so Chrome's own "Install
  // app" prompt for the web app is always held back, even while our offer is
  // snoozed.
  useEffect(() => {
    if (currentPlatform() !== 'android') return;
    const hold = (e: Event) => e.preventDefault();
    window.addEventListener('beforeinstallprompt', hold);
    return () => window.removeEventListener('beforeinstallprompt', hold);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    try {
      const at = Number(window.localStorage.getItem(SNOOZE_KEY) || '0');
      if (at && Date.now() - at < SNOOZE_MS) return;
    } catch {}

    const platform: InstallPlatform = currentPlatform();
    let cancelled = false;

    // Chrome's own install prompt would offer the web app; Android has the real one.
    const onPrompt = (e: Event) => {
      e.preventDefault();
      if (platform === 'desktop') setOffer({ kind: 'desktop', prompt: e as BeforeInstallPromptEvent });
    };
    const onInstalled = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if (platform === 'android') {
      fetch('/api/android-release')
        .then((r) => (r.ok ? (r.json() as Promise<AndroidRelease>) : null))
        .then((release) => {
          if (!cancelled && release?.available) setOffer({ kind: 'android', release });
        })
        .catch(() => {});
    } else if (platform === 'ios') {
      const t = window.setTimeout(() => !cancelled && setOffer({ kind: 'ios' }), 4000);
      return () => {
        cancelled = true;
        window.clearTimeout(t);
        window.removeEventListener('beforeinstallprompt', onPrompt);
        window.removeEventListener('appinstalled', onInstalled);
      };
    }

    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const snooze = () => {
    setOffer(null);
    try {
      window.localStorage.setItem(SNOOZE_KEY, String(Date.now()));
    } catch {}
  };

  const install = async () => {
    if (offer?.kind !== 'desktop') return;
    await offer.prompt.prompt();
    await offer.prompt.userChoice;
    setOffer(null);
  };

  if (!offer) return children ? <>{children}</> : null;

  const size = offer.kind === 'android' ? megabytes(offer.release.size) : null;
  const copy = {
    android: {
      title: 'Dhikrly for Android',
      body: 'A chime when each prayer begins, a home-screen widget and the Qibla compass. Signed in, it keeps the same prayers and adhkār as here.',
    },
    ios: {
      title: 'Install Dhikrly',
      body: 'Tap Share, then Add to Home Screen. It opens like an app and reads the Qur’an offline.',
    },
    desktop: {
      title: 'Install Dhikrly',
      body: 'Open it from your dock or Start menu, read the Qur’an offline and get prayer reminders.',
    },
  }[offer.kind];

  return (
    <>
      {children}
      <div
        role="dialog"
        aria-label={copy.title}
        className={`sheet-panel fixed left-1/2 z-[9998] w-[calc(100%-24px)] max-w-[400px] -translate-x-1/2 rounded-[var(--radius-card)] bg-bg p-5 text-ink shadow-[var(--shadow-dialog)] ring-1 ring-line ${
          hasTabBar ? 'bottom-[calc(96px+env(safe-area-inset-bottom))]' : 'bottom-[calc(16px+env(safe-area-inset-bottom))]'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <DhikrlyMark size={48} />
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold leading-tight">{copy.title}</p>
            <p className="mt-1 text-[14.5px] leading-snug text-ink-2">{copy.body}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={snooze}
            className="h-11 flex-1 cursor-pointer rounded-[var(--radius-button)] bg-fill text-[15px] font-semibold text-ink"
          >
            Not now
          </button>
          {offer.kind === 'android' && (
            <a href={ANDROID_APK_HREF} onClick={snooze} className="s-btn s-btn--primary inline-flex h-11 flex-1 items-center justify-center text-[15px] no-underline">
              {size ? `Download, ${size}` : 'Download'}
            </a>
          )}
          {offer.kind === 'ios' && (
            <a href={siteHref('/download#iphone')} onClick={snooze} className="s-btn s-btn--primary inline-flex h-11 flex-1 items-center justify-center text-[15px] no-underline">
              Show me how
            </a>
          )}
          {offer.kind === 'desktop' && (
            <button type="button" onClick={install} className="s-btn s-btn--primary h-11 flex-1 text-[15px]">
              Install
            </button>
          )}
        </div>
        {offer.kind === 'android' && (
          <p className="mt-3 text-center text-[13px] text-ink-2">
            <a href={siteHref('/download#android')} className="text-ink-2 underline">
              How to install it
            </a>
          </p>
        )}
      </div>
    </>
  );
}
