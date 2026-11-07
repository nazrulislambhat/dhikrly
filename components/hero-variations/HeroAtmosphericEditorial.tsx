'use client';

import Link from 'next/link';
import { ArrowRight, Check, Download, Sparkles, Clock3, Headphones, ShieldCheck, Flame } from 'lucide-react';
import ScrollRevealText from '@/components/ScrollRevealText';

export default function HeroAtmosphericEditorial() {
  return (
    <section className="relative overflow-hidden pt-16 pb-16 sm:pt-24 sm:pb-24 border-b border-[#0B6E4F]/30 bg-gradient-to-br from-[#073B3A] via-[#0B4E4D] to-[#041D1C] text-white">
      
      {/* Ambient Sacred Geometry Watermark */}
      <div
        className="pointer-events-none absolute -bottom-16 -right-16 text-[#6BBF59]/10 select-none hidden md:block"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 200" className="h-96 w-96" fill="none">
          <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
          <path
            d="M100 10 L125 75 L190 100 L125 125 L100 190 L75 125 L10 100 L75 75 Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M36 36 L164 36 L164 164 L36 164 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            transform="rotate(45 100 100)"
          />
        </svg>
      </div>

      <div className="relative z-10 mx-auto w-[min(calc(100%-2rem),72rem)] px-3 sm:px-6 lg:px-8 text-center max-w-4xl space-y-6">
        
        {/* Top Floating Gilded Badge */}
        <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-[#DDB771]/40 bg-[#DDB771]/15 px-4 py-1.5 text-xs font-bold text-[#DDB771] shadow-lg tracking-wider">
          <Sparkles className="h-3.5 w-3.5 text-[#DDB771]" />
          <span>AUTHENTIC HADITH COMPANION · WAQF ETHOS</span>
        </div>

        {/* Sacred Arabic Basmalah */}
        <p
          className="scroll-reveal scroll-delay-1 font-arabic text-2xl sm:text-3xl text-[#6BBF59] select-none tracking-wide"
          dir="rtl"
          lang="ar"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>

        {/* Headline with Gold Shimmer */}
        <ScrollRevealText
          as="h1"
          className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight text-white leading-[1.08] max-w-3xl mx-auto"
        >
          Silence the noise. <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-[#DDB771] via-[#F2E3C6] to-[#6BBF59] bg-clip-text text-transparent italic">
            Remember your Lord.
          </span>
        </ScrollRevealText>

        {/* Subtitle */}
        <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-emerald-100/85 max-w-2xl mx-auto leading-relaxed">
          Step into a quiet spiritual retreat crafted in deep pine teal and gilded gold. Engineered with zero advertisements, offline independence, astronomical prayer calculations, and authentic hadith citations.
        </p>

        {/* Action CTAs */}
        <div className="scroll-reveal scroll-delay-3 pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/salah"
            className="btn-interactive group inline-flex items-center gap-2 rounded-xl bg-white text-[#073B3A] hover:bg-[#F8FAF6] px-6 py-3 text-sm font-bold shadow-lg transition whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
          >
            <Clock3 className="h-4 w-4 shrink-0 text-[#0B6E4F]" />
            <span>Open Prayer Sanctuary</span>
            <ArrowRight className="h-4 w-4 shrink-0 arrow-nudge text-[#0B6E4F]" />
          </Link>

          <Link
            href="/adhkar"
            className="btn-interactive inline-flex items-center gap-2 rounded-xl border border-[#DDB771]/50 bg-[#DDB771]/15 text-[#DDB771] hover:bg-[#DDB771]/25 px-5 py-3 text-sm font-bold transition whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Explore Adhkār Checklist</span>
          </Link>

          <Link
            href="/ambient"
            className="btn-interactive group inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 text-emerald-100 hover:text-white hover:bg-white/10 px-4 py-2.5 text-xs font-semibold transition whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
          >
            <Headphones className="h-3.5 w-3.5 shrink-0 text-[#DDB771]" />
            <span>Ambient Soundscapes</span>
          </Link>
        </div>

        {/* Architectural Quality Checklist */}
        <div className="scroll-reveal scroll-delay-4 pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto text-xs text-emerald-200/80 border-t border-[#6BBF59]/20">
          <div className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#08A045]" />
            <span>Zero Tracking & Ads</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DDB771]" />
            <span>Authentic Ḥiṣn al-Muslim</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6BBF59]" />
            <span>W3C MediaSession Audio</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            <span>16-Week Heatmap Grid</span>
          </div>
        </div>

      </div>
    </section>
  );
}

