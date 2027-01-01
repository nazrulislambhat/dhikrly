'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead } from '@/components/site/SiteShell';
import { Mark } from '@/components/ui/Mark';

type Category = 'web' | 'android' | 'content' | 'services';

interface TechItem {
  name: string;
  category: Category;
  what: string;
  link?: string;
}

const CATEGORIES: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Website' },
  { id: 'android', label: 'Android' },
  { id: 'content', label: 'Qur’an and content' },
  { id: 'services', label: 'Services' },
];

const TECH_STACK: TechItem[] = [
  {
    name: 'Next.js 16 and React 19',
    category: 'web',
    what: 'The website and the web app, written in TypeScript.',
    link: 'https://nextjs.org',
  },
  {
    name: 'Tailwind CSS 4 and our own tokens',
    category: 'web',
    what: 'One accent colour on ink and white, light and dark themes, Inter for the interface and Amiri for the Qur’an. The Android app is generated from the same token file.',
  },
  {
    name: 'Installable web app',
    category: 'web',
    what: 'A service worker and IndexedDB keep the app and saved Qur’an working offline.',
  },
  {
    name: 'Leaflet',
    category: 'web',
    what: 'The masjid map on the website, drawn with OpenStreetMap tiles.',
    link: 'https://leafletjs.com',
  },
  {
    name: 'Flutter',
    category: 'android',
    what: 'The Android app, in Dart. Prayer times, Qibla and Hijri dates come from a shared package tested against the website’s results.',
    link: 'https://flutter.dev',
  },
  {
    name: 'Kotlin on the phone',
    category: 'android',
    what: 'Exact alarms and a foreground service play the adhān on time, even when the app is closed, and set them again after a restart.',
  },
  {
    name: 'just_audio',
    category: 'android',
    what: 'Qur’an recitation with lock-screen controls, and downloads that carry on in the background.',
    link: 'https://pub.dev/packages/just_audio',
  },
  {
    name: 'flutter_map, geolocator and mobile_scanner',
    category: 'android',
    what: 'The masjid map, your location for prayer times and Qibla, and the halal barcode scanner.',
  },
  {
    name: 'Adhan',
    category: 'content',
    what: 'Prayer times worked out on your device, with the usual calculation methods and the Ḥanafī ʿaṣr.',
    link: 'https://github.com/batoulapps/adhan-js',
  },
  {
    name: 'Al Quran Cloud and Quran.com',
    category: 'content',
    what: 'Uthmānī text, translations and page numbers of the Madīnah muṣḥaf. Quran.com is the fallback and gives word-by-word meanings.',
    link: 'https://alquran.cloud/api',
  },
  {
    name: 'Islamic Network and EveryAyah',
    category: 'content',
    what: 'Verse-by-verse recitation, saved on your device for offline listening.',
    link: 'https://everyayah.com',
  },
  {
    name: 'Adhān recordings',
    category: 'content',
    what: 'Recordings from Makkah, Madinah and others under Creative Commons licences, each credited in the app.',
  },
  {
    name: 'OpenStreetMap',
    category: 'content',
    what: 'Nearby masjids and map tiles, plus masjids that people add and others nearby confirm.',
    link: 'https://www.openstreetmap.org',
  },
  {
    name: 'Open Food Facts',
    category: 'content',
    what: 'Barcode lookups for the halal scanner, checked against our own list of additives.',
    link: 'https://world.openfoodfacts.org',
  },
  {
    name: 'Supabase',
    category: 'services',
    what: 'Sign-in and sync between the website and the app, protected by row-level security. Without an account, everything stays on your device.',
    link: 'https://supabase.com',
  },
  {
    name: 'Vercel',
    category: 'services',
    what: 'Hosts the website. Speed Insights measures how fast pages load, without cookies.',
    link: 'https://vercel.com',
  },
  {
    name: 'Sentry',
    category: 'services',
    what: 'Reports errors on the website so we can fix them.',
    link: 'https://sentry.io',
  },
  {
    name: 'GitHub Actions',
    category: 'services',
    what: 'Tests every change, builds the Android app and publishes each new version.',
    link: 'https://github.com/features/actions',
  },
];

export default function TechStackPage() {
  const [dark, toggleDark] = useTheme();
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const shown = TECH_STACK.filter((item) => filter === 'all' || item.category === filter);

  return (
    <SiteShell active="tech" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        fullBleed
        title="What runs Dhikrly"
        subtitle="The libraries, data and services behind the website and the Android app, and why we use each one."
      />
      <main className="z-content-wrap space-y-5 py-6 sm:py-8">
        <section className="z-tile flex flex-col items-start gap-4 p-5 sm:flex-row sm:p-6">
          <Mark state="qibla" size={28} className="mt-0.5 shrink-0" />
          <div className="space-y-1.5">
            <h2 className="font-sans text-[19px] font-bold text-ink">No ads, and your worship stays yours</h2>
            <p className="text-[14px] leading-relaxed text-ink-2">
              There are no ad networks and no data brokers. Prayer times, tasbīḥ counts and saved Qur’an run on your
              device, and nothing leaves it unless you sign in to sync. We use Sentry to see errors and Vercel Speed
              Insights to see how fast pages load, and neither records what you read or pray.
            </p>
          </div>
        </section>

        <section aria-label="How it fits together" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 [&>*]:min-w-0">
          {[
            { title: 'Website', state: 'prayed' as const, desc: 'Next.js and React, installable and offline.' },
            { title: 'Android app', state: 'next' as const, desc: 'Flutter, with Kotlin for the adhān and alarms.' },
            { title: 'Qur’an and content', state: 'qibla' as const, desc: 'Open Qur’an APIs, OpenStreetMap and Open Food Facts.' },
            { title: 'Sync', state: 'later' as const, desc: 'Supabase, only if you choose to sign in.' },
          ].map((layer) => (
            <div key={layer.title} className="z-tile space-y-2 p-5">
              <div className="flex items-center gap-2">
                <Mark state={layer.state} size={14} />
                <h2 className="font-sans text-[15px] font-bold text-ink">{layer.title}</h2>
              </div>
              <p className="text-[14px] leading-relaxed text-ink-2">{layer.desc}</p>
            </div>
          ))}
        </section>

        <section className="z-tile space-y-5 p-5 sm:p-6" aria-labelledby="catalog-title">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 id="catalog-title" className="font-sans text-[20px] font-bold text-ink">
              Everything we use
            </h2>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
              {CATEGORIES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={filter === t.id}
                  onClick={() => setFilter(t.id)}
                  className={`z-chip ${filter === t.id ? 'is-on' : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 [&>*]:min-w-0">
            {shown.map((item) => (
              <article key={item.name} className="flex flex-col gap-2 rounded-[16px] border border-line bg-fill p-4">
                <h3 className="font-sans text-[16px] font-bold text-ink">{item.name}</h3>
                <p className="flex-1 text-[14px] leading-relaxed text-ink-2">{item.what}</p>
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] font-semibold text-tint hover:underline"
                  >
                    Website
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <div className="z-tile flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-sans text-[17px] font-bold text-ink">What we’re building next</h2>
            <p className="mt-0.5 text-[13px] text-ink-2">The muṣḥaf view, Ramadan mode, then Google Play.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/pipeline" className="s-btn s-btn--primary px-4 no-underline">
              See the plan
            </Link>
            <Link href="/about" className="s-quiet no-underline">
              About Dhikrly
            </Link>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
