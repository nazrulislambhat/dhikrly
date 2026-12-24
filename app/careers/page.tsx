'use client';

import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead } from '@/components/site/SiteShell';
import { Mark } from '@/components/ui/Mark';
import { ButtonLink } from '@/components/ui/Button';
import { Bullet } from '@/components/ui/Check';

const CAREERS_EMAIL = 'nazrul@stacknothing.com';

const MAILTO = `mailto:${CAREERS_EMAIL}?subject=${encodeURIComponent('CV for Dhikrly')}&body=${encodeURIComponent(
  'Assalamu Alaikum,\n\nI’d like to help build Dhikrly. My CV is attached.\n\nWhat I’ve built:\n\nWhat I’d like to work on:\n',
)}`;

const VALUES = [
  {
    star: 'prayed' as const,
    title: 'Precision and authenticity',
    desc: 'Every Qur’ān text, prayer time and prophetic narration is checked against primary sources before release.',
  },
  {
    star: 'next' as const,
    title: 'Calm, deliberate craft',
    desc: 'We build calm tools without ads, dark patterns or gamification.',
  },
  {
    star: 'qibla' as const,
    title: 'Offline-first engineering',
    desc: 'Everything essential runs on the device, so it stays fast without a good connection.',
  },
];

const INCLUDE = [
  'Your CV, or a link to your portfolio',
  'Work you’re proud of, with links if you can',
  'What you’d like to help with: engineering, design or content',
];

export default function CareersPage() {
  const [dark, toggleDark] = useTheme();

  return (
    <SiteShell active="careers" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        fullBleed
        title="Careers"
        subtitle="Help build Dhikrly. Send your CV straight to us by email."
      />

      <main className="z-content-wrap py-6 sm:py-8 space-y-6">
        <section className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5 items-start">
          <div className="z-tile p-6 sm:p-8 space-y-5">
            <h2 className="font-sans text-2xl sm:text-3xl font-bold text-ink leading-tight">
              Build software people rely on every day
            </h2>

            <p className="text-sm sm:text-base text-ink-2 leading-relaxed">
              If you care about clean architecture, apps that work offline and careful typography, we’d like to
              hear from you. Email your CV to{' '}
              <a href={MAILTO} className="font-semibold text-tint hover:underline">
                {CAREERS_EMAIL}
              </a>{' '}
              with a few lines about what you’ve built.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href={MAILTO} className="s-btn s-btn--primary min-h-11 px-6 text-[15px] no-underline">
                Email your CV
              </a>
              <ButtonLink href="/about" variant="soft" className="px-5 no-underline">
                About Dhikrly
              </ButtonLink>
            </div>
          </div>

          <div className="space-y-3">
            {VALUES.map((val) => (
              <div key={val.title} className="z-tile p-5 flex items-start gap-3.5">
                <Mark state={val.star} size={22} className="mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-sans text-base font-semibold text-ink">{val.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">{val.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="z-tile p-6 sm:p-8 space-y-4">
          <h2 className="font-sans text-lg font-semibold text-ink">What to send</h2>
          <ul className="space-y-2.5">
            {INCLUDE.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-ink-2 leading-relaxed">
                <Bullet className="mt-1 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </SiteShell>
  );
}
