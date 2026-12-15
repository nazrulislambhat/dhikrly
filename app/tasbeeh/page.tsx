'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Undo2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import PhysicalBeadStrand, {
  BEAD_MATERIALS,
} from '@/components/tasbeeh/PhysicalBeadStrand';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { BeadMaterial, playBeadClick, playComplete, preloadBeadSounds } from '@/lib/sounds';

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

  useEffect(() => {
    queueMicrotask(() => {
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
      } catch {}
    });
  }, []);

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

  const cardClass = 'pk-frame bg-bg-raised';
  const matConfig = BEAD_MATERIALS[material] || BEAD_MATERIALS['olive-wood'];

  return (
    <AppShell active="tasbeeh" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className={`mx-auto w-[min(calc(100%-2rem),1200px)] px-2 py-5 sm:py-7 lg:px-4 ${isFullScreen ? 'max-w-screen' : ''}`}>
        {/* Header (hidden in full-screen mode) */}
        {!isFullScreen && (
          <header className="mb-6 flex flex-col justify-between gap-4 border-b border-line pb-5 md:flex-row md:items-end">
            <div>
              <div className="flex items-center gap-2.5">
                <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" />
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                  Tactile 6-Bead Loop &amp; Remembrance
                </span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
                Tasbīḥ Counter
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-ink-3">
                A tactile digital sanctuary with a continuous 6-bead loop, material-tuned acoustic clacks, and post-ṣalāh guidance.
              </p>
            </div>

            {/* Quick Action Controls */}
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startPostSalahSequence}
                className={`pk-btn min-h-[44px] shrink-0 whitespace-nowrap px-3.5 text-xs ${
                  sequenceMode
                    ? 'border-carnelian bg-carnelian-wash text-carnelian'
                    : ''
                }`}
              >
                <span>Post-Ṣalāh Dhikr</span>
              </button>

              {/* View Style Switcher (Physical Loop vs Circular Orbit) */}
              <div className="inline-flex border border-line bg-bg text-xs">
                <button
                  type="button"
                  onClick={() => toggleViewMode('strand')}
                  className={`min-h-[44px] border-r border-line px-3.5 font-medium transition-colors ${
                    viewMode === 'strand'
                      ? 'bg-carnelian-wash text-carnelian'
                      : 'text-ink-3 hover:text-ink'
                  }`}
                  title="Tactile 6-Bead Loop"
                >
                  Loop
                </button>
                <button
                  type="button"
                  onClick={() => toggleViewMode('ring')}
                  className={`min-h-[44px] px-3.5 font-medium transition-colors ${
                    viewMode === 'ring'
                      ? 'bg-carnelian-wash text-carnelian'
                      : 'text-ink-3 hover:text-ink'
                  }`}
                  title="Circular Misbaḥah Orbit"
                >
                  Orbit
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Preset Selector Bar */}
        {!isFullScreen && (
          <section className="mb-5 overflow-x-auto pb-1.5">
            <div className="flex min-w-max items-center gap-1.5">
              {DHIKR_PRESETS.map((p) => {
                const isSelected = activePreset.id === p.id && !sequenceMode;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap border px-3.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-lapis bg-lapis text-on-accent'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span>{p.name}</span>
                    {p.defaultTarget > 0 && (
                      <span className="font-mono text-[10px] opacity-80">({p.defaultTarget}×)</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Sequence Mode Banner */}
        {sequenceMode && (
          <div className="mb-5 flex items-center justify-between border border-lapis bg-lapis-wash p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center border border-lapis bg-bg-raised font-mono text-xs font-medium text-lapis">
                {sequenceStep + 1}/3
              </span>
              <div>
                <p className="text-xs font-medium text-ink">
                  Post-Ṣalāh Sequence: Step {sequenceStep + 1}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-3">
                  {sequenceStep === 0 && '33× Subḥān Allāh (Glory be to Allah)'}
                  {sequenceStep === 1 && '33× Al-ḥamdu Lillāh (All praise to Allah)'}
                  {sequenceStep === 2 && '34× Allāhu Akbar (Allah is the Greatest)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSequenceMode(false)}
              className="min-h-[36px] shrink-0 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3 underline hover:text-ink"
            >
              Exit Routine
            </button>
          </div>
        )}

        {/* Main Interactive Sanctuary Stage */}
        <section className="pk-frame pk-frame--raised relative mb-6 overflow-hidden bg-bg-raised p-4 sm:p-6 lg:p-8">
          {/* Top Control Bar */}
          <div className="mb-4 flex w-full items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`grid h-11 w-11 place-items-center border transition-colors ${
                  soundEnabled
                    ? 'border-lapis bg-lapis-wash text-lapis'
                    : 'border-line bg-bg text-ink-3'
                }`}
                title={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
                aria-label={soundEnabled ? 'Mute click sound' : 'Enable click sound'}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setVibrateEnabled(!vibrateEnabled)}
                className={`grid h-11 w-11 place-items-center border transition-colors ${
                  vibrateEnabled
                    ? 'border-lapis bg-lapis-wash text-lapis'
                    : 'border-line bg-bg text-ink-3'
                }`}
                title={vibrateEnabled ? 'Disable haptics' : 'Enable haptics'}
                aria-label={vibrateEnabled ? 'Disable haptics' : 'Enable haptics'}
              >
                <Vibrate className="h-4 w-4" />
              </button>
            </div>

            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
              {rounds} {rounds === 1 ? 'round' : 'rounds'} completed
            </span>

            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="grid h-11 w-11 place-items-center border border-line bg-bg text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
              title="Toggle full screen immersion"
              aria-label="Toggle full screen"
            >
              {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>

          {/* ════ VIEW MODE 1: PHYSICAL STRAND (3D VERTICAL LOOP) ════ */}
          {viewMode === 'strand' && (
            <div className="relative">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
                {/* Left Side: Sacred Readout & Controls */}
                <div className="flex flex-col justify-center lg:col-span-7">
                  {/* Sacred Arabic Text */}
                  <div className="mb-3">
                    <h2
                      className="font-arabic text-3xl leading-[1.9] tracking-wide text-ink lg:text-4xl"
                      dir="rtl"
                      lang="ar"
                    >
                      {activePreset.nameAr}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-lapis">
                      {activePreset.transliteration}
                    </p>
                    <p className="mt-0.5 max-w-md font-display text-base italic text-ink-3">
                      “{activePreset.meaning}”
                    </p>
                  </div>

                  {/* Classical Numeral Counter */}
                  <div className="my-2 sm:my-4">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`select-none font-display text-7xl font-normal leading-none tracking-tight tabular-nums sm:text-8xl lg:text-9xl ${
                          completedCelebration ? 'text-malachite' : 'text-ink'
                        }`}
                      >
                        {count}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
                          {target > 0 ? `OF ${target}` : 'UNLIMITED'}
                        </span>
                        {target > 0 && (
                          <span className="mt-0.5 font-mono text-[11px] text-lapis">
                            {Math.round((count / target) * 100)}% complete
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Diamond Marks for rounds completed */}
                    <div className="mt-3 flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                        ROUNDS:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {Array.from({ length: Math.max(5, rounds + 1) }).map((_, idx) => {
                          const isFilled = idx < rounds;
                          const isCurrent = idx === rounds && count > 0;
                          return (
                            <div
                              key={idx}
                              className={`h-2.5 w-2.5 rotate-45 border transition-colors ${
                                isFilled
                                  ? 'border-carnelian bg-carnelian'
                                  : isCurrent
                                    ? 'border-lapis bg-lapis-wash'
                                    : 'border-line-strong bg-transparent'
                              }`}
                              title={`Round ${idx + 1}`}
                            />
                          );
                        })}
                      </div>
                      {rounds > 0 && (
                        <span className="ml-1 font-mono text-xs text-carnelian">
                          ({rounds})
                        </span>
                      )}
                    </div>

                    {/* Subtle Progress Track */}
                    {target > 0 && (
                      <div className="mt-3.5 h-1.5 w-full max-w-md overflow-hidden border border-line bg-bg-sunken">
                        <div
                          className="h-full bg-lapis transition-all duration-200"
                          style={{
                            width: `${Math.min(100, (count / target) * 100)}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Artisan Bead Material Selector */}
                  <div className="mt-3 border-t border-line pt-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                        Bead Material
                      </span>
                      <span className="text-xs font-medium text-ink">
                        {matConfig.name} · <span className="font-arabic">{matConfig.nameAr}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(Object.keys(BEAD_MATERIALS) as BeadMaterial[]).map((mId) => {
                        const m = BEAD_MATERIALS[mId];
                        const isSelected = material === mId;
                        return (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => changeMaterial(mId)}
                            className={`flex min-h-[40px] items-center gap-2 border px-3 text-xs font-medium transition-colors ${
                              isSelected
                                ? 'border-lapis bg-lapis-wash text-lapis'
                                : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
                            }`}
                          >
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-line-strong"
                              style={{ backgroundColor: m.cordColor }}
                            />
                            <span>{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Keyboard Shortcuts Hint */}
                  <div className="mt-4 hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 sm:flex">
                    <span>Keyboard:</span>
                    <kbd className="border border-line bg-bg px-1.5 py-0.5 text-ink">Space</kbd>
                    <span>/</span>
                    <kbd className="border border-line bg-bg px-1.5 py-0.5 text-ink">↓</kbd>
                    <span>pull ·</span>
                    <kbd className="border border-line bg-bg px-1.5 py-0.5 text-ink">U</kbd>
                    <span>undo ·</span>
                    <kbd className="border border-line bg-bg px-1.5 py-0.5 text-ink">R</kbd>
                    <span>reset</span>
                  </div>
                </div>

                {/* Right Side: Physical Bead Strand (3D Loop Preserved) */}
                <div className="flex flex-col items-center justify-center pt-2 lg:col-span-5 lg:pt-0">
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
            <div className="flex flex-col items-center justify-center">
              {/* Active Dhikr Title & Meaning */}
              <div className="mb-6 text-center">
                <VineDivider variant="card" className="mb-4" />
                <h2
                  className="font-arabic text-2xl leading-[1.9] text-ink sm:text-3xl"
                  dir="rtl"
                  lang="ar"
                >
                  {activePreset.nameAr}
                </h2>
                <p className="mt-1 text-sm font-medium text-lapis">
                  {activePreset.transliteration}
                </p>
                <p className="mt-0.5 font-display text-base italic text-ink-3">
                  “{activePreset.meaning}”
                </p>
              </div>

              {/* Tactile Tap Circle with Mineral Inlay Bead Orbit */}
              <div className="relative mx-auto my-6 flex h-72 w-72 select-none touch-manipulation items-center justify-center sm:h-80 sm:w-80">
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full select-none overflow-visible"
                  viewBox="0 0 280 280"
                  aria-hidden="true"
                >
                  {/* Thread Orbit */}
                  <circle
                    cx={SVG_CENTER}
                    cy={SVG_CENTER}
                    r={BEAD_ORBIT_RADIUS}
                    fill="none"
                    stroke="var(--line-strong)"
                    strokeWidth={isLargeCount ? '1' : '1.5'}
                    strokeDasharray={isLargeCount ? '2 2' : '3 3'}
                  />

                  {/* Top Finial Marker */}
                  <circle
                    cx={SVG_CENTER}
                    cy={SVG_CENTER - BEAD_ORBIT_RADIUS - 8}
                    r={isLargeCount ? '2.5' : '3.5'}
                    fill={completedCelebration ? 'var(--malachite)' : 'var(--jasper)'}
                    stroke="var(--carnelian)"
                    strokeWidth="1"
                  />

                  {/* Individual Beads */}
                  {beads.map((bead) => {
                    const beadR = bead.isActive
                      ? activeBeadRadius
                      : bead.isFilled
                        ? normalBeadRadius
                        : emptyBeadRadius;

                    const beadFill = completedCelebration
                      ? 'var(--malachite)'
                      : bead.isActive
                        ? 'var(--lapis)'
                        : bead.isFilled
                          ? 'var(--carnelian)'
                          : 'var(--bg-sunken)';

                    const beadStroke = completedCelebration
                      ? 'var(--malachite)'
                      : bead.isActive
                        ? 'var(--lapis)'
                        : bead.isFilled
                          ? 'var(--carnelian)'
                          : 'var(--line-strong)';

                    return (
                      <circle
                        key={bead.index}
                        cx={bead.x}
                        cy={bead.y}
                        r={beadR}
                        fill={beadFill}
                        stroke={beadStroke}
                        strokeWidth={bead.isActive ? '1.8' : '1.1'}
                      />
                    );
                  })}
                </svg>

                {/* Inner Tap Dial */}
                <button
                  type="button"
                  onClick={handleIncrement}
                  className={`pk-frame absolute flex h-[13.5rem] w-[13.5rem] cursor-pointer flex-col items-center justify-center rounded-full border-2 transition-colors sm:h-[15.5rem] sm:w-[15.5rem] ${
                    completedCelebration
                      ? 'border-malachite bg-malachite text-on-accent'
                      : 'border-line-strong bg-bg text-ink hover:border-lapis active:bg-bg-sunken'
                  }`}
                  aria-label={`Tap to count dhikr: ${count} of ${target > 0 ? target : 'unlimited'}`}
                >
                  <span className="font-display text-5xl font-normal tracking-tight tabular-nums sm:text-6xl">
                    {count}
                  </span>
                  <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-lapis">
                    {target > 0 ? `of ${target}` : 'Free Count'}
                  </span>
                  <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-3">
                    Tap or Space
                  </span>
                </button>
              </div>

              {/* Sub-Round Indicators for large targets */}
              {isMultiCycle && (
                <div className="mb-2 mt-1 flex items-center justify-center gap-2">
                  <span className="font-mono text-[11px] text-ink-3">
                    Round {currentSubRound + 1} of {totalSubRounds} ({countInCycle}/33)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalSubRounds }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 w-2 rounded-full ${
                          idx < currentSubRound
                            ? 'bg-carnelian'
                            : idx === currentSubRound
                              ? 'bg-lapis'
                              : 'border border-line-strong bg-bg'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Bead Style Toggle when target > 34 */}
              {target > 34 && (
                <div className="mb-2 flex items-center justify-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3">
                    Bead Style
                  </span>
                  <div className="inline-flex border border-line bg-bg text-xs">
                    <button
                      type="button"
                      onClick={() => setBeadMode('33')}
                      className={`min-h-[36px] border-r border-line px-3 text-[11px] font-medium ${
                        beadMode === '33'
                          ? 'bg-lapis text-on-accent'
                          : 'text-ink-3 hover:text-ink'
                      }`}
                    >
                      33 Classic Subḥah
                    </button>
                    <button
                      type="button"
                      onClick={() => setBeadMode('full')}
                      className={`min-h-[36px] px-3 text-[11px] font-medium ${
                        beadMode === 'full'
                          ? 'bg-lapis text-on-accent'
                          : 'text-ink-3 hover:text-ink'
                      }`}
                    >
                      Full String ({target})
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Actions: Undo & Reset */}
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0 && count === 0}
                  className="pk-btn min-h-[44px] gap-1.5 px-4 text-xs disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo tap
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="pk-btn min-h-[44px] gap-1.5 px-4 text-xs text-carnelian hover:border-carnelian"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset count
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Target Presets & Lifetime Stats */}
        <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Target Changer */}
          <div className={`${cardClass} p-5`}>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              Change Target Limit
            </span>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[33, 99, 100, 1000].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className={`min-h-[40px] border px-3 font-mono text-xs transition-colors ${
                    target === t
                      ? 'border-lapis bg-lapis text-on-accent'
                      : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {t}×
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTarget(0)}
                className={`min-h-[40px] border px-3 text-xs font-medium transition-colors ${
                  target === 0
                    ? 'border-lapis bg-lapis text-on-accent'
                    : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                No limit
              </button>
            </div>
          </div>

          {/* Lifetime Counter */}
          <div className={`${cardClass} p-5`}>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              All-Time Dhikr Counted
            </span>
            <div suppressHydrationWarning className="mt-2 font-display text-4xl font-medium tabular-nums text-lapis">
              {lifetimeTotal.toLocaleString()}
            </div>
            <p className="mt-1.5 text-xs text-ink-3">
              Saved locally on your device across all sessions
            </p>
          </div>

          {/* Virtues of Remembrance */}
          <div className={`${cardClass} flex flex-col justify-between p-5`}>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-lapis">
                Virtue of Dhikr
              </span>
              <p className="mt-2 font-display text-base italic leading-relaxed text-ink">
                “The comparison of the one who remembers Allah and the one who does not is like that of the living and the dead.”
              </p>
            </div>
            <span className="mt-2 font-mono text-[10px] text-ink-3">
              — Sahih al-Bukhari (6407)
            </span>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
