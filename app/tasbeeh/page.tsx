'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Disc,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Undo2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import PhysicalBeadStrand, {
  BEAD_MATERIALS,
} from '@/components/tasbeeh/PhysicalBeadStrand';
import { load, SETTINGS_KEY } from '@/lib/storage';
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
    transliteration: 'Subḥān Allāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    name: 'Al-ḥamdu lillāh',
    nameAr: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'Praise be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    name: 'Allāhu akbar',
    nameAr: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu akbar',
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
    name: 'Lā ilāha illallāh',
    nameAr: 'لَا إِلَهَ إِلَّا اللَّهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no god except Allah',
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
    name: 'Subḥānallāhi wa bi-ḥamdihi',
    nameAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa bi-ḥamdihi',
    meaning: 'Glory be to Allah and praise Him',
    defaultTarget: 100,
  },
  {
    id: 'free',
    name: 'Open counter',
    nameAr: 'ذِكْرٌ مُطْلَقٌ',
    transliteration: 'Dhikr Muṭlaq',
    meaning: 'Counting without a set limit',
    defaultTarget: 0,
  },
];

const LIFETIME_STATS_KEY = 'dhikrly_tasbeeh_lifetime_v1';
const MATERIAL_STORAGE_KEY = 'dhikrly_tasbeeh_material_v1';
const VIEW_MODE_STORAGE_KEY = 'dhikrly_tasbeeh_view_mode_v1';

export default function TasbeehPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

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

  const [material, setMaterial] = useState<BeadMaterial>(() => {
    if (typeof window === 'undefined') return 'olive-wood';
    try {
      const storedMat = window.localStorage.getItem(MATERIAL_STORAGE_KEY) as BeadMaterial;
      if (storedMat && BEAD_MATERIALS[storedMat]) return storedMat;
    } catch {}
    return 'olive-wood';
  });

  const [viewMode, setViewMode] = useState<'strand' | 'ring'>(() => {
    if (typeof window === 'undefined') return 'ring';
    try {
      const storedView = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (storedView === 'strand' || storedView === 'ring') return storedView;
    } catch {}
    return 'ring';
  });

  const [sequenceMode, setSequenceMode] = useState<boolean>(false);
  const [sequenceStep, setSequenceStep] = useState<number>(0);

  const [lifetimeTotal, setLifetimeTotal] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const stored = window.localStorage.getItem(LIFETIME_STATS_KEY);
      return stored ? parseInt(stored, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    preloadBeadSounds(material).catch(() => {});
  }, [material]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const handleIncrement = useCallback(() => {
    if (soundEnabled) {
      playBeadClick(material, 'count');
    }

    if (vibrateEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(15); } catch {}
    }

    setHistory((prev) => [...prev.slice(-30), count]);
    const nextCount = count + 1;
    setCount(nextCount);

    const newLifetime = lifetimeTotal + 1;
    setLifetimeTotal(newLifetime);
    try {
      window.localStorage.setItem(LIFETIME_STATS_KEY, String(newLifetime));
    } catch {}

    if (target > 0 && nextCount >= target) {
      playComplete();
      if (vibrateEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate([40, 50, 40, 50, 80]); } catch {}
      }
      setRounds((r) => r + 1);
      setCompletedCelebration(true);
      setTimeout(() => setCompletedCelebration(false), 2200);

      if (sequenceMode) {
        if (sequenceStep === 0) {
          setSequenceStep(1);
          setActivePreset(DHIKR_PRESETS[1]);
          setTarget(33);
          setCount(0);
        } else if (sequenceStep === 1) {
          setSequenceStep(2);
          setActivePreset(DHIKR_PRESETS[2]);
          setTarget(34);
          setCount(0);
        } else {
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
    if (soundEnabled) playBeadClick(mId, 'count');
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

  const totalDiamonds = useMemo(() => {
    if (target > 0 && target <= 34) return target;
    if (target > 34) return beadMode === 'full' ? Math.min(target, 66) : 33;
    return 33;
  }, [target, beadMode]);

  const isMultiCycle = target > 34 && beadMode === '33';
  const countInCycle = isMultiCycle
    ? count === 0 ? 0 : ((count - 1) % 33) + 1
    : count;

  const diamonds = useMemo(() => {
    const RADIUS = 122;
    const CENTER = 140;
    return Array.from({ length: totalDiamonds }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalDiamonds;
      const x = CENTER + RADIUS * Math.cos(angle);
      const y = CENTER + RADIUS * Math.sin(angle);
      const filled = completedCelebration || (target > 0 ? i < countInCycle : i < (count % totalDiamonds));
      return { index: i, x, y, filled };
    });
  }, [totalDiamonds, count, countInCycle, completedCelebration, target]);

  const matConfig = BEAD_MATERIALS[material] || BEAD_MATERIALS['olive-wood'];

  return (
    <AppShell active="tasbeeh" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className={`mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-5 sm:py-6 ${isFullScreen ? 'max-w-screen' : ''}`}>
        {!isFullScreen && (
          <header className="mb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Tasbīḥ
              </h1>
              <p className="mt-1 text-sm text-ink-2">
                {sequenceMode
                  ? `After-prayer sequence · set ${sequenceStep + 1} of 3`
                  : target > 0
                    ? `${activePreset.name}, ${count} of ${target}`
                    : `${activePreset.name}, open count`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={startPostSalahSequence}
                className={`z-chip ${sequenceMode ? 'is-active' : ''}`}
              >
                After-prayer sequence
              </button>

              <div className="inline-flex rounded-[14px] border border-hairline bg-tile p-1 text-xs">
                <button
                  type="button"
                  onClick={() => toggleViewMode('ring')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] font-medium transition-colors cursor-pointer ${
                    viewMode === 'ring' ? 'bg-cobalt text-white' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  <Disc className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Star</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleViewMode('strand')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] font-medium transition-colors cursor-pointer ${
                    viewMode === 'strand' ? 'bg-cobalt text-white' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Bead loop</span>
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Preset Strip */}
        {!isFullScreen && (
          <section className="mb-5 overflow-x-auto pb-1">
            <div className="flex items-center gap-2 min-w-max">
              {DHIKR_PRESETS.map((p) => {
                const isSelected = activePreset.id === p.id && !sequenceMode;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`z-chip ${isSelected ? 'is-active' : ''}`}
                  >
                    <span>{p.name}</span>
                    {p.defaultTarget > 0 && (
                      <span className="opacity-70 text-[11px]">({p.defaultTarget})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Main 2-column layout matching 08-tasbeeh mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start mb-6">
          {/* Primary Counter Stage */}
          <section
            className={`${isFullScreen ? 'lg:col-span-12' : 'lg:col-span-7'} rounded-[22px] z-pattern-glaze border border-hairline p-6 sm:p-8 flex flex-col justify-between min-h-[30rem]`}
          >
            {/* Top Toolbar */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`grid h-9 w-9 place-items-center rounded-[12px] border cursor-pointer transition-colors ${
                    soundEnabled ? 'border-cobalt bg-tile text-cobalt' : 'border-hairline bg-tile text-ink-3'
                  }`}
                  title={soundEnabled ? 'Mute click' : 'Enable click sound'}
                  aria-label="Toggle sound"
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setVibrateEnabled(!vibrateEnabled)}
                  className={`grid h-9 w-9 place-items-center rounded-[12px] border cursor-pointer transition-colors ${
                    vibrateEnabled ? 'border-cobalt bg-tile text-cobalt' : 'border-hairline bg-tile text-ink-3'
                  }`}
                  title={vibrateEnabled ? 'Disable vibrate' : 'Enable vibrate'}
                  aria-label="Toggle vibrate"
                >
                  <Vibrate className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="grid h-9 w-9 place-items-center rounded-[12px] border border-hairline bg-tile text-ink-2 hover:text-ink cursor-pointer"
                title={isFullScreen ? 'Exit focus view' : 'Expand focus view'}
                aria-label="Toggle full screen"
              >
                {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>

            {viewMode === 'ring' ? (
              <div className="my-4 flex flex-col items-center text-center">
                <h2 className="arabic-ui text-3xl sm:text-4xl font-bold text-cobalt" dir="rtl" lang="ar">
                  {activePreset.nameAr}
                </h2>
                <p className="mt-1.5 font-display text-lg font-semibold text-ink">
                  {activePreset.transliteration}
                </p>
                <p className="text-xs text-ink-2 mt-0.5">{activePreset.meaning}</p>

                {/* Clickable Cobalt Star + 33 Saffron Diamonds */}
                <div className="relative my-6 flex h-72 w-72 items-center justify-center">
                  <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 280 280" aria-hidden="true">
                    {diamonds.map((d) => (
                      <rect
                        key={d.index}
                        x={d.x - 4}
                        y={d.y - 4}
                        width={8}
                        height={8}
                        transform={`rotate(45 ${d.x} ${d.y})`}
                        fill={d.filled ? 'var(--saffron)' : 'var(--cobalt-soft)'}
                      />
                    ))}
                  </svg>

                  <button
                    type="button"
                    onClick={handleIncrement}
                    className="transition-transform active:scale-95 cursor-pointer rounded-full focus-visible:outline-3 focus-visible:outline-saffron"
                    aria-label={`Tap to count dhikr: ${count} of ${target > 0 ? target : 'unlimited'}`}
                  >
                    <KhatamStar state="prayed" size={196}>
                      <div className="flex flex-col items-center justify-center text-white select-none">
                        <span className="font-display text-5xl font-bold tabular-nums leading-none">
                          {count}
                        </span>
                        <span className="mt-1.5 text-xs font-medium text-white/80 tabular-nums">
                          {target > 0 ? `of ${target}` : 'counts'}
                        </span>
                      </div>
                    </KhatamStar>
                  </button>
                </div>

                {target > 34 && (
                  <div className="mb-3 inline-flex rounded-[12px] border border-hairline bg-tile p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setBeadMode('33')}
                      className={`px-3 py-1 rounded-[8px] font-medium cursor-pointer ${
                        beadMode === '33' ? 'bg-cobalt text-white' : 'text-ink-2'
                      }`}
                    >
                      33 ring
                    </button>
                    <button
                      type="button"
                      onClick={() => setBeadMode('full')}
                      className={`px-3 py-1 rounded-[8px] font-medium cursor-pointer ${
                        beadMode === 'full' ? 'bg-cobalt text-white' : 'text-ink-2'
                      }`}
                    >
                      Full ({target})
                    </button>
                  </div>
                )}

                <p className="text-xs text-ink-3">
                  Tap the star, press Space, or use Down arrow
                </p>
              </div>
            ) : (
              <div className="my-4 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <h2 className="arabic-ui text-3xl font-bold text-ink" dir="rtl" lang="ar">
                      {activePreset.nameAr}
                    </h2>
                    <p className="mt-1 font-display text-lg font-semibold text-cobalt">
                      {activePreset.transliteration}
                    </p>
                    <p className="text-xs text-ink-2">{activePreset.meaning}</p>
                  </div>

                  <div>
                    <span className="font-display text-6xl font-bold tabular-nums text-ink">
                      {count}
                    </span>
                    <span className="ml-2 text-sm text-ink-3">
                      {target > 0 ? `of ${target}` : 'open'}
                    </span>
                    {target > 0 && (
                      <div className="mt-3 z-bar h-2 max-w-xs">
                        <span style={{ width: `${Math.min(100, (count / target) * 100)}%` }} />
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-xs font-medium text-ink-3 block mb-2">
                      Bead material: <strong className="text-ink">{matConfig.name}</strong>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(BEAD_MATERIALS) as BeadMaterial[]).map((mId) => {
                        const m = BEAD_MATERIALS[mId];
                        return (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => changeMaterial(mId)}
                            className={`z-chip text-xs ${material === mId ? 'is-active' : ''}`}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-6 flex justify-center">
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
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 && count === 0}
                className="z-pill z-pill-ghost h-9 px-4 text-xs disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="z-pill z-pill-ghost h-9 px-4 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </section>

          {/* Right Sidebar Tiles matching 08-tasbeeh mockup */}
          {!isFullScreen && (
            <aside className="lg:col-span-5 space-y-4">
              {/* After-prayer Tasbīḥ Progress Rows */}
              <div className="z-tile p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-base font-semibold text-ink">
                    After-prayer tasbīḥ
                  </h2>
                  <button
                    type="button"
                    onClick={startPostSalahSequence}
                    className="text-xs font-medium text-cobalt hover:underline cursor-pointer"
                  >
                    Start set
                  </button>
                </div>

                <div className="divide-y divide-hairline">
                  {DHIKR_PRESETS.slice(0, 3).map((item, idx) => {
                    const isCurrent = activePreset.id === item.id;
                    const isDone = sequenceMode && sequenceStep > idx;
                    const displayCount = isDone
                      ? item.defaultTarget
                      : isCurrent
                        ? count
                        : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectPreset(item)}
                        className="z-row w-full text-left cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <KhatamStar state={isDone || isCurrent ? 'prayed' : 'later'} size={18} />
                        <span className="z-row-title font-medium text-ink">{item.name}</span>
                        <span className="z-row-meta tabular-nums">
                          {displayCount} / {item.defaultTarget}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Today Stat Tile */}
              <div className="z-tile p-5">
                <h2 className="font-display text-base font-semibold text-ink mb-3">Today</h2>
                <div className="flex items-baseline gap-8">
                  <div>
                    <div suppressHydrationWarning className="font-display text-3xl font-bold tabular-nums text-ink">
                      {lifetimeTotal.toLocaleString()}
                    </div>
                    <div className="text-xs text-ink-3">total counts</div>
                  </div>
                  <div>
                    <div className="font-display text-3xl font-bold tabular-nums text-ink">
                      {rounds}
                    </div>
                    <div className="text-xs text-ink-3">sets finished</div>
                  </div>
                </div>
              </div>

              {/* Options & Target Picker Tile */}
              <div className="z-tile p-5 space-y-4">
                <div className="divide-y divide-hairline">
                  <div className="flex items-center justify-between py-2 first:pt-0">
                    <span className="text-sm text-ink-2">Vibrate at 33</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={vibrateEnabled}
                      onClick={() => setVibrateEnabled((v) => !v)}
                      className="z-tog cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between py-2 last:pb-0">
                    <span className="text-sm text-ink-2">Sound on each count</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={soundEnabled}
                      onClick={() => setSoundEnabled((s) => !s)}
                      className="z-tog cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline">
                  <span className="text-xs text-ink-3 block mb-2">Target count</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[33, 99, 100, 1000, 0].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTarget(t)}
                        className={`z-chip text-xs ${target === t ? 'is-active' : ''}`}
                      >
                        {t === 0 ? 'Open' : `${t}×`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="z-pill z-pill-ghost flex-1 h-10 text-xs justify-center"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={startPostSalahSequence}
                    className="z-pill z-pill-primary flex-1 h-10 text-xs justify-center"
                  >
                    After-prayer set
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </AppShell>
  );
}
