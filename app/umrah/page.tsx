'use client';

import { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Check,
  Compass,
  Copy,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Heart,
  Volume2,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { playCheck, playComplete } from '@/lib/sounds';
import {
  PILGRIMAGE_STEPS,
  TALBIYAH,
  TAWAF_DUA_YAMANI,
  SAFA_MARWAH_DUA,
  TAWAF_CIRCUITS_KEY,
  SAI_LAPS_KEY,
} from '@/lib/umrahData';
import {
  updateMediaMetadata,
  setMediaPlaybackState,
  startBackgroundAudioKeepAlive,
  stopBackgroundAudioKeepAlive,
  registerMediaActionHandlers,
} from '@/lib/mediaSession';
import { speakArabicText } from '@/lib/duaAudio';

export default function UmrahPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  // Tawaf & Sa'i Live Counters
  const [tawafCircuit, setTawafCircuit] = useState(0);
  const [saiLap, setSaiLap] = useState(0);
  const [activeTab, setActiveTab] = useState<'guide' | 'tawaf' | 'sai'>('guide');

  // Talbiyah Audio Player State
  const [isTalbiyahPlaying, setIsTalbiyahPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const talbiyahTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Copied toast
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark]);

  useEffect(() => {
    queueMicrotask(() => {
      setTawafCircuit(load<number>(TAWAF_CIRCUITS_KEY, 0));
      setSaiLap(load<number>(SAI_LAPS_KEY, 0));
    });
  }, []);

  const handleIncrementTawaf = () => {
    if (tawafCircuit >= 7) {
      setTawafCircuit(0);
      save(TAWAF_CIRCUITS_KEY, 0);
      return;
    }
    const next = tawafCircuit + 1;
    setTawafCircuit(next);
    save(TAWAF_CIRCUITS_KEY, next);

    if (navigator.vibrate) {
      navigator.vibrate(next === 7 ? [150, 100, 250] : [80]);
    }

    if (next === 7) {
      playComplete();
    } else {
      playCheck();
    }
  };

  const handleResetTawaf = () => {
    setTawafCircuit(0);
    save(TAWAF_CIRCUITS_KEY, 0);
  };

  const handleIncrementSai = () => {
    if (saiLap >= 7) {
      setSaiLap(0);
      save(SAI_LAPS_KEY, 0);
      return;
    }
    const next = saiLap + 1;
    setSaiLap(next);
    save(SAI_LAPS_KEY, next);

    if (navigator.vibrate) {
      navigator.vibrate(next === 7 ? [150, 100, 250] : [80]);
    }

    if (next === 7) {
      playComplete();
    } else {
      playCheck();
    }
  };

  const handleResetSai = () => {
    setSaiLap(0);
    save(SAI_LAPS_KEY, 0);
  };

  const playTalbiyahAudio = () => {
    try {
      if (typeof window === 'undefined') return;

      if (!audioCtxRef.current) {
        const AudioCtxClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtxClass();
      }

      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      setIsTalbiyahPlaying(true);
      startBackgroundAudioKeepAlive();

      // Configure lockscreen & notification player
      updateMediaMetadata({
        title: 'Talbiyah (Labbayk Allāhumma Labbayk)',
        artist: 'Pilgrims Chanting · Sacred Makkah',
        album: 'Hajj & ‘Umrah Companion · Dhikrly',
        artwork: [
          { src: '/assets/app-icons/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/assets/app-icons/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      setMediaPlaybackState('playing');

      registerMediaActionHandlers({
        onPlay: playTalbiyahAudio,
        onPause: stopTalbiyahAudio,
        onStop: stopTalbiyahAudio,
      });

      // Procedural sacred harmonic chant melody
      const freqs = TALBIYAH.frequencies;
      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.45);

        gain.gain.setValueAtTime(0, now + idx * 0.45);
        gain.gain.linearRampToValueAtTime(0.28, now + idx * 0.45 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.45 + 1.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.45);
        osc.stop(now + idx * 0.45 + 1.85);
      });

      // Voice recitation via speech synthesis with male voice default
      speakArabicText(TALBIYAH.arabic);

      const totalDuration = freqs.length * 450 + 2000;

      if (talbiyahTimerRef.current) clearTimeout(talbiyahTimerRef.current);

      talbiyahTimerRef.current = setTimeout(() => {
        if (isLooping) {
          playTalbiyahAudio();
        } else {
          setIsTalbiyahPlaying(false);
          setMediaPlaybackState('none');
          stopBackgroundAudioKeepAlive();
        }
      }, totalDuration);
    } catch {
      // Audio fallback
    }
  };

  const stopTalbiyahAudio = () => {
    if (talbiyahTimerRef.current) clearTimeout(talbiyahTimerRef.current);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsTalbiyahPlaying(false);
    setMediaPlaybackState('none');
    stopBackgroundAudioKeepAlive();
  };

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedText(true);
    playCheck();
    setTimeout(() => setCopiedText(false), 2000);
  };

  const cardClass = 'pk-frame';

  return (
    <AppShell active="umrah" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>The Sacred Pilgrimage · مَنَاسِكُ الحَجِّ وَالعُمْرَةِ</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl text-ink">
              Hajj &amp; ‘Umrah Pilgrim Companion
            </h1>
            <p className="mt-1 text-sm text-ink-2 max-w-2xl">
              Your interactive companion for the sacred pilgrimage. Track your
              7-circuit Ṭawāf and 7-lap Sa‘ī with haptic counters, chant along with the Talbiyah
              player, and access station du‘ās.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                if (isTalbiyahPlaying) {
                  stopTalbiyahAudio();
                } else {
                  playTalbiyahAudio();
                }
              }}
              className={`pk-btn ${isTalbiyahPlaying ? 'pk-btn--primary' : 'pk-btn--outline'}`}
            >
              {isTalbiyahPlaying ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pause Talbiyah</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Talbiyah Chant</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* ── TALBIYAH BANNER & PLAYER ── */}
        <section className="relative mb-6 pk-frame pk-frame--raised p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-line">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center bg-lapis text-bg-raised shrink-0">
                <Volume2 className="h-5 w-5" />
              </span>
              <div>
                <span className="pk-badge pk-badge--lapis">
                  {isTalbiyahPlaying ? 'Chanting in Background' : 'The Sacred Anthem'}
                </span>
                <h2 className="font-display text-lg font-semibold text-ink mt-1">
                  {TALBIYAH.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLooping(!isLooping)}
                className={`min-h-10 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] font-medium transition-colors cursor-pointer ${
                  isLooping
                    ? 'border-malachite bg-malachite text-bg-raised'
                    : 'border-line bg-bg-sunken text-ink-2 hover:text-ink'
                }`}
              >
                {isLooping ? 'Continuous Loop: ON' : 'Loop: OFF'}
              </button>

              <button
                type="button"
                onClick={() => copyText(TALBIYAH.arabic + '\n\n' + TALBIYAH.translation)}
                className="min-h-10 min-w-10 grid place-items-center border border-line bg-bg-sunken text-ink-3 hover:text-ink transition-colors cursor-pointer"
                title="Copy Talbiyah"
              >
                {copiedText ? (
                  <Check className="h-4 w-4 text-malachite" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="my-5 space-y-3">
            <div className="flex justify-center">
              <VineDivider variant="card" />
            </div>
            <p
              className="font-arabic text-2xl sm:text-3xl text-lapis leading-loose text-right select-text"
              dir="rtl"
              lang="ar"
            >
              {TALBIYAH.arabic}
            </p>
            <p className="text-xs font-medium text-lapis text-left">
              {TALBIYAH.transliteration}
            </p>
            <p className="font-display italic text-base text-ink-2 text-left">
              “{TALBIYAH.translation}”
            </p>
          </div>
        </section>

        {/* ── TABS: GUIDE | LIVE TAWAF COUNTER | LIVE SA'I COUNTER ── */}
        <div className="mb-6 flex border border-line bg-bg-sunken p-1 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 min-h-11 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-carnelian text-bg-raised'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Step-by-Step Guide
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tawaf')}
            className={`flex-1 min-h-11 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'tawaf'
                ? 'bg-carnelian text-bg-raised'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Live Ṭawāf Counter (7)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sai')}
            className={`flex-1 min-h-11 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'sai'
                ? 'bg-carnelian text-bg-raised'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Live Sa‘ī Counter (7)
          </button>
        </div>

        {/* ── LIVE TAWAF COUNTER VIEW ── */}
        {activeTab === 'tawaf' && (
          <section className={`${cardClass} mb-8 p-6 text-center max-w-xl mx-auto`}>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <span className="font-display text-base font-semibold text-ink">
                Ṭawāf Around the Ka‘bah
              </span>
              <button
                type="button"
                onClick={handleResetTawaf}
                className="pk-btn pk-btn--outline text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Giant Circular Circuit Tap Target */}
            <button
              type="button"
              onClick={handleIncrementTawaf}
              className="my-6 mx-auto grid h-52 w-52 place-items-center rounded-full border-4 border-lapis bg-bg-sunken text-ink hover:border-carnelian active:scale-95 transition-transform cursor-pointer"
            >
              <div>
                <span className="font-display text-6xl font-semibold text-ink">{tawafCircuit}</span>
                <span className="block font-mono text-xs uppercase tracking-[0.14em] mt-2 text-lapis">
                  {tawafCircuit === 7 ? 'Completed' : `Circuit ${tawafCircuit + 1} of 7`}
                </span>
                <span className="block text-[11px] text-ink-3 mt-1">
                  Tap to advance
                </span>
              </div>
            </button>

            {/* Instruction for Current Circuit */}
            <div className="border border-line bg-bg-sunken p-4 text-xs leading-relaxed text-left">
              {tawafCircuit < 3 ? (
                <p className="text-lapis font-medium">
                  Circuits 1–3: Men uncover the right shoulder (Iḍṭibā‘) and walk with brisk,
                  short steps (Raml).
                </p>
              ) : tawafCircuit < 7 ? (
                <p className="text-ink font-medium">
                  Circuits 4–7: Walk at normal pace. Make constant personal du‘ā and istighfār.
                </p>
              ) : (
                <div className="text-center py-1">
                  <p className="text-malachite font-medium text-sm">
                    Alḥamdulillāh — 7 circuits completed.
                  </p>
                  <p className="text-xs text-ink-2 mt-1">
                    Cover both shoulders and proceed behind Maqām Ibrāhīm to pray 2 light rak‘ahs.
                  </p>
                </div>
              )}
            </div>

            {/* Essential Du'a for every circuit */}
            <div className="mt-4 border border-line bg-bg-sunken p-4 text-xs text-left space-y-1.5">
              <strong className="block font-mono text-[10px] uppercase tracking-[0.12em] text-lapis">
                Between Yemeni Corner (Rukn al-Yamānī) &amp; Black Stone
              </strong>
              <p className="font-arabic text-xl text-right text-ink my-1" dir="rtl" lang="ar">
                {TAWAF_DUA_YAMANI.arabic}
              </p>
              <p className="text-lapis font-medium">
                {TAWAF_DUA_YAMANI.transliteration}
              </p>
              <p className="font-display italic text-sm text-ink-2">“{TAWAF_DUA_YAMANI.translation}”</p>
            </div>
          </section>
        )}

        {/* ── LIVE SA'I COUNTER VIEW ── */}
        {activeTab === 'sai' && (
          <section className={`${cardClass} mb-8 p-6 text-center max-w-xl mx-auto`}>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <span className="font-display text-base font-semibold text-ink">
                Sa‘ī Between Safā and Marwah
              </span>
              <button
                type="button"
                onClick={handleResetSai}
                className="pk-btn pk-btn--outline text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Giant Circular Lap Tap Target */}
            <button
              type="button"
              onClick={handleIncrementSai}
              className="my-6 mx-auto grid h-52 w-52 place-items-center rounded-full border-4 border-malachite bg-bg-sunken text-ink hover:border-carnelian active:scale-95 transition-transform cursor-pointer"
            >
              <div>
                <span className="font-display text-6xl font-semibold text-ink">{saiLap}</span>
                <span className="block font-mono text-xs uppercase tracking-[0.14em] mt-2 text-malachite">
                  {saiLap === 7 ? 'Completed' : `Lap ${saiLap + 1} of 7`}
                </span>
                <span className="block text-[11px] text-ink-3 mt-1">
                  Tap to advance
                </span>
              </div>
            </button>

            {/* Direction indicator */}
            <div className="border border-line bg-bg-sunken p-4 text-xs text-left">
              {saiLap < 7 ? (
                <div>
                  <span className="font-display text-base font-semibold text-ink block">
                    Current Course: {saiLap % 2 === 0 ? 'Safā → Marwah' : 'Marwah → Safā'}
                  </span>
                  <p className="text-ink-2 mt-1">
                    Green Pillar Corridor: Men jog gently with hastened pace between the green lights.
                  </p>
                </div>
              ) : (
                <div className="text-center py-1">
                  <p className="text-malachite font-medium text-sm">
                    All 7 laps completed at Mount Marwah.
                  </p>
                  <p className="text-xs text-ink-2 mt-1">
                    Now proceed to Ḥalq (shaving) or Taqṣīr (hair trimming) to complete your ‘Umrah.
                  </p>
                </div>
              )}
            </div>

            {/* Du'a Atop Mount Safa / Marwah */}
            <div className="mt-4 border border-line bg-bg-sunken p-4 text-xs text-left space-y-1.5">
              <strong className="block font-mono text-[10px] uppercase tracking-[0.12em] text-malachite">
                Du‘ā Atop Safā and Marwah (Facing Ka‘bah)
              </strong>
              <p className="font-arabic text-xl text-right text-ink my-1" dir="rtl" lang="ar">
                {SAFA_MARWAH_DUA.arabic}
              </p>
              <p className="font-display italic text-sm text-ink-2 mt-1">“{SAFA_MARWAH_DUA.translation}”</p>
            </div>
          </section>
        )}

        {/* ── STEP-BY-STEP COMPLETE PILGRIMAGE GUIDE ── */}
        {activeTab === 'guide' && (
          <section className="space-y-4 mb-8">
            {PILGRIMAGE_STEPS.map((step) => (
              <div key={step.id} className={`${cardClass} p-6`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-lapis text-bg-raised font-mono font-medium text-xs">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-ink">
                        {step.title}
                      </h3>
                      <p className="text-sm text-lapis font-arabic mt-0.5" dir="rtl" lang="ar">
                        {step.titleAr}
                      </p>
                    </div>
                  </div>

                  <span className="pk-badge self-start sm:self-auto">
                    <MapPin className="h-3 w-3" />
                    <span>{step.location}</span>
                  </span>
                </div>

                <p className="text-xs text-ink-2 leading-relaxed mb-3">
                  {step.desc}
                </p>

                {/* Arabic Supplication if applicable */}
                {step.arabicText && (
                  <div className="my-3 border border-line bg-bg-sunken p-4 space-y-2 text-right">
                    <p className="font-arabic text-xl text-ink leading-loose" dir="rtl" lang="ar">
                      {step.arabicText}
                    </p>
                    {step.transliteration && (
                      <p className="text-xs font-medium text-lapis text-left">
                        {step.transliteration}
                      </p>
                    )}
                    {step.translation && (
                      <p className="font-display italic text-sm text-ink-2 text-left">
                        “{step.translation}”
                      </p>
                    )}
                  </div>
                )}

                {/* Virtue & Warning Alert */}
                <div className="pt-3 border-t border-line flex flex-col gap-2 text-xs">
                  <div className="flex items-start gap-1.5 text-malachite font-medium">
                    <Heart className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>Virtue: {step.virtue}</span>
                  </div>

                  {step.ruleWarning && (
                    <div className="flex items-start gap-1.5 border border-carnelian bg-bg-sunken p-3 text-carnelian font-semibold">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{step.ruleWarning}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}
