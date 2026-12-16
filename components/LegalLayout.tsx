'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { MoonOutlineIcon, SunOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import BrandMark from '@/components/BrandMark';

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export default function LegalLayout({
  title,
  subtitle,
  lastUpdated,
  children,
}: LegalLayoutProps) {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark,
      sound: true,
    });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  return (
    <div className="min-h-screen bg-bg-page text-ink antialiased">
      {/* Nav */}
      <nav className="sticky top-0 z-10 border-b border-vein bg-bg-page">
        <div className="pk-nav mx-auto max-w-[var(--content-max)] justify-between">
          <Link href="/" className="pk-wordmark inline-flex items-center gap-2 no-underline">
            <BrandMark size={24} />
            <span>Dhikrly</span>
          </Link>

          <div className="flex items-center gap-[var(--space-3)]">
            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer"
              aria-label={dark ? 'Switch to Marble theme' : 'Switch to Onyx night theme'}
              title={dark ? 'Marble theme' : 'Onyx night'}
            >
              {dark ? <SunOutlineIcon /> : <MoonOutlineIcon />}
            </button>
            <Link
              href="/"
              className="pk-btn pk-btn--outline !py-2 !px-4 text-[14px]"
            >
              Back to app
            </Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <header className="border-b border-vein bg-bg-panel py-[var(--space-12)]">
        <div className="mx-auto max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] text-center space-y-4">
          <div className="inline-flex items-center gap-2 border border-rule bg-bg-raised px-3.5 py-1.5 text-[13px] font-medium text-ink-subtle">
            <InlayFlower tone="lapis" size={16} />
            <span>Legal, privacy and compliance</span>
          </div>
          <h1 className="pk-display text-[40px] md:text-[54px] font-semibold leading-[1.05] text-ink m-0">
            {title}
          </h1>
          <p className="text-[19px] leading-[1.6] text-ink-muted max-w-2xl mx-auto">
            {subtitle}
          </p>
          <p className="text-[13px] text-ink-subtle">
            Last updated: {lastUpdated}
          </p>
        </div>
      </header>

      {/* Document Content */}
      <main className="mx-auto max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] py-[var(--space-10)]">
        <div className="pk-frame pk-frame--raised">
          <article className="w-full max-w-none [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:border-b [&_h2]:border-vein [&_h2]:pb-2 [&_h2]:font-display [&_h2]:text-[28px] [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-ink [&_p]:mb-4 [&_p]:text-[16px] [&_p]:leading-[1.6] [&_p]:text-ink-muted [&_ul]:mb-6 [&_ul]:list-disc [&_ul]:pl-6 [&_ul_li]:mb-2 [&_ul_li]:text-[16px] [&_ul_li]:leading-[1.6] [&_ul_li]:text-ink-muted [&_a]:text-lapis [&_a]:underline [&_a]:underline-offset-4">
            {children}
          </article>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-vein bg-bg-page py-[var(--space-10)]">
        <div className="mx-auto max-w-[var(--content-max)] px-[var(--space-5)] md:px-[var(--space-10)] text-center space-y-4">
          <p className="pk-ar text-[26px] leading-[2] text-ink" dir="rtl" lang="ar">
            بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 text-[14px] font-medium text-ink">
            <Link href="/about" className="pk-tab no-underline">
              About
            </Link>
            <Link href="/privacy-policy" className="pk-tab no-underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="pk-tab no-underline">
              Terms
            </Link>
            <Link href="/contact" className="pk-tab no-underline">
              Contact
            </Link>
            <Link href="/tech" className="pk-tab no-underline">
              Architecture
            </Link>
          </div>
          <p className="text-[13px] text-ink-subtle">
            © {new Date().getFullYear()} Dhikrly.
          </p>
        </div>
      </footer>
    </div>
  );
}
