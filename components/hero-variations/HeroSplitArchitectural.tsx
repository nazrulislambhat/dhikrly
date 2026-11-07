'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Download,
  Sparkles,
  RotateCcw,
  Sliders,
  CheckCircle2,
  ChevronDown,
  Volume2,
} from 'lucide-react';
import ScrollRevealText from '@/components/ScrollRevealText';
import { playCheck } from '@/lib/sounds';

interface DhikrOption {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
}

const FREQUENT_ADHKAR: DhikrOption[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥān Allāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'All praise is for Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar',
    meaning: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    id: 'lailahaillallah',
    arabic: 'لَا إِلٰهَ إِلَّا اللهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no god worthy of worship except Allah',
    defaultTarget: 100,
  },
  {
    id: 'astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    meaning: 'I seek the forgiveness of Allah',
    defaultTarget: 100,
  },
  {
    id: 'subhanallah-wa-bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥān Allāhi wa biḥamdih',
    meaning: 'Glory and praise be to Allah',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Ṣallallāhu ‘alā Muḥammad',
    meaning: 'O Allah, send blessings upon Prophet Muhammad',
    defaultTarget: 100,
  },
  {
    id: 'lahawla',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Lā ḥawla wa lā quwwata illā billāh',
    meaning: 'There is no power nor strength except with Allah',
    defaultTarget: 33,
  },
  {
    id: 'hasbunallah',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: 'Ḥasbunallāhu wa ni‘mal-Wakīl',
    meaning: 'Allah is sufficient for us and He is the best Disposer',
    defaultTarget: 33,
  },
  {
    id: 'yahayyu',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
    transliteration: 'Yā Ḥayyu Yā Qayyūm',
    meaning: 'O Ever-Living, O Sustainer, in Your mercy I seek relief',
    defaultTarget: 33,
  },
];

export default function HeroSplitArchitectural() {
  // Frequent Adhkar Selection (Local on-device only — zero cloud latency)
  const [selectedDhikrId, setSelectedDhikrId] = useState<string>('subhanallah');
  const [count, setCount] = useState<number>(0);
  const [maxCount, setMaxCount] = useState<number>(33);
  const [isEditingMax, setIsEditingMax] = useState<boolean>(false);
  const [customMaxInput, setCustomMaxInput] = useState<string>('33');

  const activeDhikr =
    FREQUENT_ADHKAR.find((d) => d.id === selectedDhikrId) || FREQUENT_ADHKAR[0];

  // Handle switching dhikr in dropdown
  const handleSelectDhikr = (dhikrId: string) => {
    setSelectedDhikrId(dhikrId);
    const item = FREQUENT_ADHKAR.find((d) => d.id === dhikrId);
    const newTarget = item?.defaultTarget || 33;
    setMaxCount(newTarget);
    setCustomMaxInput(String(newTarget));
    setCount(0); // Reset to 0 as requested
    setIsEditingMax(false);
  };

  // Increment with acoustic feedback and haptics
  const handleIncrement = () => {
    try {
      playCheck();
    } catch {}
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {}
    }

    setCount((prev) => {
      if (maxCount > 0 && prev >= maxCount) {
        return 1; // Cycle restart
      }
      return prev + 1;
    });
  };

  const handleReset = () => {
    setCount(0);
  };

  const handleSaveCustomMax = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(customMaxInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setMaxCount(parsed);
    }
    setIsEditingMax(false);
  };

  const isCompleted = maxCount > 0 && count >= maxCount;
  const progressPct = maxCount > 0 ? Math.min(100, Math.round((count / maxCount) * 100)) : 0;

  return (
    <section className="pt-14 pb-14 sm:pt-20 sm:pb-20 border-b border-border bg-canvas">
      <div className="mx-auto w-[min(calc(100%-2rem),72rem)] px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Editorial & Architecture */}
          <div className="lg:col-span-7 space-y-6 text-center sm:text-left">
            <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-semibold text-muted shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#08A045] animate-pulse" />
              <span>v2.4.3 · HIGH-PRECISION STANDALONE RUNTIME</span>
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
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-sm space-y-4 hover-lift">
              
              {/* Header Widget Bar */}
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#08A045]" />
                  <span className="text-xs font-mono font-bold text-ink uppercase tracking-wider">
                    Interactive Preview
                  </span>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#08A045] font-semibold bg-[#08A045]/10 px-2 py-0.5 rounded-full">
                  Fast On-Device
                </span>
              </div>

              {/* Prayer Capsule */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Next Prayer
                  </span>
                  <p className="text-base sm:text-lg font-serif font-bold text-ink mt-0.5">
                    Maghrib · المَغْرِب
                  </p>
                  <p className="text-[11px] text-muted">
                    Sunnah timing · 18 mins remaining
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-lg sm:text-xl font-black text-primary">
                    18:42
                  </span>
                  <span className="block text-[10px] text-muted">Local Time</span>
                </div>
              </div>

              {/* Interactive Demo Tasbih Counter (Starts from 0, with Frequent Adhkar Dropdown & Custom Goal) */}
              <div className="rounded-xl border border-border bg-canvas p-4 text-center space-y-3">
                
                {/* Dhikr Selector Dropdown */}
                <div className="space-y-1.5 text-left">
                  <label htmlFor="tasbih-dhikr-select" className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted block">
                    Frequent Adhkār:
                  </label>
                  <div className="relative">
                    <select
                      id="tasbih-dhikr-select"
                      value={selectedDhikrId}
                      onChange={(e) => handleSelectDhikr(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink shadow-2xs hover:border-primary/50 focus:border-primary focus:outline-none transition cursor-pointer pr-8"
                    >
                      {FREQUENT_ADHKAR.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.transliteration} ({d.arabic}) — Goal {d.defaultTarget}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
                  </div>
                </div>

                {/* Dhikr Text Banner */}
                <div className="py-1">
                  <p className="font-arabic text-2xl text-ink font-semibold leading-relaxed" dir="rtl" lang="ar">
                    {activeDhikr.arabic}
                  </p>
                  <p className="text-xs font-semibold text-primary mt-0.5">
                    {activeDhikr.transliteration}
                  </p>
                  <p className="text-[11px] text-muted italic mt-0.5 line-clamp-1">
                    “{activeDhikr.meaning}”
                  </p>
                </div>

                {/* Target Counter & Custom Max Controller */}
                <div className="flex items-center justify-between text-xs px-1 border-t border-border/60 pt-2.5">
                  <span className="text-[11px] text-muted font-medium">
                    Progress: <strong className="text-ink font-mono">{progressPct}%</strong>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {isEditingMax ? (
                      <form onSubmit={handleSaveCustomMax} className="inline-flex items-center gap-1">
                        <span className="text-[11px] text-muted">Max:</span>
                        <input
                          type="number"
                          min="1"
                          max="99999"
                          value={customMaxInput}
                          onChange={(e) => setCustomMaxInput(e.target.value)}
                          className="w-16 rounded border border-primary px-1.5 py-0.5 text-xs font-mono font-bold text-ink bg-surface focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="px-2 py-0.5 rounded bg-primary text-white text-[10px] font-bold cursor-pointer"
                        >
                          Set
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditingMax(true)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border bg-surface hover:border-primary/40 text-[11px] font-mono text-muted hover:text-ink transition cursor-pointer"
                        title="Click to set custom target max count"
                      >
                        <Sliders className="h-3 w-3 text-[#DDB771]" />
                        <span>Goal: <strong className="text-ink">{maxCount}</strong></span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Interactive Tapper Circle & Reset */}
                <div className="pt-1 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleIncrement}
                    className={`h-20 w-20 rounded-full font-mono text-3xl font-black shadow-lg flex flex-col items-center justify-center transition-all cursor-pointer active:scale-90 select-none ${
                      isCompleted
                        ? 'bg-[#08A045] hover:bg-[#0B6E4F] text-white ring-4 ring-[#08A045]/25 animate-pulse'
                        : 'bg-primary hover:bg-primary-hover text-white shadow-md'
                    }`}
                    title="Tap to count (acoustic click enabled)"
                  >
                    <span>{count}</span>
                    <span className="text-[9px] font-sans font-normal opacity-75">
                      {isCompleted ? 'Goal ✓' : 'TAP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-9 w-9 rounded-full border border-border bg-surface hover:bg-surface-hover text-muted hover:text-ink grid place-items-center transition cursor-pointer shadow-2xs"
                    title="Reset counter to 0"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-[10px] text-muted">
                  <Volume2 className="h-3 w-3 text-[#DDB771]" />
                  <span>Tap circle to count · Zero cloud sync overhead</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
