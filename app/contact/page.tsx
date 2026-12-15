'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Copy,
  Check,
  Lightbulb,
  BookOpen,
  Bug,
  ShieldCheck,
  Send,
  Clock3,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import ScrollRevealText from '@/components/ScrollRevealText';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

type InquiryCategory = 'islamic' | 'feature' | 'bug' | 'privacy';

interface CategoryConfig {
  id: InquiryCategory;
  title: string;
  desc: string;
  icon: React.ElementType;
  subjectPrefix: string;
  badgeColor: string;
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'islamic',
    title: 'Islamic & Text Integrity',
    desc: 'Corrections to Arabic tashkīl (vowels), translations, or ḥadīth reference attributions.',
    icon: BookOpen,
    subjectPrefix: '[Religious Content Correction]',
    badgeColor: 'text-carnelian',
  },
  {
    id: 'feature',
    title: 'Feature Ideas & Suggestions',
    desc: 'Requests for specific adhkār, prayer widgets, soundscapes, or workflow refinements.',
    icon: Lightbulb,
    subjectPrefix: '[Feature Request / Feedback]',
    badgeColor: 'text-lapis',
  },
  {
    id: 'bug',
    title: 'Bug Reports & Technical Help',
    desc: 'Issues on macOS app (.dmg), iOS Safari PWA, prayer times math, or audio playback.',
    icon: Bug,
    subjectPrefix: '[Technical Bug Report]',
    badgeColor: 'text-carnelian',
  },
  {
    id: 'privacy',
    title: 'Privacy, Data & Waqf',
    desc: 'Questions regarding zero-knowledge sync, account deletion, or project contributions.',
    icon: ShieldCheck,
    subjectPrefix: '[Privacy / Waqf Inquiry]',
    badgeColor: 'text-malachite',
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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  const handleToggleDark = () => {
    setDark((prev) => !prev);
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
    `${currentCategory.subjectPrefix} ${name ? `from ${name}` : ''}`.trim()
  )}&body=${encodeURIComponent(
    `Assalamu Alaikum,\n\n${message || 'I would like to share the following feedback with the Dhikrly team:'}\n\nSender: ${name || 'Pilgrim'} ${email ? `(${email})` : ''}\nCategory: ${currentCategory.title}\nDevice: ${typeof window !== 'undefined' ? navigator.userAgent : ''}`
  )}`;

  return (
    <div className="min-h-screen bg-bg-page text-ink antialiased selection:bg-lapis-tint">
      <AppShell active="contact" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 py-8 sm:py-12">
          
          {/* ── 1. Centered Hero Section ── */}
          <section className="text-center w-full space-y-6">
            <div className="scroll-reveal pk-badge pk-badge--next mx-auto">
              <InlayFlower tone="lapis" size={14} />
              <span className="uppercase tracking-wider">Direct Inquiries &amp; Support</span>
            </div>

            <p
              className="scroll-reveal scroll-delay-1 pk-ar text-2xl sm:text-3xl text-ink select-none"
              dir="rtl"
              lang="ar"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <ScrollRevealText
              as="h1"
              className="pk-display text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-ink leading-[1.12] max-w-4xl mx-auto"
            >
              We Welcome Every Pilgrim’s Voice
            </ScrollRevealText>

            <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-ink-muted leading-relaxed max-w-3xl mx-auto">
              Dhikrly is an independent waqf effort built with care for the Muslim community. Whether you spotted an Arabic diacritical mark to correct, have a feature request, or wish to say Salām, every message is read personally.
            </p>

            {/* Direct Email Address Action Bar */}
            <div className="scroll-reveal scroll-delay-3 pt-2 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 border border-frame bg-bg-raised px-4 py-2 text-xs font-semibold text-ink">
                <Mail className="h-4 w-4 text-lapis" />
                <span className="font-mono text-[13px]">nazrul@stacknothing.com</span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="ml-1 inline-flex items-center gap-1 border border-lapis bg-lapis-tint px-2.5 py-1 text-[11px] font-semibold text-lapis transition-colors cursor-pointer"
                  title="Copy email to clipboard"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-malachite" />
                      <span className="text-malachite">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* ── 2. Four Centered Inquiry Categories ── */}
          <section className="scroll-reveal scroll-delay-2 my-12 sm:my-16 space-y-6">
            <div className="text-center max-w-xl mx-auto">
              <h2 className="pk-display text-2xl sm:text-3xl text-ink font-normal tracking-tight">
                How Can We Help You?
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-1">
                Select your inquiry topic below to prepare your message directly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const IconComponent = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`text-left p-5 border transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-[1.5px] border-lapis bg-lapis-tint'
                        : 'border-frame bg-bg-raised hover:border-lapis'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`grid h-10 w-10 place-items-center bg-bg-panel border border-rule ${cat.badgeColor}`}
                        >
                          <IconComponent className="h-5 w-5" />
                        </span>
                        {isSelected && (
                          <InlayFlower tone="lapis" size={14} />
                        )}
                      </div>
                      <h3 className="font-semibold text-sm text-ink">{cat.title}</h3>
                      <p className="text-xs text-ink-muted leading-relaxed">{cat.desc}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-lapis pt-2 border-t border-vein">
                      {isSelected ? 'Active topic ✓' : 'Select topic →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── 3. Centered Interactive Message Composer ── */}
          <section className="scroll-reveal scroll-delay-3 my-10 sm:my-14 w-full">
            <div className="pk-frame pk-frame--raised p-7 sm:p-10 space-y-6">
              <div className="flex items-center justify-between border-b border-vein pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-lapis">
                    Message Composer
                  </span>
                  <h3 className="pk-display text-xl sm:text-2xl text-ink font-normal mt-0.5">
                    {currentCategory.title}
                  </h3>
                </div>
                <span className="text-xs font-medium text-ink-subtle hidden sm:inline">
                  Recipient: <strong className="text-ink">nazrul@stacknothing.com</strong>
                </span>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="pk-field">
                    <label htmlFor="contact-name" className="text-xs font-semibold text-ink uppercase tracking-wider">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Zayd"
                    />
                  </div>
                  <div className="pk-field">
                    <label htmlFor="contact-email" className="text-xs font-semibold text-ink uppercase tracking-wider">
                      Your Email (Optional)
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. zayd@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                    Your Message / Details
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      selectedCategory === 'islamic'
                        ? 'Please specify which du’ā or verse, the current wording, and your suggested correction with reference…'
                        : selectedCategory === 'bug'
                          ? 'Please describe what you observed, your operating system (macOS / iOS / Android / Windows), and steps to reproduce…'
                          : 'Share your thoughts, suggestions, or words of encouragement…'
                    }
                    className="w-full border-[1.5px] border-frame bg-bg-raised p-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-lapis focus:outline-none leading-relaxed"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <a
                    href={mailtoHref}
                    className="pk-btn pk-btn--primary w-full sm:w-auto flex-1 !py-3 text-xs text-center"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Message via Email</span>
                    <span className="text-[10px] opacity-80">↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="pk-btn pk-btn--outline w-full sm:w-auto !py-3 !px-5 text-xs"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-malachite" />
                        <span className="text-malachite">Email Address Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ── 4. Reassurance & Response Time Guarantee ── */}
          <section className="scroll-reveal my-10 text-center w-full space-y-4">
            <div className="border-l-2 border-lapis bg-bg-panel p-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lapis uppercase tracking-wider">
                <Clock3 className="h-4 w-4" />
                Response Time Notice
              </span>
              <p className="text-xs text-ink-muted leading-relaxed">
                We review every inbound note and aim to reply within <strong>2–3 business days</strong>. Sincere Islamic content corrections are given immediate priority. JazākAllāhu khayran for your care and patience.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-ink-subtle pt-4">
              <Link href="/about" className="hover:text-ink transition-colors">
                About Dhikrly
              </Link>
              <span>•</span>
              <Link href="/privacy-policy" className="hover:text-ink transition-colors">
                Privacy Policy
              </Link>
              <span>•</span>
              <Link href="/terms" className="hover:text-ink transition-colors">
                Terms of Service
              </Link>
              <span>•</span>
              <Link href="/" className="hover:text-ink transition-colors text-lapis font-semibold">
                Back to Sanctuary App →
              </Link>
            </div>
          </section>

        </main>
      </AppShell>
    </div>
  );
}
