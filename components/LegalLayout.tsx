'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { KhatamStar } from '@/components/zellige/KhatamStar';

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
    <div className="min-h-screen bg-page text-ink antialiased">
      {/* Top Bar matching Zellige 27-legal mockup */}
      <nav className="sticky top-0 z-10 border-b border-hairline bg-tile">
        <div className="mx-auto flex w-[min(calc(100%-1.5rem),72rem)] items-center justify-between px-2 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 text-ink hover:opacity-80">
            <KhatamStar state="next" size={26} />
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              Dhikrly
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-ink cursor-pointer"
              aria-label={dark ? 'Use glaze light theme' : 'Use night dark theme'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/" className="z-pill z-pill-primary h-9 px-4 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Dhikrly</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-[min(calc(100%-1.5rem),64rem)] px-2 py-8 sm:py-12">
        <header className="mb-8">
          <p className="text-xs text-ink-3 mb-2">Updated {lastUpdated}</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink">
            {title}
          </h1>

          {/* Saffron "In short" summary box matching 27-legal mockup */}
          <div className="mt-5 rounded-[18px] bg-saffron-soft border border-saffron/35 p-4 sm:p-5 text-sm text-ink leading-relaxed">
            <strong className="font-semibold">In short: </strong>
            {subtitle}
          </div>
        </header>

        <div className="z-tile p-6 sm:p-10">
          <article className="w-full max-w-none [&_h2]:mb-3 [&_h2]:mt-8 first:[&_h2]:mt-0 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ink [&_p]:mb-4 [&_p]:text-sm sm:[&_p]:text-base [&_p]:leading-[1.75] [&_p]:text-ink-2 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul_li]:mb-2 [&_ul_li]:text-sm sm:[&_ul_li]:text-base [&_ul_li]:leading-[1.75] [&_ul_li]:text-ink-2 [&_a]:text-cobalt [&_a]:underline [&_a]:underline-offset-2">
            {children}
          </article>
        </div>
      </main>

      {/* Solid Cobalt Deep Footer matching 27-legal mockup */}
      <footer className="bg-cobalt-deep text-white py-10 mt-12">
        <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5">
              <KhatamStar state="next" size={22} />
              <span className="font-display text-base font-bold">Dhikrly</span>
            </div>
            <p className="mt-2 text-xs text-white/75">
              Free, private, works offline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-white/80">
            <Link href="/about" className="hover:text-white">About</Link>
            <Link href="/privacy-policy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
            <Link href="/tech" className="hover:text-white">Architecture</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
