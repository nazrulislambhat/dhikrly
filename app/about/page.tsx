'use client';

import { appHref } from '@/lib/hosts';
import Link from 'next/link';
import { SiteShell, PageHead, SITE_WRAP } from '@/components/site/SiteShell';
import { useTheme } from '@/hooks/useTheme';

const PRINCIPLES = [
  {
    title: 'Every text has a source',
    body: 'Each duʿāʾ and ḥadīth names where it comes from, such as Ḥiṣn al-Muslim, al-Bukhārī or Muslim, and is checked against it before it ships.',
  },
  {
    title: 'Private by default',
    body: 'No ads and no trackers on what you read or pray. Your prayers and counts stay on your device unless you choose to sync.',
  },
  {
    title: 'Calm',
    body: 'No streak flames, leaderboards or points. A steady place to remember Allah, then put the phone down.',
  },
];

const link =
  'press inline-flex h-12 items-center justify-center rounded-[var(--radius-button)] px-5 text-[16px] font-semibold no-underline';

export default function AboutPage() {
  const [dark, toggleDark] = useTheme();

  return (
    <SiteShell active="about" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        title="Why we made Dhikrly"
        subtitle="Accurate and private. Built for daily prayer, adhkār with their sources, and the Qur’an, without the clutter."
      />

      <section className={`${SITE_WRAP} grid gap-10 md:grid-cols-[1.2fr_1fr] md:gap-16`}>
        <div className="max-w-[62ch] space-y-5 text-[18px] leading-relaxed text-ink md:text-[19px]">
          <p>
            Most prayer apps are loud. They are full of ads, ask for your location and contacts again
            and again, and turn worship into points. We wanted something closer to the masjid: you
            come in, you pray, you remember, and nothing pulls at you.
          </p>
          <p className="text-ink-2">
            Dhikrly is independent and works offline first. Every text, vowel mark and reference is
            checked against its classical source before it ships, and the parts of worship stay free,
            with no ads.
          </p>
        </div>

        <dl className="space-y-6">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="border-t border-ink pt-3">
              <dt className="text-[18px] font-bold text-ink">{p.title}</dt>
              <dd className="mt-1 text-[16px] leading-relaxed text-ink-2">{p.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${SITE_WRAP} pt-16 md:pt-24`} aria-label="A ḥadīth on Āyat al-Kursī">
        <figure className="rounded-[var(--radius-card)] bg-alt px-6 py-10 md:px-16 md:py-14">
          <p className="font-quran text-[26px] leading-[1.9] text-ink md:text-[34px]" dir="rtl" lang="ar">
            «مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ»
          </p>
          <blockquote className="mt-5 max-w-[60ch] text-[18px] leading-relaxed text-ink md:text-[20px]">
            “Whoever recites Āyat al-Kursī after every obligatory prayer, nothing stands between him and
            Paradise except death.”
          </blockquote>
          <figcaption className="mt-3 text-[15px] text-ink-2">an-Nasāʾī, as-Sunan al-Kubrā</figcaption>
        </figure>
      </section>

      <section className={`${SITE_WRAP} grid gap-10 pt-16 md:grid-cols-2 md:gap-16 md:pt-24`}>
        <div>
          <h2 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em] md:text-[36px]">
            Found a mistake?
          </h2>
          <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-ink-2">
            If a vowel mark, meaning or reference looks wrong, tell us. We check it against the source
            and correct it.
          </p>
          <Link href="/contact" className={`${link} mt-5 bg-tint-soft text-tint`}>
            Send a correction
          </Link>
        </div>
        <div>
          <h2 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em] md:text-[36px]">
            Start without an account
          </h2>
          <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-ink-2">
            Open today’s prayer times, read the morning adhkār or the Qur’an straight away. Sign in only
            if you want sync.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href={appHref('/today')} className={`${link} bg-tint text-on-tint`}>
              Open Dhikrly
            </Link>
            <Link href={appHref('/adhkar')} className={`${link} bg-fill text-ink`}>
              Adhkār
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
