'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { BEAD_MATERIALS } from '@/components/tasbeeh/PhysicalBeadStrand';
import { Button, Row, SectionHead, Toggle, TopBar, cx } from '@/components/ui';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { BeadMaterial, playBeadClick, playComplete, preloadBeadSounds } from '@/lib/sounds';
import { DHIKR_PRESETS, type DhikrPreset } from '@/lib/tasbihPresets';

const LIFETIME_STATS_KEY = 'dhikrly_tasbeeh_lifetime_v1';
const MATERIAL_STORAGE_KEY = 'dhikrly_tasbeeh_material_v1';
/** The running count, synced with the account and shared with the Android app. */
const COUNTER_KEY = 'tasbih_counter_v1';

interface StoredCounter {
  count?: number;
  rounds?: number;
  target?: number;
  presetId?: string;
  sequence?: boolean;
  sequenceStep?: number;
}

export default function TasbeehPage() {
  const [dark, setDark] = useState<boolean>(false);

  const [activePreset, setActivePreset] = useState<DhikrPreset>(DHIKR_PRESETS[0]);
  const [count, setCount] = useState<number>(0);
  const [target, setTarget] = useState<number>(33);
  const [rounds, setRounds] = useState<number>(0);
  const [history, setHistory] = useState<number[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [vibrateEnabled, setVibrateEnabled] = useState<boolean>(true);
  const [completedCelebration, setCompletedCelebration] = useState<boolean>(false);

  const [material, setMaterial] = useState<BeadMaterial>('olive-wood');

  const [sequenceMode, setSequenceMode] = useState<boolean>(false);
  const [sequenceStep, setSequenceStep] = useState<number>(0);

  const [lifetimeTotal, setLifetimeTotal] = useState<number>(0);
  const counterLoaded = useRef(false);

  // The running count, preset and goal come back after a reload or from another device.
  useEffect(() => {
    const read = () => {
      try {
        const c = JSON.parse(window.localStorage.getItem(COUNTER_KEY) || '{}') as StoredCounter;
        const preset = DHIKR_PRESETS.find((p) => p.id === c.presetId);
        if (preset) setActivePreset(preset);
        if (typeof c.count === 'number') setCount(Math.max(0, c.count));
        if (typeof c.rounds === 'number') setRounds(Math.max(0, c.rounds));
        if (typeof c.target === 'number') setTarget(c.target);
        if (typeof c.sequence === 'boolean') setSequenceMode(c.sequence);
        if (typeof c.sequenceStep === 'number') setSequenceStep(c.sequenceStep);
      } catch {}
      counterLoaded.current = true;
    };
    queueMicrotask(read);
    const onStorage = (e: StorageEvent) => {
      if (e.key === COUNTER_KEY) read();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!counterLoaded.current) return;
    try {
      const prev = JSON.parse(window.localStorage.getItem(COUNTER_KEY) || '{}') as Record<string, unknown>;
      window.localStorage.setItem(
        COUNTER_KEY,
        JSON.stringify({ ...prev, count, rounds, target, presetId: activePreset.id, sequence: sequenceMode, sequenceStep }),
      );
    } catch {}
  }, [count, rounds, target, activePreset, sequenceMode, sequenceStep]);

  // Read stored preferences after mount so server and client render the same page.
  useEffect(() => {
    queueMicrotask(() => {
      setDark(load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark);
      try {
        const storedMat = window.localStorage.getItem(MATERIAL_STORAGE_KEY) as BeadMaterial;
        if (storedMat && BEAD_MATERIALS[storedMat]) setMaterial(storedMat);
        setLifetimeTotal(parseInt(window.localStorage.getItem(LIFETIME_STATS_KEY) || '0', 10) || 0);
      } catch {}
    });
  }, []);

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

  const GOALS: { label: string; value: number }[] = [
    { label: '33', value: 33 },
    { label: '34', value: 34 },
    { label: '100', value: 100 },
    { label: '1000', value: 1000 },
    { label: 'No limit', value: 0 },
  ];

  return (
    <AppShell active="tasbeeh" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <TopBar
        title="Tasbīḥ"
        subtitle={sequenceMode ? `After-prayer tasbīḥ, ${sequenceStep + 1} of 3` : undefined}
        action={
          <button type="button" onClick={handleReset}>
            Reset
          </button>
        }
      />

      <div className="flex flex-col items-center px-[var(--gutter)] pt-2 text-center">
        <p className="m-0 font-quran text-[34px] leading-[1.8]" dir="rtl" lang="ar">
          {activePreset.nameAr}
        </p>
        <p className="m-0 text-[15px] text-ink-2">
          {activePreset.transliteration}. {activePreset.meaning}.
        </p>

        <button
          type="button"
          onClick={handleIncrement}
          aria-label={target > 0 ? `Count. ${count} of ${target}` : `Count. ${count}`}
          className="relative mt-8 flex h-[250px] w-[250px] flex-col items-center justify-center rounded-full bg-alt"
        >
          {/* Ring fills as the count nears the goal. */}
          <svg className="pointer-events-none absolute inset-0" viewBox="0 0 250 250" aria-hidden="true">
            <circle cx="125" cy="125" r="119" fill="none" stroke="var(--tint-soft)" strokeWidth="8" />
            {target > 0 && (
              <circle
                cx="125"
                cy="125"
                r="119"
                fill="none"
                stroke="var(--tint)"
                strokeWidth="8"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - Math.min(100, (count / target) * 100)}
                transform="rotate(-90 125 125)"
                className="ring-fill"
              />
            )}
          </svg>
          {count > 0 && <span key={count} aria-hidden="true" className="tap-pulse" />}
          <span className="s-number text-[104px]" aria-live="polite">
            <span key={count} className={count > 0 ? 'num-bump' : undefined}>
              {count}
            </span>
          </span>
          <span className="text-[15px] font-medium text-ink-2">
            {completedCelebration ? 'Done' : target > 0 ? `of ${target}` : 'no limit'}
          </span>
        </button>

        <p className="m-0 mt-5 text-[14px] text-ink-2">
          Tap the circle, or press Space.{rounds > 0 ? ` ${rounds} ${rounds === 1 ? 'round' : 'rounds'} done.` : ''}
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Goal">
          {GOALS.map((g) => (
            <button
              key={g.label}
              type="button"
              role="radio"
              aria-checked={target === g.value}
              onClick={() => {
                setTarget(g.value);
                setCount(0);
                setSequenceMode(false);
              }}
              className={cx('h-9 rounded-full px-3.5 text-[14px] font-medium', target === g.value ? 'bg-tint text-on-tint' : 'bg-alt text-ink hover:bg-fill')}
            >
              {g.label}
            </button>
          ))}
        </div>
        <Button variant="quiet" className="mt-2" onClick={handleUndo}>
          Undo last count
        </Button>
      </div>

      <SectionHead>Dhikr</SectionHead>
      <Row
        title="After-prayer tasbīḥ"
        sub="Subḥān Allāh 33, al-ḥamdu lillāh 33, Allāhu akbar 34"
        emphasis={sequenceMode}
        onClick={startPostSalahSequence}
      />
      {DHIKR_PRESETS.map((p) => (
        <Row
          key={p.id}
          title={p.name}
          sub={p.meaning}
          detail={p.defaultTarget > 0 ? p.defaultTarget : undefined}
          emphasis={!sequenceMode && activePreset.id === p.id}
          onClick={() => selectPreset(p)}
        />
      ))}

      <SectionHead>Options</SectionHead>
      <Row title="Sound" trailing={<Toggle checked={soundEnabled} onChange={setSoundEnabled} label="Sound" />} />
      <Row title="Vibration" trailing={<Toggle checked={vibrateEnabled} onChange={setVibrateEnabled} label="Vibration" />} />
      <div className="px-[var(--gutter)] pt-4 md:px-8">
        <div className="text-[13px] font-semibold text-ink-2">Bead sound</div>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Bead sound">
          {(Object.keys(BEAD_MATERIALS) as BeadMaterial[]).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={material === m}
              onClick={() => changeMaterial(m)}
              className={cx('h-9 rounded-full px-3.5 text-[14px] font-medium', material === m ? 'bg-tint text-on-tint' : 'bg-alt text-ink hover:bg-fill')}
            >
              {BEAD_MATERIALS[m].name}
            </button>
          ))}
        </div>
        <p className="m-0 mt-5 text-[13px] text-ink-2">{lifetimeTotal.toLocaleString('en-GB')} counted on this device.</p>
      </div>
    </AppShell>
  );
}
