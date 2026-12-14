'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Disc,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Undo2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PhysicalBeadStrand, {
  BEAD_MATERIALS,
} from '@/components/tasbeeh/PhysicalBeadStrand';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { BeadMaterial, playBeadClick, playComplete, preloadBeadSounds } from '@/lib/sounds';
import PageHeader from '@/components/sanctuary/PageHeader';
import { loadTasbeehSession, saveTasbeehSession } from '@/lib/tasbeehSession';

interface DhikrPreset {
  id: string;
  name: string;
  nameAr: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
}

const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    name: 'Subḥān Allāh',
    nameAr: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥānallāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    name: 'Al-ḥamdu Lillāh',
    nameAr: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'All praise is due to Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    name: 'Allāhu Akbar',
    nameAr: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar',
    meaning: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    id: 'astaghfirullah',
    name: 'Astaghfirullāh',
    nameAr: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    meaning: 'I seek Allah’s forgiveness',
    defaultTarget: 100,
  },
  {
    id: 'lailahaillallah',
    name: 'Lā Ilāha Illallāh',
    nameAr: 'لَا إِلَهَ إِلَّا اللَّهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no deity but Allah',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    name: 'Ṣalawāt ‘alā an-Nabī',
    nameAr: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Allāhumma ṣalli ‘alā Muḥammad',
    meaning: 'O Allah, send blessings upon Muhammad',
    defaultTarget: 100,
  },
  {
    id: 'subhanallahi-wabihamdihi',
    name: 'Subḥānallāhi wa Bi-ḥamdihi',
    nameAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa bi-ḥamdih',
    meaning: 'Glory be to Allah and His is the praise',
    defaultTarget: 100,
  },
  {
    id: 'free',
    name: 'Open Counter (No Target)',
    nameAr: 'ذِكْرٌ مُطْلَقٌ',
    transliteration: 'Dhikr Muṭlaq',
    meaning: 'Free counting without target limit',
    defaultTarget: 0,
  },
];

const LIFETIME_STATS_KEY = 'dhikrly_tasbeeh_lifetime_v1';
const MATERIAL_STORAGE_KEY = 'dhikrly_tasbeeh_material_v1';
const VIEW_MODE_STORAGE_KEY = 'dhikrly_tasbeeh_view_mode_v1';

export default function TasbeehPage() {
  const [dark, setDark] = useState<boolean>(false);

  const [activePreset, setActivePreset] = useState<DhikrPreset>(DHIKR_PRESETS[0]);
  const [count, setCount] = useState<number>(0);
  const [target, setTarget] = useState<number>(33);
  const [rounds, setRounds] = useState<number>(0);
  const [history, setHistory] = useState<number[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [vibrateEnabled, setVibrateEnabled] = useState<boolean>(true);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [completedCelebration, setCompletedCelebration] = useState<boolean>(false);
  const [beadMode, setBeadMode] = useState<'33' | 'full'>('33');

  // Artisan bead material state
  const [material, setMaterial] = useState<BeadMaterial>('olive-wood');
  // Visual presentation mode: physical strand (Daana style) vs classic circular ring
  const [viewMode, setViewMode] = useState<'strand' | 'ring'>('strand');

  // Auto-cycle routine: SubhanAllah 33 -> Alhamdulillah 33 -> Allahu Akbar 34
  const [sequenceMode, setSequenceMode] = useState<boolean>(false);
  const [sequenceStep, setSequenceStep] = useState<number>(0);

  // Lifetime counts
  const [lifetimeTotal, setLifetimeTotal] = useState<number>(0);
  const [sessionRestored, setSessionRestored] = useState(false);
  const todayTotalRef = useRef(0);

  useEffect(() => {
    const savedDark = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
    setDark(savedDark);
    try {
      const storedLifetime = window.localStorage.getItem(LIFETIME_STATS_KEY);
      if (storedLifetime) setLifetimeTotal(parseInt(storedLifetime, 10) || 0);

      const storedMat = window.localStorage.getItem(MATERIAL_STORAGE_KEY) as BeadMaterial;
      if (storedMat && BEAD_MATERIALS[storedMat]) {
        setMaterial(storedMat);
        preloadBeadSounds(storedMat).catch(() => {});
      } else {
        preloadBeadSounds('olive-wood').catch(() => {});
      }

      const storedView = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (storedView === 'strand' || storedView === 'ring') setViewMode(storedView);

      // Pick up today's session where it was left, so the count survives a reload
      // and matches what the Today screen shows.
      const session = loadTasbeehSession();
      if (session) {
        const preset = DHIKR_PRESETS.find((p) => p.id === session.presetId);
        if (preset) setActivePreset(preset);
        setCount(session.count);
        setTarget(session.target);
        setRounds(session.rounds);
        todayTotalRef.current = session.todayTotal;
      }
    } catch {}
    setSessionRestored(true);
  }, []);

  useEffect(() => {
    if (!sessionRestored) return;
    saveTasbeehSession({
      presetId: activePreset.id,
      name: activePreset.name,
      nameAr: activePreset.nameAr,
      count,
      target,
      rounds,
      todayTotal: todayTotalRef.current,
    });
  }, [sessionRestored, activePreset, count, target, rounds]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const handleIncrement = useCallback(() => {
    if (soundEnabled) {
      playBeadClick(material, 'count');
    }

    if (vibrateEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore
      }
    }

    setHistory((prev) => [...prev.slice(-30), count]);
    const nextCount = count + 1;
    todayTotalRef.current += 1;
    setCount(nextCount);

    const newLifetime = lifetimeTotal + 1;
    setLifetimeTotal(newLifetime);
    try {
      window.localStorage.setItem(LIFETIME_STATS_KEY, String(newLifetime));
    } catch {
      // Ignore
    }

    // Target completion check
    if (target > 0 && nextCount >= target) {
      playComplete();
      if (vibrateEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([40, 50, 40, 50, 80]);
        } catch {
          // Ignore
        }
      }
      setRounds((r) => r + 1);
      setCompletedCelebration(true);
      setTimeout(() => setCompletedCelebration(false), 2500);

      if (sequenceMode) {
        // Step forward in post-salah routine
        if (sequenceStep === 0) {
          // Move from SubhanAllah -> Alhamdulillah
          setSequenceStep(1);
          setActivePreset(DHIKR_PRESETS[1]);
          setTarget(33);
          setCount(0);
        } else if (sequenceStep === 1) {
          // Move from Alhamdulillah -> Allahu Akbar
          setSequenceStep(2);
          setActivePreset(DHIKR_PRESETS[2]);
          setTarget(34);
          setCount(0);
        } else {
          // Completed full 100!
          setSequenceStep(0);
          setActivePreset(DHIKR_PRESETS[0]);
          setTarget(33);
          setCount(0);
        }
      } else {
        setCount(0);
      }
    }
  }, [count, target, lifetimeTotal, soundEnabled, vibrateEnabled, sequenceMode, sequenceStep, material]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 && count === 0) return;
    if (history.length > 0) {
      const previous = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setCount(previous);
    } else {
      setCount((prev) => Math.max(0, prev - 1));
    }
    if (soundEnabled) {
      playBeadClick(material, 'undo');
    }
  }, [history, count, soundEnabled, material]);

  const handleReset = useCallback(() => {
    setCount(0);
    setRounds(0);
    setHistory([]);
  }, []);

  const selectPreset = (preset: DhikrPreset) => {
    setActivePreset(preset);
    setTarget(preset.defaultTarget);
    setCount(0);
    setSequenceMode(false);
  };

  const startPostSalahSequence = () => {
    setSequenceMode(true);
    setSequenceStep(0);
    setActivePreset(DHIKR_PRESETS[0]);
    setTarget(33);
    setCount(0);
    setRounds(0);
  };

  const changeMaterial = (mId: BeadMaterial) => {
    setMaterial(mId);
    preloadBeadSounds(mId).catch(() => {});
    if (soundEnabled) {
      playBeadClick(mId, 'count');
    }
    try {
      window.localStorage.setItem(MATERIAL_STORAGE_KEY, mId);
    } catch {}
  };

  const toggleViewMode = (mode: 'strand' | 'ring') => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {}
  };

  // Keyboard navigation: Spacebar / Enter / Down Arrow to count, Up Arrow / U to undo, R to reset
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
        e.preventDefault();
        handleIncrement();
      } else if (e.key === 'u' || e.key === 'U' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleIncrement, handleUndo, handleReset]);

  // Circular Tasbeeh Bead Ring calculations (capped at 99 beads to ensure smooth mobile 60fps rendering)
  const totalBeads = useMemo(() => {
    if (target > 0 && target <= 34) return target;
    if (target > 34) return beadMode === 'full' ? Math.min(target, 99) : 33;
    return 33; // Default 33-bead traditional subha for free count
  }, [target, beadMode]);

  // Sub-rounds when using 33-bead traditional subha for large targets (e.g. 99, 100)
  const isMultiCycle = target > 34 && beadMode === '33';
  const totalSubRounds = isMultiCycle ? Math.ceil(target / 33) : 1;
  const currentSubRound = isMultiCycle
    ? Math.min(Math.floor((count > 0 ? count - 1 : 0) / 33), totalSubRounds - 1)
    : 0;
  const countInCycle = isMultiCycle
    ? count === 0
      ? 0
      : ((count - 1) % 33) + 1
    : count;
  const activeBeadIndex = isMultiCycle
    ? count === 0
      ? -1
      : (count - 1) % 33
    : count === 0
    ? -1
    : (count - 1) % totalBeads;

  // Generate bead coordinates around the orbit (radius 120, center 140, 140)
  const BEAD_ORBIT_RADIUS = 120;
  const SVG_CENTER = 140;
  const isLargeCount = totalBeads > 34;
  const normalBeadRadius = isLargeCount ? 2.4 : 5.5;
  const activeBeadRadius = isLargeCount ? 4.0 : 7.8;
  const emptyBeadRadius = isLargeCount ? 2.0 : 4.8;

  const beads = useMemo(() => {
    return Array.from({ length: totalBeads }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalBeads;
      const x = SVG_CENTER + BEAD_ORBIT_RADIUS * Math.cos(angle);
      const y = SVG_CENTER + BEAD_ORBIT_RADIUS * Math.sin(angle);

      let isFilled = false;
      if (completedCelebration) {
        isFilled = true;
      } else if (isMultiCycle) {
        isFilled = i < countInCycle;
      } else if (target > 0 && count >= target) {
        isFilled = true;
      } else {
        isFilled = i < count;
      }

      const isActive = i === activeBeadIndex && count > 0 && !completedCelebration;

      const isDivider =
        totalBeads === 33
          ? i === 10 || i === 21
          : totalBeads === 99 || totalBeads === 100
          ? i === 32 || i === 65
          : false;

      return {
        index: i,
        x,
        y,
        isFilled,
        isActive,
        isDivider,
      };
    });
  }, [totalBeads, count, countInCycle, activeBeadIndex, completedCelebration, isMultiCycle, target]);

  const cardClass = `rounded-3xl border border-[var(--app-line)] bg-[var(--app-surface)] shadow-xs`;
  const matConfig = BEAD_MATERIALS[material] || BEAD_MATERIALS['olive-wood'];

  return (
    <AppShell active="tasbeeh" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className={`mx-auto w-[min(calc(100%-2rem),72rem)] px-2 py-4 sm:py-6 lg:px-4 ${isFullScreen ? 'max-w-screen' : ''}`}>
        {/* Header (hidden in full-screen mode) */}
        {!isFullScreen && (
          <PageHeader glyph="tasbih" eyebrow="Daily practice" title="Tasbīḥ" description="Count your dhikr on a tactile bead loop, with sound and post-ṣalāh sets.">
{/* Quick Action Badges */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {/* Post-Salah Sequence Button */}
              <button
                type="button"
                onClick={startPostSalahSequence}
                className={`animate-text-reveal reveal-delay-3 flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer btn-interactive ${
                  sequenceMode
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 shadow-xs'
                    : 'border-[var(--app-line)] bg-[var(--app-surface)] hover:bg-emerald-500/10'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Post-Ṣalāh Dhikr</span>
              </button>

              {/* View Style Switcher (Physical Loop vs Circular Orbit) */}
              <div className="inline-flex rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-1 text-xs shadow-2xs">
                <button
                  type="button"
                  onClick={() => toggleViewMode('strand')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    viewMode === 'strand'
                      ? 'bg-primary text-primary-fg shadow-2xs'
                      : 'text-[var(--app-muted)] hover:text-ink'
                  }`}
                  title="Tactile 6-Bead Loop"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Loop</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleViewMode('ring')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    viewMode === 'ring'
                      ? 'bg-primary text-primary-fg shadow-2xs'
                      : 'text-[var(--app-muted)] hover:text-ink'
                  }`}
                  title="Circular Misbaḥah Orbit"
                >
                  <Disc className="h-3.5 w-3.5" />
                  <span>Orbit</span>
                </button>
              </div>
            </div>
</PageHeader>
        )}

        {/* Preset Selector Bar */}
        {!isFullScreen && (
          <section className="mb-5 overflow-x-auto pb-1.5">
            <div className="flex items-center gap-2 min-w-max">
              {DHIKR_PRESETS.map((p) => {
                const isSelected = activePreset.id === p.id && !sequenceMode;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-800 text-white shadow-xs dark:bg-emerald-400 dark:text-emerald-950 ring-1 ring-emerald-500/50'
                        : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-muted)] hover:text-[var(--app-ink)] hover:bg-surface-hover'
                    }`}
                  >
                    <span>{p.name}</span>
                    {p.defaultTarget > 0 && (
                      <span className="opacity-70 text-[11px]">({p.defaultTarget}×)</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Sequence Mode Banner */}
        {sequenceMode && (
          <div className="mb-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold text-xs">
                {sequenceStep + 1}/3
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--app-ink)]">
                  Post-Ṣalāh Sequence: Step {sequenceStep + 1}
                </p>
                <p className="text-[11px] text-[var(--app-muted)]">
                  {sequenceStep === 0 && '33× Subḥān Allāh (Glory be to Allah)'}
                  {sequenceStep === 1 && '33× Al-ḥamdu Lillāh (All praise to Allah)'}
                  {sequenceStep === 2 && '34× Allāhu Akbar (Allah is the Greatest)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSequenceMode(false)}
              className="text-xs font-bold text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Exit Routine
            </button>
          </div>
        )}

        {/* Main Interactive Sanctuary Stage (STRICTLY CONTAINED: no bottom overflow) */}
        <section
          className={`${cardClass} p-4 sm:p-6 lg:p-8 relative overflow-hidden mb-6 transition-colors`}
          style={{
            background: dark
              ? 'linear-gradient(180deg, rgba(18,22,20,0.85) 0%, rgba(10,14,12,0.95) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(248,250,248,0.95) 100%)',
          }}
        >
          {/* Subtle Ambient Refraction from Active Material */}
          <div
            className="absolute top-0 right-0 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-10 dark:opacity-20 transition-all duration-700 -mr-16 -mt-16"
            style={{ background: matConfig.accentColor }}
          />

          {/* Top Control Bar */}
          <div className="w-full flex items-center justify-between mb-4 relative z-10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    : 'border-[var(--app-line)] text-stone-400'
                }`}
                title={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setVibrateEnabled(!vibrateEnabled)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  vibrateEnabled
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    : 'border-[var(--app-line)] text-stone-400'
                }`}
                title={vibrateEnabled ? 'Disable haptics' : 'Enable haptics'}
              >
                <Vibrate className="h-4 w-4" />
              </button>
            </div>

            <span className="text-xs font-bold text-[var(--app-muted)]">
              {rounds} {rounds === 1 ? 'round' : 'rounds'} completed
            </span>

            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-2 rounded-xl border border-[var(--app-line)] text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
              title="Toggle full screen immersion"
            >
              {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>

          {/* ════ VIEW MODE 1: PHYSICAL STRAND (DAANA STYLE) ════ */}
          {viewMode === 'strand' && (
            <div className="relative z-10">
              {/* Desktop Layout: 12-column grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                {/* Left Side: Sacred Readout & Controls */}
                <div className="lg:col-span-7 flex flex-col justify-center">
                  {/* Sacred Arabic Text */}
                  <div className="mb-3">
                    <h2
                      className="text-2xl sm:text-3xl lg:text-4xl font-arabic font-bold text-[var(--app-ink)] tracking-wide leading-relaxed"
                      dir="rtl"
                      lang="ar"
                    >
                      {activePreset.nameAr}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {activePreset.transliteration}
                    </p>
                    <p className="text-xs text-[var(--app-muted)] mt-0.5 max-w-md">
                      “{activePreset.meaning}”
                    </p>
                  </div>

                  {/* Classical Serif Numeral Counter */}
                  <div className="my-2 sm:my-4">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`font-display text-7xl sm:text-8xl lg:text-9xl font-light tracking-tight text-[var(--app-ink)] leading-none tabular-nums select-none transition-transform duration-150 ${
                          completedCelebration ? 'scale-105 text-amber-500 animate-pulse' : ''
                        }`}
                      >
                        {count}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--app-muted)]">
                          {target > 0 ? `OF ${target}` : 'UNLIMITED'}
                        </span>
                        {target > 0 && (
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                            {Math.round((count / target) * 100)}% complete
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Diamond Marks for rounds completed (Daana readout__marks) */}
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--app-muted)]">
                        ROUNDS:
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {Array.from({ length: Math.max(5, rounds + 1) }).map((_, idx) => {
                          const isFilled = idx < rounds;
                          const isCurrent = idx === rounds && count > 0;
                          return (
                            <div
                              key={idx}
                              className={`w-2.5 h-2.5 rotate-45 transition-all ${
                                isFilled
                                  ? 'bg-emerald-600 dark:bg-emerald-400 scale-100 shadow-xs'
                                  : isCurrent
                                  ? 'border border-emerald-500 bg-emerald-500/30 scale-110 animate-pulse'
                                  : 'border border-[var(--app-line)] bg-transparent opacity-40'
                              }`}
                              title={`Round ${idx + 1}`}
                            />
                          );
                        })}
                      </div>
                      {rounds > 0 && (
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 ml-1">
                          ({rounds})
                        </span>
                      )}
                    </div>

                    {/* Subtle Progress Track */}
                    {target > 0 && (
                      <div className="w-full max-w-md h-1.5 rounded-full bg-[var(--app-line)] mt-3.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.min(100, (count / target) * 100)}%`,
                            backgroundColor: matConfig.cordColor,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Artisan Bead Material Selector */}
                  <div className="mt-3 pt-3 border-t border-[var(--app-line)]/70">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--app-muted)]">
                        BEAD MATERIAL
                      </span>
                      <span className="text-xs font-semibold text-[var(--app-ink)]">
                        {matConfig.name} · {matConfig.nameAr}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(Object.keys(BEAD_MATERIALS) as BeadMaterial[]).map((mId) => {
                        const m = BEAD_MATERIALS[mId];
                        const isSelected = material === mId;
                        return (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => changeMaterial(mId)}
                            className={`flex items-center gap-1.5 py-1.5 px-2.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-500/10 text-[var(--app-ink)] shadow-2xs ring-1 ring-emerald-500/40'
                                : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-muted)] hover:text-[var(--app-ink)] hover:bg-surface-hover'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full shadow-2xs border border-black/20 shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${m.gradient.stops[0].color}, ${m.gradient.stops[m.gradient.stops.length - 1].color})`,
                              }}
                            />
                            <span>{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Keyboard Shortcuts Hint */}
                  <div className="mt-4 hidden sm:flex items-center gap-1.5 text-[11px] text-[var(--app-muted)]">
                    <span>Keyboard:</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--app-line)] text-[var(--app-ink)] tabular-nums text-[10px]">
                      Space
                    </kbd>
                    <span>or</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--app-line)] text-[var(--app-ink)] tabular-nums text-[10px]">
                      ↓
                    </kbd>
                    <span>pull</span>
                    <span className="mx-1">·</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--app-line)] text-[var(--app-ink)] tabular-nums text-[10px]">
                      U
                    </kbd>
                    <span>or</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--app-line)] text-[var(--app-ink)] tabular-nums text-[10px]">
                      ↑
                    </kbd>
                    <span>undo</span>
                    <span className="mx-1">·</span>
                    <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--app-line)] text-[var(--app-ink)] tabular-nums text-[10px]">
                      R
                    </kbd>
                    <span>reset</span>
                  </div>
                </div>

                {/* Right Side: Physical Bead Strand (STRICTLY CONTAINED) */}
                <div className="lg:col-span-5 flex flex-col items-center justify-center pt-2 lg:pt-0">
                  <PhysicalBeadStrand
                    count={count}
                    target={target}
                    material={material}
                    dark={dark}
                    onPullOne={handleIncrement}
                    onTakeBack={handleUndo}
                    onReset={handleReset}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ════ VIEW MODE 2: CLASSIC CIRCULAR ORBIT ════ */}
          {viewMode === 'ring' && (
            <div className="relative z-10 flex flex-col items-center justify-center">
              {/* Active Dhikr Title & Meaning */}
              <div className="text-center mb-6">
                <h2
                  className="text-2xl sm:text-3xl font-bold text-[var(--app-ink)] font-arabic"
                  dir="rtl"
                  lang="ar"
                >
                  {activePreset.nameAr}
                </h2>
                <p className="mt-1 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  {activePreset.transliteration}
                </p>
                <p className="text-xs text-[var(--app-muted)] mt-0.5">
                  “{activePreset.meaning}”
                </p>
              </div>

              {/* Giant Tactile Tap Circle Button with Authentic Tasbeeh Bead Ring */}
              <div className="relative my-6 select-none touch-manipulation w-72 h-72 sm:w-80 sm:h-80 mx-auto flex items-center justify-center">
                {/* SVG Circular Prayer Bead String */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md select-none overflow-visible"
                  viewBox="0 0 280 280"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="bead-emerald" cx="32%" cy="32%" r="68%">
                      <stop offset="0%" stopColor="#A7F3D0" />
                      <stop offset="25%" stopColor="#34D399" />
                      <stop offset="70%" stopColor="#059669" />
                      <stop offset="100%" stopColor="#064E3B" />
                    </radialGradient>

                    <radialGradient id="bead-active" cx="30%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#FEF08A" />
                      <stop offset="35%" stopColor="#6EE7B7" />
                      <stop offset="75%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#047857" />
                    </radialGradient>

                    <radialGradient id="bead-gold" cx="32%" cy="32%" r="68%">
                      <stop offset="0%" stopColor="#FEF08A" />
                      <stop offset="40%" stopColor="#F59E0B" />
                      <stop offset="85%" stopColor="#D97706" />
                      <stop offset="100%" stopColor="#92400E" />
                    </radialGradient>

                    <radialGradient id="bead-empty-light" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                      <stop offset="55%" stopColor="#F1F5F9" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.45" />
                    </radialGradient>

                    <radialGradient id="bead-empty-dark" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#475569" stopOpacity="0.6" />
                      <stop offset="60%" stopColor="#1E293B" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#0F172A" stopOpacity="0.25" />
                    </radialGradient>

                    <filter id="bead-depth-shadow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodOpacity="0.2" />
                    </filter>
                  </defs>

                  {/* Silk Cord / Thread passing through the beads */}
                  <circle
                    cx={SVG_CENTER}
                    cy={SVG_CENTER}
                    r={BEAD_ORBIT_RADIUS}
                    fill="none"
                    stroke="currentColor"
                    className="text-stone-300/70 dark:text-stone-700/70"
                    strokeWidth={isLargeCount ? '1' : '1.75'}
                    strokeDasharray={isLargeCount ? '2 2' : '3 3'}
                  />

                  {/* Top Minaret / Imām Finial Marker */}
                  <g transform={`translate(${SVG_CENTER}, ${SVG_CENTER - BEAD_ORBIT_RADIUS - 8})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r={isLargeCount ? '2.5' : '3.5'}
                      fill={completedCelebration ? '#F59E0B' : (dark ? '#34D399' : '#059669')}
                      stroke={completedCelebration ? '#B45309' : (dark ? '#6EE7B7' : '#047857')}
                      strokeWidth="1"
                    />
                    <path
                      d="M-2 0 L0 -5 L2 0 Z"
                      fill={completedCelebration ? '#F59E0B' : (dark ? '#34D399' : '#059669')}
                    />
                  </g>

                  {/* Individual Authentic Tasbeeh Beads */}
                  {beads.map((bead) => {
                    const beadR = bead.isActive
                      ? activeBeadRadius
                      : bead.isFilled
                      ? normalBeadRadius
                      : emptyBeadRadius;

                    const beadFill = completedCelebration
                      ? 'url(#bead-gold)'
                      : bead.isActive
                      ? 'url(#bead-active)'
                      : bead.isFilled
                      ? 'url(#bead-emerald)'
                      : dark
                      ? 'url(#bead-empty-dark)'
                      : 'url(#bead-empty-light)';

                    const beadStroke = completedCelebration
                      ? '#D97706'
                      : bead.isActive
                      ? '#F59E0B'
                      : bead.isFilled
                      ? dark
                        ? '#34D399'
                        : '#047857'
                      : dark
                      ? 'rgba(255,255,255,0.18)'
                      : '#CBD5E1';

                    return (
                      <g key={bead.index}>
                        {bead.isActive && (
                          <circle
                            cx={bead.x}
                            cy={bead.y}
                            r={activeBeadRadius + (isLargeCount ? 3 : 5)}
                            fill="none"
                            stroke={dark ? '#6EE7B7' : '#10B981'}
                            strokeWidth="1.5"
                            className="animate-ping"
                            opacity="0.6"
                          />
                        )}

                        {bead.isDivider && (
                          <circle
                            cx={bead.x}
                            cy={bead.y}
                            r={beadR + (isLargeCount ? 1.5 : 2.5)}
                            fill="none"
                            stroke="#DDB771"
                            strokeWidth={isLargeCount ? '1' : '1.5'}
                            opacity="0.8"
                          />
                        )}

                        <circle
                          cx={bead.x}
                          cy={bead.y}
                          r={beadR}
                          fill={beadFill}
                          stroke={beadStroke}
                          strokeWidth={bead.isActive ? '1.8' : '1.2'}
                          filter="url(#bead-depth-shadow)"
                          style={{
                            transition: 'r 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), fill 0.18s ease, stroke 0.18s ease',
                          }}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Inner Tap Circle Dial */}
                <button
                  type="button"
                  onClick={handleIncrement}
                  className={`tap-bounce absolute w-[13.5rem] h-[13.5rem] sm:w-[15.5rem] sm:h-[15.5rem] rounded-full flex flex-col items-center justify-center transition-all shadow-2xl active:scale-95 cursor-pointer ${
                    completedCelebration
                      ? 'bg-gold text-white animate-bounce shadow-amber-500/40'
                      : 'bg-deep text-white hover:from-emerald-600 hover:to-teal-800 dark:from-emerald-600 dark:via-emerald-700 dark:to-teal-600 dark:shadow-emerald-950/60'
                  }`}
                  aria-label={`Tap to count dhikr: ${count} of ${target > 0 ? target : 'unlimited'}`}
                >
                  <span className="font-display text-5xl sm:text-6xl font-bold tracking-tight tabular-nums drop-shadow-sm">
                    {count}
                  </span>
                  <span className="mt-1 text-xs uppercase tracking-widest opacity-80 font-bold">
                    {target > 0 ? `of ${target}` : 'Free Count'}
                  </span>
                  <span className="mt-1.5 text-[10px] uppercase tracking-wider opacity-60 font-semibold">
                    Tap anywhere or press Space
                  </span>
                </button>
              </div>

              {/* Sub-Round / Cycle Indicators for large targets (e.g. 99, 100) */}
              {isMultiCycle && (
                <div className="flex items-center justify-center gap-2 mt-1 mb-2">
                  <span className="text-xs font-bold text-[var(--app-muted)]">
                    Round {currentSubRound + 1} of {totalSubRounds} ({countInCycle}/33)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalSubRounds }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 w-2 rounded-full transition-all ${
                          idx < currentSubRound
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : idx === currentSubRound
                            ? 'bg-emerald-500 scale-125 ring-2 ring-emerald-500/40'
                            : 'bg-stone-300 dark:bg-stone-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Bead String View Mode Toggle when target > 34 */}
              {target > 34 && (
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-[11px] text-[var(--app-muted)] font-medium">Bead Style:</span>
                  <div className="inline-flex rounded-lg border border-[var(--app-line)] bg-surface p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setBeadMode('33')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                        beadMode === '33'
                          ? 'bg-primary text-primary-fg shadow-xs'
                          : 'text-[var(--app-muted)] hover:text-ink'
                      }`}
                    >
                      33 Classic Subḥah
                    </button>
                    <button
                      type="button"
                      onClick={() => setBeadMode('full')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                        beadMode === 'full'
                          ? 'bg-primary text-primary-fg shadow-xs'
                          : 'text-[var(--app-muted)] hover:text-ink'
                      }`}
                    >
                      Full String ({target})
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Actions: Undo & Reset */}
              <div className="mt-6 flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0 && count === 0}
                  className="flex items-center gap-1.5 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] px-4 py-2.5 text-xs font-bold text-[var(--app-ink)] shadow-xs transition-colors hover:bg-black/5 disabled:opacity-40 cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo tap
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] px-4 py-2.5 text-xs font-bold text-red-600 shadow-xs transition-colors hover:bg-red-500/10 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset count
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Target Presets & Lifetime Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Target Changer */}
          <div className={`${cardClass} p-5`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
              Change Target Limit
            </span>
            <div className="mt-3 flex flex-wrap gap-2">
              {[33, 99, 100, 1000].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    target === t
                      ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-2xs'
                      : 'border border-[var(--app-line)] text-[var(--app-muted)] hover:text-ink hover:bg-surface-hover'
                  }`}
                >
                  {t}×
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTarget(0)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  target === 0
                    ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 shadow-2xs'
                    : 'border border-[var(--app-line)] text-[var(--app-muted)] hover:text-ink hover:bg-surface-hover'
                }`}
              >
                No limit
              </button>
            </div>
          </div>

          {/* Lifetime Counter */}
          <div className={`${cardClass} p-5`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
              All-Time Dhikr Counted
            </span>
            <div suppressHydrationWarning className="mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-300">
              {lifetimeTotal.toLocaleString()}
            </div>
            <p className="mt-1 text-xs text-[var(--app-muted)]">
              Saved locally on your device across all sessions
            </p>
          </div>

          {/* Virtues of Remembrance */}
          <div className={`${cardClass} p-5 flex flex-col justify-between`}>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Virtue of Dhikr
              </span>
              <p className="mt-2 text-xs text-[var(--app-ink)] italic leading-relaxed">
                “The comparison of the one who remembers Allah and the one who does not is like that of the living and the dead.”
              </p>
            </div>
            <span className="text-[10px] text-[var(--app-muted)] mt-2">— Sahih al-Bukhari (6407)</span>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
