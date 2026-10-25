'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Apple, Download, X } from 'lucide-react';

const BANNER_EXPIRY = new Date('2026-11-02T23:59:59Z').getTime();
const DISMISS_KEY = 'dhikrly_macos_banner_dismissed_v1';

export default function MacAppBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. If expired (after next week), do not show
    if (Date.now() > BANNER_EXPIRY) {
      return;
    }

    // 2. If running inside the desktop app, do not show
    const isDesktop =
      Boolean((window as any).dhikrlyDesktop?.isDesktop) ||
      Boolean(navigator.userAgent && navigator.userAgent.includes('Electron'));
    if (isDesktop) {
      return;
    }

    // 3. If user previously dismissed, do not show
    try {
      const isDismissed = localStorage.getItem(DISMISS_KEY) === 'true';
      if (!isDismissed) {
        setIsVisible(true);
      }
    } catch {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore
    }
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="macOS App Announcement"
      className="relative z-30 border-b border-primary/20 bg-gradient-to-r from-emerald-950/40 via-surface to-emerald-950/30 px-3.5 sm:px-4 py-2.5 text-xs text-ink shadow-xs backdrop-blur-md transition-all animate-in fade-in duration-300"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary border border-primary/25">
            <Apple className="h-4 w-4" />
          </span>
          <p className="truncate text-xs font-medium text-ink">
            <strong className="font-extrabold text-primary">
              Dhikrly for macOS is now available!
            </strong>
            <span className="hidden sm:inline text-muted ml-1.5 font-normal">
              Native Apple Silicon (.dmg) installer with offline speed and full privacy.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/downloads/Dhikrly-macOS.dmg"
            download="Dhikrly-macOS.dmg"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-fg shadow-xs hover:bg-primary-hover active:scale-95 transition-all no-underline"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .dmg</span>
          </a>
          <Link
            href="/download"
            className="hidden md:inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-muted hover:text-ink hover:border-primary/40 transition-all no-underline"
          >
            <span>Learn More</span>
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close banner"
            className="grid h-7 w-7 place-items-center rounded-xl text-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
