'use client';

import Link from 'next/link';
import { ArrowRight, Check, Download, Sparkles, Clock3, MoonStar } from 'lucide-react';
import ScrollRevealText from '@/components/ScrollRevealText';

export default function HeroCenteredSanctuary() {
  return (
    <section className="pt-16 pb-14 sm:pt-24 sm:pb-20 border-b border-border bg-gradient-to-b from-canvas via-surface/40 to-canvas">
      <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-3 sm:px-6 lg:px-8 text-center max-w-4xl space-y-6">
        
        {/* Eyebrow Pill */}
        <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1 text-xs font-bold text-primary shadow-2xs tracking-wide">
          <span className="h-1.5 w-1.5 rounded-full bg-[#DDB771] animate-pulse" />
          <span>SANCTUARY ARCHITECTURE · ZERO ADVERTISEMENTS</span>
        </div>

        {/* Sacred Arabic Basmalah */}
        <p
          className="scroll-reveal scroll-delay-1 font-arabic text-xl sm:text-2xl text-primary/80 select-none tracking-wide"
          dir="rtl"
          lang="ar"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>

        {/* Monumental Headline */}
        <ScrollRevealText
          as="h1"
          className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight text-ink leading-[1.08] max-w-3xl mx-auto"
        >
          Daily remembrance, distilled to presence.
        </ScrollRevealText>

        {/* Subtitle */}
        <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-muted max-w-2xl mx-auto leading-relaxed">
          A distraction-free Islamic workspace engineered with architectural restraint. Precise Sunnah prayer timings with Ḥanafī Makrooh alerts, authentic morning & evening adhkār, complete Qur’an, and multi-device sync.
        </p>

        {/* Action CTAs */}
        <div className="scroll-reveal scroll-delay-3 pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/salah"
            className="btn-interactive group inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-2.5 text-sm font-semibold shadow-xs hover:bg-primary-hover transition whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
          >
            <Clock3 className="h-4 w-4 shrink-0 text-[#DDB771]" />
            <span>Launch Ṣalāh Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 arrow-nudge" />
          </Link>

          <Link
            href="/adhkar"
            className="btn-interactive inline-flex items-center gap-2 rounded-xl border border-border bg-surface text-ink px-5 py-2.5 text-sm font-semibold hover:bg-surface-hover hover:border-primary/40 transition whitespace-nowrap shrink-0 shadow-2xs cursor-pointer active:scale-95"
          >
            <Sparkles className="h-4 w-4 text-[#DDB771]" />
            <span>Explore Adhkār</span>
          </Link>

          <Link
            href="/download"
            className="btn-interactive group inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3.5 py-2 text-xs font-medium text-muted hover:text-ink hover:border-border transition whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
          >
            <Download className="h-3.5 w-3.5 shrink-0 icon-nudge" />
            <span>macOS & PWA</span>
          </Link>
        </div>

        {/* Micro Spec List */}
        <div className="scroll-reveal scroll-delay-4 pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-xs text-muted border-t border-border/70">
          <div className="flex items-center justify-center gap-2 group">
            <Check className="h-3.5 w-3.5 text-[#08A045] shrink-0" />
            <span>100% Offline PWA</span>
          </div>
          <div className="flex items-center justify-center gap-2 group">
            <Check className="h-3.5 w-3.5 text-[#08A045] shrink-0" />
            <span>Ḥanafī Makrooh Alerts</span>
          </div>
          <div className="flex items-center justify-center gap-2 group">
            <Check className="h-3.5 w-3.5 text-[#08A045] shrink-0" />
            <span>Zero Ad Tracking</span>
          </div>
          <div className="flex items-center justify-center gap-2 group">
            <Check className="h-3.5 w-3.5 text-[#08A045] shrink-0" />
            <span>16-Week Heatmap</span>
          </div>
        </div>

      </div>
    </section>
  );
}

