'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  updateMediaMetadata,
  setMediaPlaybackState,
  registerMediaActionHandlers,
} from '@/lib/mediaSession';
import {
  ambientEngine,
  AMBIENT_PRESETS,
  AMBIENT_TRACKS,
  type AmbientPreset,
  type AmbientTrackId,
} from '@/lib/ambientAudio';

const TIMER_PRESETS = [
  { label: '5m', seconds: 5 * 60 },
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
  { label: '60m', seconds: 60 * 60 },
];

export default function AmbientPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.8);
  const [volumes, setVolumes] = useState<Record<AmbientTrackId, number>>(() => {
    const initial: Record<string, number> = {};
    AMBIENT_TRACKS.forEach((t) => {
      initial[t.id] = 0;
    });
    return initial as Record<AmbientTrackId, number>;
  });

  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [breathingActive, setBreathingActive] = useState(true);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathCount, setBreathCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const analyser = ambientEngine.getAnalyser();
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (isPlaying && analyser) {
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        const barCount = 32;
        const barWidth = (width / barCount) * 0.7;
        const gap = (width / barCount) * 0.3;

        for (let i = 0; i < barCount; i++) {
          const val = dataArray[i % bufferLength] / 255;
          const barHeight = Math.max(3, val * height * 0.9);
          const x = i * (barWidth + gap) + gap / 2;
          const y = (height - barHeight) / 2;
          ctx.fillStyle = dark ? '#84A4FF' : '#204BB3';
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 4);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = dark ? 'rgba(132, 164, 255, 0.25)' : 'rgba(32, 75, 179, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const midY = height / 2;
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, dark]);

  useEffect(() => {
    if (timerRemaining === null) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return;
    }

    timerIntervalRef.current = setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev === null || prev <= 1) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          ambientEngine.stopAll();
          setIsPlaying(false);
          setMediaPlaybackState('none');
          ambientEngine.playGong();
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerRemaining !== null]);

  useEffect(() => {
    if (!breathingActive) return;

    const cycle = () => {
      setBreathPhase('inhale');
      setTimeout(() => {
        if (!breathingActive) return;
        setBreathPhase('hold');
      }, 4000);
      setTimeout(() => {
        if (!breathingActive) return;
        setBreathPhase('exhale');
      }, 8000);
      setTimeout(() => {
        if (!breathingActive) return;
        setBreathCount((c) => c + 1);
      }, 12000);
    };

    cycle();
    const interval = setInterval(cycle, 12000);
    return () => clearInterval(interval);
  }, [breathingActive]);

  const startMixer = useCallback(
    async (vols: Record<AmbientTrackId, number>, master: number) => {
      ambientEngine.init();
      await ambientEngine.resume();
      ambientEngine.setMasterVolume(master);
      AMBIENT_TRACKS.forEach((t) => {
        ambientEngine.setTrackVolume(t.id, vols[t.id] ?? 0);
      });
    },
    [],
  );

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      ambientEngine.stopAll();
      setIsPlaying(false);
      setMediaPlaybackState('paused');
    } else {
      const anyActive = Object.values(volumes).some((v) => v > 0);
      if (!anyActive) {
        const defaultPreset = AMBIENT_PRESETS[0];
        const nextVols = { ...volumes };
        Object.entries(defaultPreset.tracks).forEach(([k, v]) => {
          nextVols[k as AmbientTrackId] = v as number;
        });
        setVolumes(nextVols);
        setActivePreset(defaultPreset.id);
        await startMixer(nextVols, masterVolume);
      } else {
        await startMixer(volumes, masterVolume);
      }
      setIsPlaying(true);
      updateMediaMetadata({
        title: activePreset
          ? AMBIENT_PRESETS.find((p) => p.id === activePreset)?.name || 'Dhikrly Sanctuary'
          : 'Peaceful Atmosphere',
        artist: 'Dhikrly Soundscape',
        album: 'Tranquility & Presence',
      });
      setMediaPlaybackState('playing');
    }
  }, [isPlaying, volumes, masterVolume, activePreset, startMixer]);

  useEffect(() => {
    registerMediaActionHandlers({
      onPlay: () => { if (!isPlaying) void togglePlay(); },
      onPause: () => { if (isPlaying) void togglePlay(); },
    });
  }, [isPlaying, togglePlay]);

  useEffect(() => {
    return () => {
      ambientEngine.stopAll();
      setMediaPlaybackState('none');
    };
  }, []);

  const handleTrackVolumeChange = async (trackId: AmbientTrackId, value: number) => {
    setActivePreset(null);
    const updated = { ...volumes, [trackId]: value };
    setVolumes(updated);

    if (!isPlaying && value > 0) {
      await startMixer(updated, masterVolume);
      setIsPlaying(true);
    } else {
      ambientEngine.setTrackVolume(trackId, value);
    }
  };

  const handleMasterVolumeChange = (val: number) => {
    setMasterVolume(val);
    ambientEngine.setMasterVolume(val);
  };

  const applyPreset = async (preset: AmbientPreset) => {
    const newVols: Record<string, number> = {};
    AMBIENT_TRACKS.forEach((t) => {
      newVols[t.id] = (preset.tracks[t.id] as number) ?? 0;
    });
    const typed = newVols as Record<AmbientTrackId, number>;
    setVolumes(typed);
    setActivePreset(preset.id);
    await startMixer(typed, masterVolume);
    setIsPlaying(true);
    updateMediaMetadata({
      title: preset.name,
      artist: 'Dhikrly Soundscape',
      album: 'Tranquil Atmosphere',
    });
    setMediaPlaybackState('playing');
  };

  const adjustTimer = (deltaSeconds: number) => {
    setTimerRemaining((prev) => {
      const base = prev ?? 25 * 60;
      const next = base + deltaSeconds;
      return next <= 0 ? null : next;
    });
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const currentPresetName =
    AMBIENT_PRESETS.find((p) => p.id === activePreset)?.name || 'Rain & quiet courtyard';

  return (
    <AppShell active="ambient" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Ambient
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Calm sound for Qur’ān, tahajjud, and quiet focus
          </p>
        </header>

        {/* Hero Patterned Star Player + Presets List (matching 20-ambient mockup) */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-4 mb-6">
          {/* Zellige Pattern Star Console */}
          <div className="rounded-[22px] z-pattern-glaze border border-hairline p-6 sm:p-8 flex flex-col items-center justify-between text-center min-h-[26rem]">
            <div className="w-full h-10 rounded-[12px] bg-tile/70 border border-hairline overflow-hidden flex items-center px-3">
              <canvas ref={canvasRef} width={480} height={36} className="w-full h-full" />
            </div>

            <div className="my-5 flex flex-col items-center">
              <button
                type="button"
                onClick={togglePlay}
                className="transition-transform active:scale-95 cursor-pointer rounded-full focus-visible:outline-3 focus-visible:outline-saffron"
                aria-label={isPlaying ? 'Pause soundscape' : 'Start soundscape'}
              >
                <KhatamStar state="prayed" size={184}>
                  <div className="flex flex-col items-center justify-center text-white px-2 select-none">
                    <span className="text-[11px] font-medium text-white/80 truncate max-w-[120px]">
                      {currentPresetName}
                    </span>
                    <span className="mt-1 font-display text-3xl font-bold tabular-nums leading-none">
                      {timerRemaining !== null ? formatTimer(timerRemaining) : isPlaying ? 'On' : 'Ready'}
                    </span>
                    <span className="mt-1 text-[11px] text-white/75">
                      {timerRemaining !== null ? 'left' : isPlaying ? 'playing' : 'tap to start'}
                    </span>
                  </div>
                </KhatamStar>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => adjustTimer(-5 * 60)}
                className="z-pill z-pill-ghost h-10 px-4 text-xs"
              >
                − 5 min
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="z-pill bg-saffron text-on-saffron h-10 px-6 text-xs font-semibold"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => adjustTimer(5 * 60)}
                className="z-pill z-pill-ghost h-10 px-4 text-xs"
              >
                + 5 min
              </button>
            </div>
          </div>

          {/* Right Presets & Master Volume Tile */}
          <div className="z-tile p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink mb-3">
                Soundscapes
              </h2>
              <div className="divide-y divide-hairline">
                {AMBIENT_PRESETS.map((preset) => {
                  const isSelected = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="z-row w-full text-left cursor-pointer hover:opacity-80 transition-opacity"
                    >
                      <KhatamStar state={isSelected ? 'next' : 'later'} size={18} />
                      <div className="min-w-0 flex-1">
                        <span className="block font-medium text-ink truncate">{preset.name}</span>
                        <span className="block text-xs text-ink-3 truncate">{preset.description}</span>
                      </div>
                      <span className="arabic-ui text-xs text-cobalt shrink-0" dir="rtl" lang="ar">
                        {preset.nameAr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-ink-2">
                {masterVolume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-cobalt" />}
                <span>Volume ({Math.round(masterVolume * 100)}%)</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={masterVolume}
                onChange={(e) => handleMasterVolumeChange(parseFloat(e.target.value))}
                className="h-1.5 w-32 accent-cobalt cursor-pointer"
                aria-label="Master volume"
              />
            </div>
          </div>
        </section>

        {/* Individual Sound Mixers */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              Mix layers
            </h2>
            <button
              type="button"
              onClick={() => {
                const muted: Record<string, number> = {};
                AMBIENT_TRACKS.forEach((t) => {
                  muted[t.id] = 0;
                  ambientEngine.setTrackVolume(t.id, 0);
                });
                setVolumes(muted as Record<AmbientTrackId, number>);
                setActivePreset(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cobalt hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Mute all</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {AMBIENT_TRACKS.map((track) => {
              const volume = volumes[track.id] ?? 0;
              const isActive = volume > 0;
              return (
                <div
                  key={track.id}
                  className={`z-tile p-5 flex flex-col justify-between ${
                    isActive ? 'border-cobalt/45' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5">
                        <KhatamStar state={isActive ? 'prayed' : 'later'} size={18} />
                        <div>
                          <h3 className="font-display text-sm font-semibold text-ink">{track.name}</h3>
                          <p className="arabic-ui text-xs text-cobalt" dir="rtl" lang="ar">
                            {track.nameAr}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTrackVolumeChange(track.id, isActive ? 0 : track.defaultVolume)}
                        className={`z-chip text-xs py-0.5 px-2.5 ${isActive ? 'is-active' : ''}`}
                      >
                        {isActive ? `${Math.round(volume * 100)}%` : 'Off'}
                      </button>
                    </div>

                    <p className="text-xs text-ink-2 mb-4 leading-relaxed">
                      {track.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-3 border-t border-hairline">
                    <VolumeX
                      className="h-3.5 w-3.5 text-ink-3 cursor-pointer"
                      onClick={() => handleTrackVolumeChange(track.id, 0)}
                    />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={volume}
                      onChange={(e) => handleTrackVolumeChange(track.id, parseFloat(e.target.value))}
                      className="h-1.5 flex-1 accent-cobalt cursor-pointer"
                      aria-label={`${track.name} volume`}
                    />
                    <Volume2
                      className="h-3.5 w-3.5 text-cobalt cursor-pointer"
                      onClick={() => handleTrackVolumeChange(track.id, track.defaultVolume)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Breathing Pacer & Sleep Timer */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="z-tile p-6 flex flex-col items-center justify-between">
            <div className="w-full flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">Dhikr breathing pacer</h2>
                <p className="text-xs text-ink-3">Steady rhythm for calm presence</p>
              </div>
              <button
                type="button"
                onClick={() => setBreathingActive(!breathingActive)}
                className={`z-chip text-xs ${breathingActive ? 'is-active' : ''}`}
              >
                {breathingActive ? 'Active' : 'Paused'}
              </button>
            </div>

            <div className="my-5 flex items-center justify-center">
              <div
                className={`transition-transform duration-1000 ${
                  breathPhase === 'inhale'
                    ? 'scale-110'
                    : breathPhase === 'hold'
                      ? 'scale-105'
                      : 'scale-95'
                }`}
              >
                <KhatamStar state="prayed" size={148}>
                  <div className="text-center text-white px-2">
                    <span className="block text-[11px] uppercase tracking-wider text-white/75">
                      {breathPhase === 'inhale' && 'Inhale'}
                      {breathPhase === 'hold' && 'Hold'}
                      {breathPhase === 'exhale' && 'Exhale'}
                    </span>
                    <span className="arabic-ui block text-base font-bold mt-0.5">
                      {breathPhase === 'inhale' && 'سُبْحَانَ اللَّهِ'}
                      {breathPhase === 'hold' && 'الْحَمْدُ لِلَّهِ'}
                      {breathPhase === 'exhale' && 'اللَّهُ أَكْبَرُ'}
                    </span>
                  </div>
                </KhatamStar>
              </div>
            </div>

            <p className="text-xs text-ink-3 text-center">
              {breathCount} cycles · Inhale Subḥān Allāh, hold Al-ḥamdu lillāh, exhale Allāhu akbar
            </p>
          </section>

          <section className="z-tile p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Timer className="h-4 w-4 text-cobalt" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-ink">Sleep &amp; focus timer</h2>
              </div>
              <p className="text-xs text-ink-2">
                Set a gentle chime when your session finishes.
              </p>

              {timerRemaining !== null ? (
                <div className="my-6 rounded-[18px] bg-page border border-hairline p-5 text-center">
                  <span className="font-display text-3xl font-bold tabular-nums text-cobalt">
                    {formatTimer(timerRemaining)}
                  </span>
                  <span className="block text-xs text-ink-3 mt-1">
                    Remaining
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRemaining(null)}
                    className="z-pill z-pill-ghost mt-3 h-9 px-4 text-xs"
                  >
                    Cancel timer
                  </button>
                </div>
              ) : (
                <div className="my-6 grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {TIMER_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setTimerRemaining(p.seconds)}
                      className="rounded-[12px] border border-hairline bg-page py-2.5 text-xs font-medium text-ink hover:border-cobalt transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[14px] border border-hairline bg-page p-3 text-xs text-ink-2 leading-relaxed">
              Generated locally with Web Audio synthesis — works completely offline with zero audio downloads.
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
