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
    title: 'A reason to come back each day',
    when: 'Now',
    why: 'Dhikrly helps most when it’s part of every day, and a missed day shouldn’t feel like starting over.',
    parts: [
      'A ḥadīth a day, each with its named source, in the app and on the home screen widget',
      'A weekly summary, and streaks that forgive a missed day',
      'A gentle first week for people new to the app',
    ],
    done: 'Each day brings something new to read, and a missed day doesn’t break your progress.',
  },
  {
    title: 'Small things people ask for',
    when: 'Next',
    why: 'Each is small, and together they make the everyday parts of the app fit more people.',
    parts: [
      '10,000 istighfār over days',
      'Your own adhkār sets',
      'A reading screen for the 99 Names and the Sunnah',
      'A Qur’an picture on the home page',
    ],
    done: 'Each one is in the website and the Android app.',
  },
  {
    title: 'Dhikrly on Google Play',
    when: 'Then',
    why: 'Most of the people we build for use Android, and many won’t install an app from outside the Play Store.',
    parts: [
      'Crash reports from the Android app',
      'A public page for deleting your account',
      'The store listing, screenshots and Play’s forms',
      'Moving people who installed from GitHub over to Play',
    ],
    done: 'The app is on Google Play, built from the same code as today.',
  },
  {
    title: 'iPhone app',
    when: 'When Android has users',
    why: 'The same prayers, adhkār and Qur’an, with your account synced across both.',
    parts: [
      'Sign in with Apple',
      'Lock Screen and Home Screen widgets',
      'Dhikrly Pro in the app',
    ],
    done: 'The app is on the App Store.',
  },
];

const SHIPPED = [
  'Ramadan mode: fasts and qaḍāʾ, a khatmah plan by pages, ifṭār and suḥūr reminders',
  'The Qur’an page by page, with translation under each verse if you like',
  'Word by word reading that follows the recitation',
  'Home screen widgets: next prayer, tasbīḥ, Ramadan and a duʿāʾ a day',
  'Quiet hours, and reminders that keep going with the app closed',
  'Adhān at prayer time, with freely licensed recordings',
  'Android app, with the Qur’an saved for offline use',
  'Masjid map, and adding a missing masjid',
  'Light or dark that follows your phone',
  'A sky colour for each prayer on Today',
  'Halal scanner with ingredient check',
];

const PARKED = ['Our own backend on Railway', 'Family and friends: shared goals', 'Arabic for the prayer', 'Insights for the year'];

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
