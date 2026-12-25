'use client';

import { DhikrlyIcon } from '@/components/icons/DhikrlyIcon';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import AuthModal from '@/components/AuthModal';
import { DhikrlyLogo } from '@/components/ui/Logo';
import { APP_ORIGIN, SITE_ORIGIN, appHref } from '@/lib/hosts';

/** Website and app on their own hosts (lib/hosts.ts). */
const isSplit = Boolean(SITE_ORIGIN && APP_ORIGIN);

export type SitePage =
  | 'home'
  | 'pro'
  | 'about'
  | 'contact'
  | 'download'
  | 'pipeline'
  | 'tech'
  | 'careers'
  | 'legal';

interface SiteShellProps {
  active?: SitePage;
  dark: boolean;
  onToggleDark?: () => void;
  footerFlush?: boolean;
  children: ReactNode;
}

/** Width and side margins shared by the website header, sections and footer. */
export const SITE_WRAP = 'mx-auto w-full max-w-[1280px] px-5 md:px-10 lg:px-20';

const NAV = [
  { href: '/#features', label: 'Features', key: 'features' },
  { href: '/pro', label: 'Support', key: 'pro' },
  { href: '/about', label: 'About', key: 'about' },
] as const;

const FOOTER: { title: string; links: [string, string][] }[] = [
  {
    title: 'App',
    links: [
      ['/today', 'Today'],
      ['/salah', 'Prayer times'],
      ['/quran', 'Qur’an'],
      ['/adhkar', 'Adhkār'],
      ['/masjids', 'Masjid finder'],
      ['/qibla', 'Qibla'],
    ],
  },
  {
    title: 'Dhikrly',
    links: [
      ['/about', 'About'],
      ['/pro', 'Support'],
      ['/download', 'Download'],
      ['/pipeline', 'Roadmap'],
      ['/changelog', 'Changelog'],
      ['/tech', 'How it’s built'],
      ['/careers', 'Careers'],
      ['/contact', 'Contact'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['/privacy-policy', 'Privacy'],
      ['/terms', 'Terms'],
    ],
  },
];

/** Public website frame: a plain header, the page, and a quiet footer. */
export function SiteShell({ active, dark, footerFlush = false, children }: SiteShellProps) {
  const [authView, setAuthView] = useState<'signin' | 'signup' | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    const open = (e: Event) => {
      if (isSplit) {
        window.location.href = appHref('/today?signin=1');
        return;
      }
      const detail = (e as CustomEvent<'signin' | 'signup'>).detail;
      setAuthView(detail === 'signup' ? 'signup' : 'signin');
    };
    window.addEventListener('dhikrly:open-auth', open);
    return () => window.removeEventListener('dhikrly:open-auth', open);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-bg text-ink antialiased">
      <a
        href="#site-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[12px] focus:bg-tint focus:px-4 focus:py-2 focus:text-on-tint"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
        <div className={`${SITE_WRAP} flex h-16 items-center gap-8 md:h-[72px]`}>
          <Link href="/" aria-label="Dhikrly home" className="mr-auto flex items-center text-ink no-underline">
            <DhikrlyLogo size={24} />
          </Link>
          <nav aria-label="Website" className="hidden items-center gap-8 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active === item.key ? 'page' : undefined}
                className={`text-[15px] font-medium no-underline transition-colors hover:text-ink ${
                  active === item.key ? 'text-ink' : 'text-ink-2'
                }`}
              >
                {item.label}
              </Link>
            ))}
            {!user &&
              (isSplit ? (
                // Signing in belongs to the app's host, where the session is kept.
                <a href={appHref('/today?signin=1')} className="text-[15px] font-medium text-ink-2 no-underline hover:text-ink">
                  Sign in
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthView('signin')}
                  className="cursor-pointer text-[15px] font-medium text-ink-2 hover:text-ink"
                >
                  Sign in
                </button>
              ))}
          </nav>
          <a
            href={appHref('/today')}
            className="s-btn s-btn--primary inline-flex h-11 items-center px-[18px] text-[15px] no-underline"
          >
            Open app
          </a>
        </div>
      </header>

      <div id="site-main" className="flex-1">
        {children}
      </div>

      <footer className={`border-t border-line ${footerFlush ? 'mt-0' : 'mt-20 md:mt-28'}`}>
        <div className={`${SITE_WRAP} grid grid-cols-2 gap-8 py-10 md:grid-cols-[2fr_1fr_1fr_1fr] md:gap-10 md:py-14`}>
          <div className="col-span-2 md:col-span-1">
            <p className="text-ink">
              <DhikrlyLogo size={24} />
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] leading-relaxed text-ink-2">
              Engineered in Bengaluru
              <DhikrlyIcon name="bengaluru" size={20} className="-mt-0.5" />
            </p>
          </div>
          {FOOTER.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-[14px] font-semibold text-ink">{col.title}</p>
              <ul className="mt-2">
                {col.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-[15px] leading-[2] text-ink-2 no-underline hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </footer>

      {authView && (
        <AuthModal dark={dark} initialView={authView} onClose={() => setAuthView(null)} />
      )}
    </div>
  );
}

/** Page heading for website pages other than the landing page. */
export function PageHead({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  fullBleed?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className={`${SITE_WRAP} pt-12 pb-8 md:pt-20 md:pb-12`}>
      <h1 className="max-w-[18ch] text-[40px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink md:text-[64px]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-ink-2 md:mt-5 md:text-[20px]">
          {subtitle}
        </p>
      )}
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}
