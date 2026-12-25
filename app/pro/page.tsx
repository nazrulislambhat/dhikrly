'use client';

import { appHref } from '@/lib/hosts';
import { useState } from 'react';
import Link from 'next/link';
import { SiteShell, PageHead, SITE_WRAP } from '@/components/site/SiteShell';
import DhikrlyProModal from '@/components/DhikrlyProModal';
import { useTheme } from '@/hooks/useTheme';

const FREE = [
  'Prayer times and adhān',
  'Adhkār and the duʿāʾ library, each with its source',
  'The Qur’an with offline audio',
  'Tasbīḥ, qibla and qaḍāʾ',
  'Works offline once installed',
];

const SUPPORT = [
  'Keeps every feature free for everyone',
  'Pays for sync across your devices',
  'Pays for Qur’an audio delivery and its mirrors',
  'Keeps Dhikrly free of ads',
  'Funds the native apps',
];

/** What support pays for. Status is plain: live now, or being built. */
const WORK: { title: string; status: 'Live' | 'Being built'; body: string }[] = [
  {
    title: 'Halal scanner',
    status: 'Live',
    body: 'Scan a barcode, upload a photo or type an E-number, and see which additives are plant based, which come from insects or animals, and which to ask the maker about.',
  },
  {
    title: 'Sync across devices',
    status: 'Live',
    body: 'Prayers, bookmarks and notes on your phone and your computer, still working offline first.',
  },
  {
    title: 'Soundscapes and recitation',
    status: 'Live',
    body: 'Rain, courtyard wind and reciter playback for tahajjud and reading, made on your device.',
  },
  {
    title: 'Weekly and monthly insights',
    status: 'Live',
    body: 'Your prayer patterns over weeks and months, without badges or streaks. Worked out on your device.',
  },
  {
    title: 'Zakāt calculator',
    status: 'Live',
    body: 'Niṣāb by silver (595 g) or gold (85 g), across cash, gold, shares and debts.',
  },
  {
    title: 'Ḥifẓ coach',
    status: 'Being built',
    body: 'Listens as you recite, notes where you hesitate and plans your revision. The audio stays on your device.',
  },
  {
    title: 'Family khatm groups',
    status: 'Being built',
    body: 'Share out the juzʾ of a khatm with family and friends, without feeds or chat.',
  },
];

const FAQS = [
  {
    q: 'Will prayer or the Qur’an ever go behind a paywall?',
    a: 'No. Prayer times, qibla, the Qur’an, adhkār and tasbīḥ stay free, with no ads.',
  },
  {
    q: 'Why ask for support at all?',
    a: 'Gifts pay for hosting, sync, Qur’an audio and the time it takes to keep everything correct.',
  },
  {
    q: 'Can I use Dhikrly without an account?',
    a: 'Yes. Everything works on your device by default. An account only adds sync.',
  },
  {
    q: 'How is Dhikrly paid for?',
    a: 'By people who choose to give. There are no investors to answer to and no ad networks.',
  },
];

export default function SupportPage() {
  const [dark, toggleDark] = useTheme();
  const [showModal, setShowModal] = useState(false);

  return (
    <SiteShell active="pro" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        title="Support Dhikrly"
        subtitle="Dhikrly is free and stays free. If you can give, your gift pays for what it costs to run, and keeps it free for people who can’t."
      />

      <section className={`${SITE_WRAP} grid gap-10 md:grid-cols-2 md:gap-16`} aria-label="Free and support">
        <div className="border-t border-ink pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[28px] font-extrabold tracking-[-0.03em]">Free</h2>
            <span className="text-[17px] font-semibold">For everyone</span>
          </div>
          <ul className="mt-2">
            {FREE.map((item) => (
              <li key={item} className="border-b border-line py-3 text-[16.5px] leading-snug">
                {item}
              </li>
            ))}
          </ul>
          <Link
            href={appHref('/today')}
            className="s-btn s-btn--secondary mt-5 inline-flex h-12 items-center px-5 text-[16px] no-underline"
          >
            Start using Dhikrly
          </Link>
        </div>
        <div className="border-t-[3px] border-tint pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[28px] font-extrabold tracking-[-0.03em]">Support</h2>
            <span className="text-[17px] font-semibold text-tint">Any amount</span>
          </div>
          <ul className="mt-2">
            {SUPPORT.map((item) => (
              <li key={item} className="border-b border-line py-3 text-[16.5px] leading-snug">
                {item}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="s-btn s-btn--primary mt-5 inline-flex h-12 items-center px-5 text-[16px]"
          >
            Give to Dhikrly
          </button>
        </div>
      </section>

      <section className={`${SITE_WRAP} pt-16 md:pt-24`} aria-labelledby="work">
        <h2 id="work" className="text-[30px] font-extrabold leading-tight tracking-[-0.035em] md:text-[44px]">
          What your support pays for
        </h2>
        <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
          {WORK.map((w) => (
            <li key={w.title} className="border-t border-line py-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-[19px] font-bold text-ink">{w.title}</h3>
                <span className={`shrink-0 text-[14px] font-semibold ${w.status === 'Live' ? 'text-tint' : 'text-ink-2'}`}>
                  {w.status}
                </span>
              </div>
              <p className="mt-1.5 text-[16px] leading-relaxed text-ink-2">{w.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[16px]">
          <Link href="/pipeline" className="font-semibold text-tint">
            See the roadmap
          </Link>
        </p>
      </section>

      <section className={`${SITE_WRAP} pt-16 md:pt-24`} aria-labelledby="faq">
        <h2 id="faq" className="text-[30px] font-extrabold leading-tight tracking-[-0.035em] md:text-[44px]">
          Questions
        </h2>
        <dl className="mt-6 grid gap-x-12 md:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.q} className="border-t border-line py-5">
              <dt className="text-[18px] font-bold text-ink">{f.q}</dt>
              <dd className="mt-1.5 text-[16px] leading-relaxed text-ink-2">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {showModal && <DhikrlyProModal dark={dark} onClose={() => setShowModal(false)} />}
    </SiteShell>
  );
}
