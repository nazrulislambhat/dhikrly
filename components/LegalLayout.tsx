'use client';

import { useEffect, useState } from 'react';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { PublicShell } from '@/components/zellige/PublicShell';

export interface LegalSection {
  id: string;
  label: string;
}

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections?: LegalSection[];
  children: React.ReactNode;
}

export default function LegalLayout({
  title,
  subtitle,
  lastUpdated,
  sections = [],
  children,
}: LegalLayoutProps) {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
    const existing = load<{ dark: boolean; sound?: boolean }>(SETTINGS_KEY, {
      dark,
      sound: true,
    });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  return (
    <PublicShell active="legal" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-8 sm:py-12">
        <div
          className={
            sections.length > 0
              ? 'grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 items-start'
              : 'max-w-3xl mx-auto'
          }
        >
          {/* Left Sticky Contents Rail matching 27-legal mockup */}
          {sections.length > 0 && (
            <aside aria-label="Contents" className="lg:sticky lg:top-24 space-y-3">
              <div className="text-[12px] text-ink-3 px-2.5 leading-snug">
                <div className="font-semibold text-ink-2">{title}</div>
                <div>Updated {lastUpdated}</div>
              </div>
              <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
                {sections.map((sec) => {
                  const isActive = activeId === sec.id;
                  return (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      onClick={() => setActiveId(sec.id)}
                      className={`rounded-[10px] px-3 py-2 text-[13px] whitespace-nowrap transition-colors no-underline ${
                        isActive
                          ? 'bg-cobalt-soft font-semibold text-cobalt'
                          : 'font-medium text-ink-2 hover:bg-tile hover:text-ink'
                      }`}
                    >
                      {sec.label}
                    </a>
                  );
                })}
              </nav>
            </aside>
          )}

          {/* Right Prose Column */}
          <div className="min-w-0 max-w-3xl">
            <header className="mb-7">
              {sections.length === 0 && (
                <p className="text-xs text-ink-3 mb-2">Updated {lastUpdated}</p>
              )}
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                {title}
              </h1>

              {/* Saffron "In short" summary banner matching 27-legal mockup */}
              <div className="mt-5 rounded-[18px] bg-saffron-soft border border-saffron/35 p-4 sm:p-5 text-sm text-ink leading-relaxed">
                <strong className="font-semibold">In short: </strong>
                {subtitle}
              </div>
            </header>

            <article className="w-full max-w-none [&_h2]:scroll-mt-24 [&_h2]:mb-3 [&_h2]:mt-8 first:[&_h2]:mt-0 [&_h2]:font-display [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ink [&_p]:mb-4 [&_p]:text-sm sm:[&_p]:text-[15px] [&_p]:leading-[1.75] [&_p]:text-ink-2 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul_li]:mb-2 [&_ul_li]:text-sm sm:[&_ul_li]:text-[15px] [&_ul_li]:leading-[1.75] [&_ul_li]:text-ink-2 [&_a]:text-cobalt [&_a]:underline [&_a]:underline-offset-2">
              {children}
            </article>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
