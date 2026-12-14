'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Coffee, Moon, MoonStar, ShieldCheck, Sun, ArrowLeft } from 'lucide-react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import ScrollRevealText from '@/components/ScrollRevealText';
import { BrandLogo } from '@/components/BrandLogo';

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
    const existing = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark,
      sound: true,
    });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-ink)] transition-colors antialiased selection:bg-primary/20">
      {/* Nav */}
      <nav className="sticky top-0 z-10 border-b border-[var(--app-line)] bg-[var(--app-surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex w-[min(calc(100%-2rem),72rem)] items-center justify-between px-2 sm:px-4 lg:px-4 py-3.5">
          <Link
            href="/"
            className="flex items-center gap-3 text-primary transition-opacity hover:opacity-80"
            aria-label="Dhikrly home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-lg font-bold text-white shadow-xs" aria-hidden="true">
              ذ
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight text-[var(--app-ink)]">Dhikrly</span>
              <span className="hidden sm:block -mt-0.5 text-[10px] text-[var(--app-muted)]">A little, every day</span>
            <BrandLogo size="md" />
            <span className="hidden sm:block text-[10px] font-medium text-[var(--app-muted)] border-l border-[var(--app-line)] pl-3">
              A little, every day
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--app-line)] text-muted hover:text-ink transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              aria-label={dark ? 'Use light mode' : 'Use dark mode'}
              title={dark ? 'Use light mode' : 'Use dark mode'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--app-line)] px-3 py-1.5 text-xs font-semibold text-[var(--app-muted)] transition-colors hover:text-[var(--app-ink)] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to App</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Centered Editorial Header */}
      <header className="border-b border-[var(--app-line)] bg-[var(--app-surface)] py-12 sm:py-16 text-center">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 space-y-4">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-icon">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>LEGAL, PRIVACY & COMPLIANCE</span>
          </div>
          <ScrollRevealText
            as="h1"
            className="font-display text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:text-5xl"
          >
            {title}
          </ScrollRevealText>
          <p className="scroll-reveal scroll-delay-1 text-sm sm:text-base text-[var(--app-muted)] max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>
          <p className="scroll-reveal scroll-delay-2 text-xs font-medium text-[var(--app-muted)]">
            Last updated: {lastUpdated}
          </p>
        </div>
      </header>

      {/* Unified Document Content Card matching Home & App Width */}
      <main className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 py-8 sm:py-12">
        <div className="rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-6 sm:p-10 lg:p-12 shadow-xs">
          <article className="w-full max-w-none [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:border-b [&_h2]:border-[var(--app-line)] [&_h2]:pb-2 [&_h2]:font-display [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h2]:font-normal [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-normal [&_h3]:text-ink [&_p]:mb-4 [&_p]:text-sm sm:[&_p]:text-base [&_p]:leading-[1.8] [&_p]:text-[var(--app-muted)] [&_ul]:mb-6 [&_ul]:list-disc [&_ul]:pl-6 [&_ul_li]:mb-2 [&_ul_li]:text-sm sm:[&_ul_li]:text-base [&_ul_li]:leading-[1.8] [&_ul_li]:text-[var(--app-muted)] [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:opacity-80">
            {children}
          </article>
        </div>
      </main>

      {/* Centered Footer */}
      <footer className="border-t border-[var(--app-line)] bg-[var(--app-surface)] py-10">
        <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 text-center space-y-4">
          <p className="font-arabic text-xl text-primary/80" dir="rtl" lang="ar">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-[var(--app-muted)]">
            <Link href="/about" className="transition-colors hover:text-ink">
              About
            </Link>
            <Link href="/privacy-policy" className="transition-colors hover:text-ink">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-ink">
              Terms
            </Link>
            <Link href="/contact" className="transition-colors hover:text-ink">
              Contact
            </Link>
            <Link href="/tech" className="transition-colors hover:text-ink">
              Architecture
            </Link>
          </div>
          <p className="text-[11px] text-[var(--app-muted)]">
            © {new Date().getFullYear()} Dhikrly. Built with sincerity for the global Ummah.
          </p>
        </div>
      </footer>
    </div>
  );
}
