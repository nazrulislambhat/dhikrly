'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Download, Sparkles, Clock3, Compass, Volume2, Plus, RotateCcw } from 'lucide-react';
import ScrollRevealText from '@/components/ScrollRevealText';
import { playCheck } from '@/lib/sounds';

export default function HeroSplitArchitectural() {
  const [demoCount, setDemoCount] = useState(33);

  const handleIncrement = () => {
    try {
      playCheck();
    } catch {}
    setDemoCount((c) => (c >= 33 ? 1 : c + 1));
  };

  return (
    <section className="pt-14 pb-14 sm:pt-20 sm:pb-20 border-b border-border bg-canvas">
      <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Editorial & Architecture */}
          <div className="lg:col-span-7 space-y-6 text-center sm:text-left">
            <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-semibold text-muted shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#08A045] animate-pulse" />
              <span>v2.4.2 · HIGH-PRECISION STANDALONE RUNTIME</span>
            </div>

            <ScrollRevealText
              as="h1"
              className="text-4xl sm:text-6xl font-extrabold tracking-tight text-ink font-display leading-[1.08]"
            >
              The quiet room <br className="hidden sm:inline" />
              <span className="text-primary font-serif italic font-normal">for your heart.</span>
            </ScrollRevealText>

            <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-muted max-w-xl leading-relaxed mx-auto sm:mx-0">
              A distraction-free Islamic workspace engineered with mathematical restraint. Astronomical prayer timings, Makrūh windows, authentic morning & evening adhkār, complete Qur’an, and private cross-device sync.
            </p>

            {/* CTAs */}
            <div className="scroll-reveal scroll-delay-3 pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <Link
                href="/salah"
                className="btn-interactive group inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-2.5 text-sm font-semibold shadow-xs hover:bg-primary-hover transition whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
              >
                <span>Launch Ṣalāh</span>
                <ArrowRight className="h-4 w-4 shrink-0 arrow-nudge text-[#DDB771]" />
              </Link>

              <Link
                href="/adhkar"
                className="btn-interactive inline-flex items-center gap-2 rounded-xl border border-border bg-surface text-ink px-4 py-2.5 text-sm font-semibold hover:bg-surface-hover hover:border-primary/40 transition whitespace-nowrap shrink-0 shadow-2xs active:scale-95 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#DDB771]" />
                <span>Explore Adhkār</span>
              </Link>

              <Link
                href="/download"
                className="btn-interactive group inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3.5 py-2 text-xs font-medium text-muted hover:text-ink transition whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0 icon-nudge" />
                <span>macOS & PWA</span>
              </Link>
            </div>

            {/* 3 Metric Architectural Stats */}
            <div className="scroll-reveal scroll-delay-4 pt-6 grid grid-cols-3 gap-4 border-t border-border/80 max-w-md mx-auto sm:mx-0">
              <div>
                <span className="block text-2xl font-black text-ink font-mono">0</span>
                <span className="text-[11px] font-medium text-muted">Ads or Trackers</span>
              </div>
              <div>
                <span className="block text-2xl font-black text-primary font-mono">100%</span>
                <span className="text-[11px] font-medium text-muted">Offline-First</span>
              </div>
              <div>
                <span className="block text-2xl font-black text-[#DDB771] font-mono">38+</span>
                <span className="text-[11px] font-medium text-muted">Verified Du'as</span>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Sanctuary Widget */}
          <div className="lg:col-span-5 scroll-reveal scroll-delay-2">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-5 hover-lift">
              
              {/* Header Widget Bar */}
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#08A045]" />
                  <span className="text-xs font-mono font-bold text-ink uppercase tracking-wider">
                    Interactive Preview
                  </span>
                </div>
                <span className="text-[11px] font-medium text-muted">
                  Live Sanctuary
                </span>
              </div>

              {/* Prayer Capsule */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Next Prayer
                  </span>
                  <p className="text-lg font-serif font-bold text-ink mt-0.5">
                    Maghrib · المَغْرِب
                  </p>
                  <p className="text-[11px] text-muted">
                    Sunnah timing · 18 mins remaining
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xl font-black text-primary">
                    18:42
                  </span>
                  <span className="block text-[10px] text-muted">Local Time</span>
                </div>
              </div>

              {/* Interactive Demo Tasbih Counter */}
              <div className="rounded-xl border border-border bg-canvas p-4 text-center space-y-3">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>Tasbīḥ Counter</span>
                  <span>Goal: 33</span>
                </div>
                
                <p className="font-arabic text-xl text-ink font-semibold" dir="rtl" lang="ar">
                  سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
                </p>
                <p className="text-[11px] text-muted italic">
                  “Glory be to Allah and His is the praise”
                </p>

                <div className="pt-2 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleIncrement}
                    className="h-16 w-16 rounded-full bg-primary hover:bg-primary-hover active:scale-90 text-white font-mono text-2xl font-black shadow-md flex items-center justify-center transition-all cursor-pointer"
                    title="Tap to count"
                  >
                    {demoCount}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoCount(1)}
                    className="h-8 w-8 rounded-full border border-border hover:bg-surface text-muted hover:text-ink grid place-items-center transition cursor-pointer"
                    title="Reset demo counter"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-[10px] text-muted block">Tap circle to experience acoustic feedback</span>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

