'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Copy, Send } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { HeroPanel } from '@/components/zellige/HeroPanel';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

type InquiryCategory = 'islamic' | 'feature' | 'bug' | 'privacy';

interface CategoryConfig {
  id: InquiryCategory;
  title: string;
  desc: string;
  subjectPrefix: string;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'islamic',
    title: 'A mistake in a text',
    desc: 'Corrections to Arabic vowel marks, meanings, or ḥadīth sources.',
    subjectPrefix: '[Religious Content Correction]',
  },
  {
    id: 'feature',
    title: 'A feature idea',
    desc: 'Suggestions for adhkār, prayer timings, soundscapes, or tools.',
    subjectPrefix: '[Feature Request / Feedback]',
  },
  {
    id: 'bug',
    title: 'Something isn’t working',
    desc: 'Issues on web, macOS app, prayer calculations, or audio.',
    subjectPrefix: '[Technical Bug Report]',
  },
  {
    id: 'privacy',
    title: 'Privacy or account',
    desc: 'Questions on local storage, encrypted sync, or account removal.',
    subjectPrefix: '[Privacy Inquiry]',
  },
];

export default function ContactPage() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });

  const [selectedCategory, setSelectedCategory] = useState<InquiryCategory>('islamic');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
      save(SETTINGS_KEY, { ...existing, dark: next });
      return next;
    });
  };

  const currentCategory = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('nazrul@stacknothing.com');
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const mailtoHref = `mailto:nazrul@stacknothing.com?subject=${encodeURIComponent(
    `${currentCategory.subjectPrefix} ${name ? `from ${name}` : ''}`.trim(),
  )}&body=${encodeURIComponent(
    `Assalamu Alaikum,\n\n${message || 'Message for Dhikrly:'}\n\nSender: ${name || 'Pilgrim'} ${email ? `(${email})` : ''}\nTopic: ${currentCategory.title}`,
  )}`;

  const inputCls =
    'w-full rounded-[14px] border border-hairline bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt';

  return (
    <div className="min-h-screen bg-page text-ink antialiased">
      <AppShell active="contact" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8 space-y-6">
          {/* HeroPanel matching 25-contact mockup */}
          <HeroPanel
            title="Contact us"
            subtitle="We read every message. Corrections to Arabic text or sources are checked carefully before anything changes."
          />

          {/* Composer + Side Info Column (matching 25-contact mockup) */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-4 items-start">
            <div className="z-tile p-6 sm:p-7 space-y-5">
              <div>
                <span className="text-xs font-medium text-ink-3 block mb-2">
                  What is it about?
                </span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`z-chip ${selectedCategory === cat.id ? 'is-active' : ''}`}
                    >
                      {cat.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1.5">
                    Your name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Zayd"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1.5">
                    Your email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">
                  Message
                </label>
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you noticed or would like improved…"
                  className={`${inputCls} resize-none leading-relaxed`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a href={mailtoHref} className="z-pill z-pill-primary h-11 px-6 text-xs">
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send message</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="z-pill z-pill-ghost h-11 px-4 text-xs"
                >
                  {copied ? (
                    <>
                      <KhatamStar state="qibla" size={14} />
                      <span className="text-mint-ink">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy email address</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <aside className="space-y-3">
              <div className="z-tile p-5">
                <h2 className="font-display text-base font-semibold text-ink">Reply time</h2>
                <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Usually within two days.
                </p>
              </div>

              <div className="z-tile p-5">
                <h2 className="font-display text-base font-semibold text-ink">Text corrections</h2>
                <p className="mt-1 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Include the sūrah, adhkār section, or ḥadīth source so we can verify quickly.
                </p>
              </div>

              <div className="z-tile p-5">
                <h2 className="font-display text-base font-semibold text-ink">Email</h2>
                <p className="mt-1 text-xs sm:text-sm text-cobalt font-mono">
                  nazrul@stacknothing.com
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3 text-xs text-ink-3 px-1">
                <Link href="/about" className="hover:text-ink">About</Link>
                <span>·</span>
                <Link href="/privacy-policy" className="hover:text-ink">Privacy</Link>
                <span>·</span>
                <Link href="/terms" className="hover:text-ink">Terms</Link>
              </div>
            </aside>
          </section>
        </main>
      </AppShell>
    </div>
  );
}
