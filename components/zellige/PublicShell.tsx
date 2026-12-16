'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface PublicShellProps {
  active?: 'home' | 'pro' | 'about' | 'contact' | 'download' | 'pipeline' | 'tech' | 'legal';
  dark: boolean;
  onToggleDark: () => void;
  footerFlush?: boolean;
  children: ReactNode;
}

const NAV_LINKS = [
  { href: '/#features', label: 'Features', key: 'features' },
  { href: '/salah', label: 'Prayer times', key: 'salah' },
  { href: '/download', label: 'Download', key: 'download' },
  { href: '/pro', label: 'Pro', key: 'pro' },
  { href: '/about', label: 'About', key: 'about' },
];

/**
 * Shared public & editorial shell matching Zellige mockups 23-pro through 28-roadmap:
 * white/tile top navigation bar without the app rail sidebar, and deep-cobalt footer.
 */
export function PublicShell({
  active,
  dark,
  onToggleDark,
  footerFlush = false,
  children,
}: PublicShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  return (
    <div className="min-h-dvh flex flex-col bg-page text-ink antialiased overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-hairline bg-tile">
        <div className="mx-auto flex h-16 w-[min(calc(100%-24px),1120px)] items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-ink hover:opacity-85 no-underline shrink-0"
          >
            <KhatamStar state="next" size={26} />
            <span className="font-display text-[19px] font-bold tracking-tight text-ink">
              Dhikrly
            </span>
          </Link>

          <div className="flex items-center gap-6 shrink-0">
            <nav aria-label="Public navigation" className="hidden md:flex items-center gap-6">
              {NAV_LINKS.map((item) => {
                const isActive = active === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`text-[13px] no-underline transition-colors ${
                      isActive
                        ? 'font-bold text-cobalt'
                        : 'font-medium text-ink-2 hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? 'Switch to Glaze light theme' : 'Switch to Night dark theme'}
              className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink-2 hover:text-ink cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/salah"
              className="hidden sm:inline-flex z-pill z-pill-primary h-9 px-4 text-[13px]"
            >
              Open Dhikrly
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="grid md:hidden h-9 w-9 place-items-center rounded-full border border-hairline bg-page text-ink cursor-pointer"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-hairline bg-tile px-4 py-3 space-y-2">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-[12px] px-3 py-2 text-[14px] no-underline ${
                    active === item.key
                      ? 'bg-cobalt-soft font-semibold text-cobalt'
                      : 'text-ink-2 hover:bg-page hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <Link
              href="/salah"
              onClick={() => setMenuOpen(false)}
              className="z-pill z-pill-primary w-full h-10 text-[13px] justify-center"
            >
              Open Dhikrly
            </Link>
          </div>
        )}
      </header>

      <div className="flex-1">{children}</div>

      <footer className={`bg-cobalt-deep text-white py-12 border-t border-cobalt/30 ${footerFlush ? 'mt-0' : 'mt-16'}`}>
        <div className="mx-auto w-[min(calc(100%-24px),1120px)] grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <KhatamStar state="next" size={24} />
              <span className="font-display text-[17px] font-bold text-white">Dhikrly</span>
            </div>
            <p className="text-[13px] text-white/75 max-w-xs leading-relaxed">
              Free, private, works offline. Built with quiet care for daily prayer, authentic adhkār, and the Holy Qur’ān.
            </p>
          </div>

          <div className="space-y-2 text-[13px]">
            <div className="font-semibold text-white">App</div>
            <ul className="space-y-1.5 text-white/75">
              <li><Link href="/" className="hover:text-white no-underline">Today</Link></li>
              <li><Link href="/salah" className="hover:text-white no-underline">Prayer times</Link></li>
              <li><Link href="/adhkar" className="hover:text-white no-underline">Adhkār</Link></li>
              <li><Link href="/quran" className="hover:text-white no-underline">Qur’an</Link></li>
              <li><Link href="/tasbeeh" className="hover:text-white no-underline">Tasbīḥ</Link></li>
              <li><Link href="/qibla" className="hover:text-white no-underline">Qibla</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-[13px]">
            <div className="font-semibold text-white">Dhikrly</div>
            <ul className="space-y-1.5 text-white/75">
              <li><Link href="/about" className="hover:text-white no-underline">About</Link></li>
              <li><Link href="/contact" className="hover:text-white no-underline">Contact</Link></li>
              <li><Link href="/download" className="hover:text-white no-underline">Download</Link></li>
              <li><Link href="/pro" className="hover:text-white no-underline">Pro</Link></li>
              <li><Link href="/pipeline" className="hover:text-white no-underline">Roadmap</Link></li>
              <li><Link href="/tech" className="hover:text-white no-underline">Under the hood</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-[13px]">
            <div className="font-semibold text-white">Legal</div>
            <ul className="space-y-1.5 text-white/75">
              <li><Link href="/privacy-policy" className="hover:text-white no-underline">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-white no-underline">Terms</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
