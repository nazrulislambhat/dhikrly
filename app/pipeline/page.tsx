'use client';

import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead } from '@/components/site/SiteShell';
import { Mark } from '@/components/ui/Mark';
import { Tick } from '@/components/ui/Check';

interface Priority {
  title: string;
  when: string;
  why: string;
  parts: string[];
  done: string;
}

/** What we build, in order. Each step starts when the one before it is done. */
const PRIORITIES: Priority[] = [
  {
    title: 'Our own backend on Railway',
    when: 'Now',
    why: 'Everything after this, the reminders and both native apps, talks to one API. Moving now, with no users to migrate, costs almost nothing.',
    parts: [
      'Postgres on Railway in place of Supabase',
      'Sign-in with Better Auth: Google, and email with password',
      'A versioned API, /api/v1, described in an OpenAPI file',
      'Adhkār, duʿāʾ, the 99 Names and Sunnah lists as shared JSON',
    ],
    done: 'The website runs entirely on Railway and Supabase is switched off.',
  },
  {
    title: 'Reminders that arrive with the app closed',
    when: 'Next',
    why: 'Reminders are the reason people open Dhikrly every day, and today they only fire while a tab is open.',
    parts: [
      'A small worker on Railway that wakes every minute',
      'Prayer and adhkār reminders through Web Push',
      'Android, computers, and iPhones that added Dhikrly to the Home Screen',
    ],
    done: 'Reminders arrive with Dhikrly closed on all three.',
  },
  {
    title: 'Native Android app',
    when: 'Then',
    why: 'Most of the people we build for use Android, and Google Play costs a one-time fee.',
    parts: [
      'Kotlin and Jetpack Compose, in the same repository',
      'Prayer reminders and the adhān scheduled on the phone, even offline',
      'First version: Today, prayer times, adhkār, tasbīḥ, Qibla and the Qur’an',
    ],
    done: 'The app is on Google Play.',
  },
  {
    title: 'Native iPhone app',
    when: 'When Android has users',
    why: 'Same API and content as Android, so most of the thinking is already done.',
    parts: [
      'Swift and SwiftUI',
      'Sign in with Apple, and in-app purchase for Dhikrly Pro',
      'Reminders scheduled on the phone, like Android',
    ],
    done: 'The app is on the App Store.',
  },
];

const SHIPPED = [
  'Halal scanner with ingredient check',
  'Nearest masjids, closest first',
  'Swiss redesign and Horizon icon',
  'Accent colours',
  'Offline Qur’an pack',
  '10,000 Istighfār tracker',
];

const PARKED = ['Encrypted sync', 'Apple Watch and Wear OS', 'Family groups', 'Recitation feedback'];

export default function PipelinePage() {
  const [dark, toggleDark] = useTheme();

  return (
    <SiteShell active="pipeline" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        fullBleed
        title="What we're building"
        subtitle="Four things, in order. Each one starts when the one before it is done."
      />
      <main className="z-content-wrap space-y-5 py-6 sm:py-8">
        <ol className="m-0 grid list-none gap-3 p-0 sm:gap-4" aria-label="Priorities">
          {PRIORITIES.map((p, i) => (
            <li key={p.title} className="z-tile p-5 sm:p-7">
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8">
                <div className="flex gap-4">
                  <Mark state={i === 0 ? 'next' : 'later'} size={40}>
                    {i + 1}
                  </Mark>
                  <div className="min-w-0">
                    <p className={`text-[13px] font-semibold ${i === 0 ? 'text-tint' : 'text-ink-2'}`}>{p.when}</p>
                    <h2 className="mt-0.5 font-sans text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[26px]">
                      {p.title}
                    </h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{p.why}</p>
                  </div>
                </div>
                <div className="min-w-0 md:border-l md:border-line md:pl-8">
                  <ul className="m-0 list-none space-y-2 p-0">
                    {p.parts.map((part) => (
                      <li key={part} className="flex items-start gap-2.5 text-[14px] leading-snug text-ink">
                        <Mark state="brand" size={14} className="mt-0.5" />
                        <span>{part}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 border-t border-line pt-3 text-[14px] leading-relaxed text-ink">
                    <span className="font-semibold">Done when: </span>
                    {p.done}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          <section className="z-tile p-5 sm:p-6" aria-labelledby="shipped-title">
            <h2 id="shipped-title" className="font-sans text-[17px] font-bold text-ink">
              Shipped recently
            </h2>
            <ul className="m-0 mt-3 list-none space-y-2 p-0">
              {SHIPPED.map((s) => (
                <li key={s} className="flex items-center gap-2.5 text-[14px] text-ink">
                  <Tick size={15} className="text-tint" />
                  {s}
                </li>
              ))}
            </ul>
          </section>
          <section className="z-tile p-5 sm:p-6" aria-labelledby="parked-title">
            <h2 id="parked-title" className="font-sans text-[17px] font-bold text-ink">
              Parked for now
            </h2>
            <p className="mt-1 text-[13px] text-ink-2">Ideas we like, not started until the four above are done.</p>
            <ul className="m-0 mt-3 list-none space-y-2 p-0">
              {PARKED.map((s) => (
                <li key={s} className="text-[14px] text-ink-2">
                  {s}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="z-tile flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-sans text-[17px] font-bold text-ink">What runs Dhikrly today</h2>
            <p className="mt-0.5 text-[13px] text-ink-2">Every library and service we use, and why.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/tech" className="s-btn s-btn--primary px-4 no-underline">
              See the tech stack
            </Link>
            <Link href="/contact" className="s-quiet no-underline">
              Get in touch
            </Link>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
