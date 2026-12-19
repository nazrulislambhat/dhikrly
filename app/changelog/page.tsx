'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead } from '@/components/site/SiteShell';
import { Bullet } from '@/components/ui/Check';
import CHANGELOG from '@/public/changelog.json';

interface Release {
  version: string;
  date: string;
  title: string;
  added: string[];
  improved: string[];
  removed: string[];
}

type Kind = 'added' | 'improved' | 'removed';
const KINDS: { key: Kind; label: string }[] = [
  { key: 'added', label: 'Added' },
  { key: 'improved', label: 'Improved' },
  { key: 'removed', label: 'Removed' },
];

const releases = (CHANGELOG as { current: string; releases: Release[] }).releases;
const current = (CHANGELOG as { current: string }).current;

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** "Lead — detail" entries keep their lead in bold so long lines scan. */
function Entry({ text }: { text: string }) {
  const at = text.indexOf(' — ');
  if (at > 0 && at < 90) {
    return (
      <>
        <span className="font-semibold text-ink">{text.slice(0, at)}.</span> {text.slice(at + 3)}
      </>
    );
  }
  return <>{text}</>;
}

export default function ChangelogPage() {
  const [dark, toggleDark] = useTheme();
  const [kind, setKind] = useState<Kind | 'all'>('all');

  const counts = useMemo(
    () =>
      Object.fromEntries(
        KINDS.map(({ key }) => [key, releases.reduce((n, r) => n + (r[key]?.length ?? 0), 0)]),
      ) as Record<Kind, number>,
    [],
  );

  const shown = releases.filter((r) => kind === 'all' || (r[kind]?.length ?? 0) > 0);

  return (
    <SiteShell dark={dark} onToggleDark={toggleDark}>
      <PageHead
        title="Changelog"
        subtitle={`Every version of Dhikrly, newest first. You are on ${current}.`}
      />
      <main className="z-content-wrap space-y-6 pb-12">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')} className={`z-chip ${kind === 'all' ? 'is-on' : ''}`}>
            All <span className="tabular-nums">{releases.length}</span>
          </button>
          {KINDS.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)} className={`z-chip ${kind === key ? 'is-on' : ''}`}>
              {label} <span className="tabular-nums">{counts[key]}</span>
            </button>
          ))}
        </div>

        <ol className="m-0 list-none space-y-3 p-0" aria-label="Releases">
          {shown.map((r) => (
            <li key={r.version} id={`v${r.version}`} className="z-tile scroll-mt-24 p-5 sm:p-7">
              <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-8">
                <div>
                  <a href={`#v${r.version}`} className="s-number block text-[30px] leading-none text-ink no-underline">
                    {r.version}
                  </a>
                  <p className="mt-2 text-[13px] text-ink-2">{formatDate(r.date)}</p>
                  {r.version === current && (
                    <span className="z-chip is-on mt-2 inline-flex">Current</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[19px] font-bold leading-snug text-ink">{r.title}</h2>
                  <div className="mt-3 space-y-4">
                    {KINDS.filter(({ key }) => (kind === 'all' || kind === key) && (r[key]?.length ?? 0) > 0).map(({ key, label }) => (
                      <section key={key} aria-label={`${label} in ${r.version}`}>
                        <h3 className="text-[13px] font-semibold text-ink-2">{label}</h3>
                        <ul className="m-0 mt-1.5 list-none space-y-1.5 p-0">
                          {r[key].map((item, i) => (
                            <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed text-ink-2">
                              <Bullet size={14} className={`mt-[5px] ${key === 'removed' ? 'text-ink-3' : 'text-tint'}`} />
                              <span className="min-w-0">
                                <Entry text={item} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="z-tile flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-[17px] font-bold text-ink">What comes next</h2>
            <p className="mt-0.5 text-[13px] text-ink-2">The four things we are building, in order.</p>
          </div>
          <Link href="/pipeline" className="s-btn s-btn--primary px-4 no-underline">
            See the roadmap
          </Link>
        </div>
      </main>
    </SiteShell>
  );
}
