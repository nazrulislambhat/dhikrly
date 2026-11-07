'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, ChevronRight, X } from 'lucide-react';
import AppleIcon from '@/components/AppleIcon';

const BANNER_EXPIRY = new Date('2026-11-02T23:59:59Z').getTime();
const DISMISS_KEY = 'dhikrly_macos_banner_dismissed_v1';

export default function MacAppBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. If expired (after next week), do not show
    if (Date.now() > BANNER_EXPIRY) {
      return;
    }

    // 2. If running inside the .dmg file (Native macOS app), NEVER show
    const isDmgApp =
      Boolean((window as any).dhikrlyDesktop?.isDesktop) ||
      Boolean((window as any).__IS_DHIKRLY_DMG__) ||
      Boolean(document.documentElement.classList.contains('desktop-app')) ||
      Boolean(document.documentElement.classList.contains('dhikrly-dmg-app')) ||
      Boolean(window.location.port === '39482') ||
      Boolean(window.location.search && window.location.search.includes('desktopApp=1')) ||
      Boolean(navigator.userAgent && (navigator.userAgent.includes('Electron') || navigator.userAgent.includes('DhikrlyDesktop')));

    if (isDmgApp) {
      return;
    }

    // 3. STRICT OS-LEVEL DETECTION: ONLY show for users on Apple macOS
    // Exclude Windows, Linux, Android, and iOS/iPadOS
    const ua = navigator.userAgent || '';
    const platform =
      (navigator as any).userAgentData?.platform || navigator.platform || '';

    const isMacOs =
      (/Macintosh|Mac OS X/i.test(ua) || /MacIntel|MacPPC|Mac68K|Mac/i.test(platform)) &&
      !/Windows|Linux|Android|CrOS/i.test(ua);

    // Filter out iOS / iPadOS (iPadOS reports MacIntel with touch points)
    const isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    const isMobile =
      window.innerWidth < 768 ||
      /android|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i.test(ua);

    if (!isMacOs || isIos || isMobile) {
      return;
    }

    // 4. If user previously dismissed, do not show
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
      className="hidden md:block [.desktop-app_&]:!hidden [.dhikrly-dmg-app_&]:!hidden relative z-50 w-full bg-[#073B3A] border-b border-[#0B6E4F]/40 text-[#F2F8EE] px-3.5 sm:px-6 py-2.5 antialiased font-sans transition-all animate-in fade-in duration-200"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:gap-4">
        {/* Left: Apple Icon & Announcement Text */}
        <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#041D1C] border border-[#6BBF59]/30 text-white shadow-xs">
            <AppleIcon className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
          <p className="truncate text-[12px] sm:text-[13px] tracking-tight leading-snug">
            <strong className="font-semibold text-white mr-1.5">
              Dhikrly for macOS is now available!
            </strong>
            <span className="hidden md:inline text-[#8DBEA9] font-normal">
              Native Apple Silicon (.dmg) installer with offline speed and full privacy.
            </span>
          </p>
        </div>

        {/* Right: Apple Pill CTA & Dismiss */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href="/downloads/Dhikrly-macOS.dmg"
            download="Dhikrly-macOS.dmg"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F] hover:bg-[#08A045] active:bg-[#073B3A] text-white px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-all active:scale-95 no-underline cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .dmg</span>
          </a>

          <Link
            href="/download"
            className="hidden sm:inline-flex items-center gap-0.5 text-[#DDB771] hover:text-[#6BBF59] text-xs font-medium transition-colors no-underline group cursor-pointer"
          >
            <span>Learn more</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss banner"
            className="grid h-7 w-7 place-items-center rounded-full text-[#8DBEA9] hover:text-white hover:bg-[#041D1C] active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
