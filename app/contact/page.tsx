'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Copy,
  Check,
  Sparkles,
  BookOpen,
  MessageSquare,
  Bug,
  ShieldCheck,
  Send,
  ExternalLink,
  Clock3,
  HeartHandshake,
  ArrowRight,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import ScrollRevealText from '@/components/ScrollRevealText';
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
    badgeColor: 'text-[#DDB771]',
  },
  {
    id: 'feature',
    title: 'Feature Ideas & Suggestions',
    desc: 'Requests for specific adhkār, prayer widgets, soundscapes, or workflow refinements.',
    icon: Sparkles,
    subjectPrefix: '[Feature Request / Feedback]',
    badgeColor: 'text-primary',
  },
  {
    id: 'bug',
    title: 'Bug Reports & Technical Help',
    desc: 'Issues on macOS app (.dmg), iOS Safari PWA, prayer times math, or audio playback.',
    icon: Bug,
    subjectPrefix: '[Technical Bug Report]',
    badgeColor: 'text-[#08A045]',
  },
  {
    id: 'privacy',
    title: 'Privacy, Data & Waqf',
    desc: 'Questions regarding zero-knowledge sync, account deletion, or project contributions.',
    icon: ShieldCheck,
    subjectPrefix: '[Privacy / Waqf Inquiry]',
    badgeColor: 'text-[#6BBF59]',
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
    `${currentCategory.subjectPrefix} ${name ? `from ${name}` : ''}`.trim()
  )}&body=${encodeURIComponent(
    `Assalamu Alaikum,\n\n${message || 'I would like to share the following feedback with the Dhikrly team:'}\n\nSender: ${name || 'Pilgrim'} ${email ? `(${email})` : ''}\nCategory: ${currentCategory.title}\nDevice: ${typeof window !== 'undefined' ? navigator.userAgent : ''}`
  )}`;

  return (
    <div className="min-h-screen bg-canvas text-ink antialiased selection:bg-primary/20">
      <AppShell active="contact" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-2rem),72rem)] px-3 py-10 sm:py-16 lg:px-6">
          
          {/* ── 1. Centered Hero Section ── */}
          <section className="text-center max-w-3xl mx-auto space-y-6">
            <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-bold text-primary tracking-wide">
              <MessageSquare className="h-3.5 w-3.5 text-[#DDB771]" />
              <span>DIRECT INQUIRIES & SUPPORT</span>
            </div>

            <p
              className="scroll-reveal scroll-delay-1 font-arabic text-xl sm:text-2xl text-primary/80 select-none tracking-wide"
              dir="rtl"
              lang="ar"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <ScrollRevealText
              as="h1"
              className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-ink leading-[1.12]"
            >
              We Welcome Every Pilgrim's Voice
            </ScrollRevealText>

            <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-muted leading-relaxed max-w-2xl mx-auto">
              Dhikrly is an independent waqf effort built with care for the Muslim community. Whether you spotted an Arabic diacritical mark to correct, have a feature request, or wish to say Salaam, every message is read personally.
            </p>

            {/* Direct Email Address Action Pill */}
            <div className="scroll-reveal scroll-delay-3 pt-2 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink shadow-xs">
                <Mail className="h-4 w-4 text-primary" />
                <span className="font-mono text-[13px]">nazrul@stacknothing.com</span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-primary/10 hover:bg-primary/20 text-primary px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer active:scale-95"
                  title="Copy email to clipboard"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-[#08A045]" />
                      <span className="text-[#08A045]">Copied</span>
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
              <h2 className="font-serif text-2xl sm:text-3xl text-ink font-normal tracking-tight">
                How Can We Help You?
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1">
                Select your inquiry topic below to prepare your message directly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const IconComponent = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs'
                        : 'border-border bg-surface hover:border-primary/40 shadow-xs'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`grid h-10 w-10 place-items-center rounded-xl bg-surface border border-border/70 ${cat.badgeColor}`}
                        >
                          <IconComponent className="h-5 w-5" />
                        </span>
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-primary ring-4 ring-primary/20" />
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-ink">{cat.title}</h3>
                      <p className="text-xs text-muted leading-relaxed">{cat.desc}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-primary pt-2 border-t border-border/60">
                      {isSelected ? 'Active topic ✓' : 'Select topic →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── 3. Centered Interactive Message Composer ── */}
          <section className="scroll-reveal scroll-delay-3 my-12 sm:my-16 max-w-2xl mx-auto">
            <div className="rounded-2xl border border-border bg-surface p-7 sm:p-10 space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/80 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    MESSAGE COMPOSER
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl text-ink font-normal mt-0.5">
                    {currentCategory.title}
                  </h3>
                </div>
                <span className="text-xs font-medium text-muted hidden sm:inline">
                  Recipient: <strong className="text-ink">nazrul@stacknothing.com</strong>
                </span>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Zayd"
                      className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                      Your Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. zayd@example.com"
                      className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Your Message / Details
                  </label>
                  <textarea
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      selectedCategory === 'islamic'
                        ? 'Please specify which du’a or verse, the current wording, and your suggested correction with reference…'
                        : selectedCategory === 'bug'
                          ? 'Please describe what you observed, your operating system (macOS / iOS / Android / Windows), and steps to reproduce…'
                          : 'Share your thoughts, suggestions, or words of encouragement…'
                    }
                    className="w-full rounded-xl border border-border bg-canvas p-3.5 text-xs text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all leading-relaxed"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <a
                    href={mailtoHref}
                    className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-fg px-6 py-3 text-xs font-bold hover:bg-primary-hover transition-all shadow-xs cursor-pointer active:scale-95 text-center"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Message via Email</span>
                    <span className="text-[10px] opacity-80">↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-canvas text-ink px-4 py-3 text-xs font-semibold hover:bg-surface transition-all cursor-pointer active:scale-95 text-center"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#08A045]" />
                        <span className="text-[#08A045]">Email Address Copied</span>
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
          <section className="scroll-reveal my-12 text-center max-w-xl mx-auto space-y-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                <Clock3 className="h-4 w-4" />
                Response Time Notice
              </span>
              <p className="text-xs text-muted leading-relaxed">
                We review every inbound note and aim to reply within <strong>2–3 business days</strong>. Sincere Islamic content corrections are given immediate priority. JazakAllahu khairan for your care and patience.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-muted pt-4">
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
              <Link href="/" className="hover:text-ink transition-colors text-primary font-bold">
                Back to Sanctuary App →
              </Link>
            </div>
          </section>

        </main>
      </AppShell>
    </div>
  );
}
