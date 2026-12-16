'use client';

import { useEffect, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { playCheck, playComplete } from '@/lib/sounds';
import {
  PILGRIMAGE_STEPS,
  TALBIYAH,
  TAWAF_DUA_YAMANI,
  SAFA_MARWAH_DUA,
  TAWAF_CIRCUITS_KEY,
  SAI_LAPS_KEY,
  type PilgrimageStep,
} from '@/lib/umrahData';
import {
  updateMediaMetadata,
  setMediaPlaybackState,
  startBackgroundAudioKeepAlive,
  stopBackgroundAudioKeepAlive,
  registerMediaActionHandlers,
} from '@/lib/mediaSession';
import { speakArabicText } from '@/lib/duaAudio';

const RITE_SUMMARY = [
  { id: 'ihram', label: 'Iḥrām and intention' },
  { id: 'tawaf', label: 'Ṭawāf, 7 circuits' },
  { id: 'maqam-ibrahim', label: 'Two rak‘ah at Maqām Ibrāhīm' },
  { id: 'zamzam', label: 'Zamzam' },
  { id: 'sai', label: 'Sa‘ī, 7 laps' },
  { id: 'halq-taqsir', label: 'Ḥalq or taqṣīr' },
];

export default function UmrahPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [tawafCircuit, setTawafCircuit] = useState<number>(() =>
    load<number>(TAWAF_CIRCUITS_KEY, 0),
  );
  const [saiLap, setSaiLap] = useState<number>(() => load<number>(SAI_LAPS_KEY, 0));
  const [counterMode, setCounterMode] = useState<'tawaf' | 'sai'>('tawaf');
  const [selectedStep, setSelectedStep] = useState<PilgrimageStep | null>(null);

  const [isTalbiyahPlaying, setIsTalbiyahPlaying] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const talbiyahTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  const stopTalbiyahAudio = () => {
    if (talbiyahTimerRef.current) clearTimeout(talbiyahTimerRef.current);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsTalbiyahPlaying(false);
    setMediaPlaybackState('none');
    stopBackgroundAudioKeepAlive();
  };

  useEffect(() => {
    return () => {
      if (talbiyahTimerRef.current) clearTimeout(talbiyahTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      stopBackgroundAudioKeepAlive();
    };
  }, []);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const handleIncrementTawaf = () => {
    if (tawafCircuit >= 7) {
      setTawafCircuit(0);
      save(TAWAF_CIRCUITS_KEY, 0);
      return;
    }
    const next = tawafCircuit + 1;
    setTawafCircuit(next);
    save(TAWAF_CIRCUITS_KEY, next);
    if (navigator.vibrate) navigator.vibrate(next === 7 ? [140, 80, 220] : [70]);
    if (next === 7) playComplete();
    else playCheck();
  };

  const handleUndoTawaf = () => {
    const next = Math.max(0, tawafCircuit - 1);
    setTawafCircuit(next);
    save(TAWAF_CIRCUITS_KEY, next);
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
    if (navigator.vibrate) navigator.vibrate(next === 7 ? [140, 80, 220] : [70]);
    if (next === 7) playComplete();
    else playCheck();
  };

  const handleUndoSai = () => {
    const next = Math.max(0, saiLap - 1);
    setSaiLap(next);
    save(SAI_LAPS_KEY, next);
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

      updateMediaMetadata({
        title: 'Talbiyah (Labbayk Allāhumma Labbayk)',
        artist: 'Ḥajj & ‘Umrah Companion',
        album: 'Dhikrly',
        artwork: [
          { src: '/app-icons/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/app-icons/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      setMediaPlaybackState('playing');

      registerMediaActionHandlers({
        onPlay: playTalbiyahAudio,
        onPause: stopTalbiyahAudio,
        onStop: stopTalbiyahAudio,
      });

      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;
      TALBIYAH.frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.45);
        gain.gain.setValueAtTime(0, now + idx * 0.45);
        gain.gain.linearRampToValueAtTime(0.24, now + idx * 0.45 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.45 + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.45);
        osc.stop(now + idx * 0.45 + 1.85);
      });

      speakArabicText(TALBIYAH.arabic);

      if (talbiyahTimerRef.current) clearTimeout(talbiyahTimerRef.current);
      talbiyahTimerRef.current = setTimeout(() => {
        setIsTalbiyahPlaying(false);
        setMediaPlaybackState('none');
        stopBackgroundAudioKeepAlive();
      }, TALBIYAH.frequencies.length * 450 + 2000);
    } catch {
      // ignore audio error
    }
  };

  const handleCopyTalbiyah = () => {
    navigator.clipboard.writeText(
      `${TALBIYAH.arabic}\n${TALBIYAH.transliteration}\n${TALBIYAH.translation}`,
    );
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const completedCount = counterMode === 'tawaf' ? tawafCircuit : saiLap;
  const activeCircuit = Math.min(7, completedCount + 1);
  const allComplete = completedCount >= 7;

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="umrah" dark={dark} onToggleDark={handleToggleDark}>
        <main className="z-content-wrap py-4 sm:py-6 space-y-5">
          {/* Header (Mockup 16-umrah) */}
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
                Ḥajj and ‘Umrah
              </h1>
              <p className="mt-1.5 text-[14px] text-ink-2">
                Count your ṭawāf and sa‘ī and follow every rite
              </p>
            </div>

            <div className="inline-flex rounded-full border border-hairline bg-tile p-1 gap-1">
              <button
                type="button"
                onClick={() => setCounterMode('tawaf')}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold cursor-pointer ${
                  counterMode === 'tawaf' ? 'bg-cobalt text-white' : 'text-ink-2'
                }`}
              >
                Ṭawāf ({tawafCircuit}/7)
              </button>
              <button
                type="button"
                onClick={() => setCounterMode('sai')}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold cursor-pointer ${
                  counterMode === 'sai' ? 'bg-cobalt text-white' : 'text-ink-2'
                }`}
              >
                Sa‘ī ({saiLap}/7)
              </button>
            </div>
          </header>

          {/* Main 2-column grid matching Mockup 16-umrah */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Patterned Circuit Stage */}
            <section
              aria-label={counterMode === 'tawaf' ? 'Tawaf circuit counter' : 'Sai lap counter'}
              className="lg:col-span-7 rounded-[22px] border border-hairline z-pattern-glaze p-6 sm:p-8 flex flex-col items-center text-center space-y-6"
            >
              <div className="space-y-1">
                <h2 className="font-display text-[24px] sm:text-[28px] font-bold text-ink">
                  {counterMode === 'tawaf'
                    ? allComplete
                      ? 'Ṭawāf complete (7 of 7)'
                      : `Ṭawāf, circuit ${activeCircuit} of 7`
                    : allComplete
                      ? 'Sa‘ī complete (7 of 7)'
                      : `Sa‘ī, lap ${activeCircuit} of 7`}
                </h2>
                <p className="text-[13px] text-ink-2">
                  {counterMode === 'tawaf'
                    ? 'Begin each circuit at the Black Stone. Tap when you pass it.'
                    : 'Walk between aṣ-Ṣafā and al-Marwah. Tap at the end of each lap.'}
                </p>
              </div>

              {/* 7-Circuit Ring Around Ka'bah */}
              <div className="relative h-[270px] w-[270px] sm:h-[290px] sm:w-[290px] flex items-center justify-center">
                {Array.from({ length: 7 }, (_, i) => {
                  const num = i + 1;
                  const angleDeg = -90 + (i * 360) / 7;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const radius = 112;
                  const x = Math.cos(angleRad) * radius;
                  const y = Math.sin(angleRad) * radius;
                  const state =
                    num <= completedCount
                      ? 'prayed'
                      : num === activeCircuit && !allComplete
                        ? 'next'
                        : 'later';

                  return (
                    <div
                      key={num}
                      style={{ transform: `translate(${x}px, ${y}px)` }}
                      className="absolute flex items-center justify-center"
                    >
                      <KhatamStar state={state} size={36} />
                      <span
                        className={`pointer-events-none absolute text-[12px] font-bold tabular-nums ${
                          state === 'prayed'
                            ? 'text-white'
                            : state === 'next'
                              ? 'text-on-saffron'
                              : 'text-ink-2'
                        }`}
                      >
                        {num}
                      </span>
                    </div>
                  );
                })}

                {/* Center Ka'bah Icon / Safa-Marwah emblem */}
                {counterMode === 'tawaf' ? (
                  <div
                    aria-hidden="true"
                    className="h-[78px] w-[78px] rounded-[14px] bg-cobalt-deep border-b-[6px] border-saffron"
                  />
                ) : (
                  <div className="rounded-[14px] bg-cobalt-deep px-4 py-3 text-white text-center">
                    <div className="text-[11px] text-white/75">Ṣafā ↔ Marwah</div>
                    <div className="font-display text-[20px] font-bold tabular-nums">
                      {completedCount} / 7
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-sm">
                <button
                  type="button"
                  onClick={counterMode === 'tawaf' ? handleUndoTawaf : handleUndoSai}
                  disabled={completedCount === 0}
                  className="rounded-full border border-hairline bg-tile px-5 py-2.5 text-[14px] font-semibold text-ink hover:bg-tile-alt disabled:opacity-45 cursor-pointer"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={counterMode === 'tawaf' ? handleIncrementTawaf : handleIncrementSai}
                  className="flex-1 rounded-full bg-cobalt px-6 py-2.5 text-[14px] font-bold text-white hover:bg-cobalt-deep cursor-pointer"
                >
                  {allComplete
                    ? 'Start new 7 circuits'
                    : counterMode === 'tawaf'
                      ? `Circuit ${activeCircuit} done`
                      : `Lap ${activeCircuit} done`}
                </button>
              </div>
            </section>

            {/* Right: Rites of Umrah + Talbiyah */}
            <aside className="lg:col-span-5 space-y-4">
              <section className="z-tile p-5 space-y-2" aria-labelledby="rites-heading">
                <h2 id="rites-heading" className="font-display text-[19px] font-bold text-ink mb-2">
                  Rites of ‘Umrah
                </h2>
                <div className="divide-y divide-hairline">
                  {RITE_SUMMARY.map((rite, idx) => {
                    const step = PILGRIMAGE_STEPS.find((s) => s.id === rite.id) ?? PILGRIMAGE_STEPS[idx];
                    const isDone =
                      (rite.id === 'ihram' && tawafCircuit > 0) ||
                      (rite.id === 'tawaf' && tawafCircuit >= 7) ||
                      (rite.id === 'sai' && saiLap >= 7);
                    const isNow =
                      (rite.id === 'tawaf' && counterMode === 'tawaf' && tawafCircuit < 7) ||
                      (rite.id === 'sai' && counterMode === 'sai' && saiLap < 7);

                    return (
                      <button
                        key={rite.id}
                        type="button"
                        onClick={() => step && setSelectedStep(step)}
                        className="z-row w-full py-3 text-left hover:bg-tile-alt rounded-[10px] px-1.5 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <KhatamStar
                            state={isDone ? 'prayed' : isNow ? 'next' : 'later'}
                            size={16}
                            className="shrink-0"
                          />
                          <span className="text-[14px] font-medium text-ink truncate">
                            {rite.label}
                          </span>
                        </div>
                        <span className="text-[12px] font-semibold text-ink-3 shrink-0">
                          {isDone ? 'Done' : isNow ? 'Now' : 'Guide'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Talbiyah Saffron Card */}
              <section className="rounded-[22px] bg-saffron-soft border border-saffron/40 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[12px] font-semibold text-ink-2">Talbiyah</span>
                    <p className="mt-1 text-[13px] text-ink">
                      Here I am, O Allah, here I am.
                    </p>
                  </div>
                  <p dir="rtl" lang="ar" className="font-quran text-[24px] leading-snug text-ink text-right">
                    لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyTalbiyah}
                    className="text-[13px] font-bold text-cobalt hover:underline cursor-pointer"
                  >
                    {copiedText ? 'Talbiyah copied' : 'Copy the full talbiyah'}
                  </button>
                  <button
                    type="button"
                    onClick={() => (isTalbiyahPlaying ? stopTalbiyahAudio() : playTalbiyahAudio())}
                    className="rounded-full bg-cobalt px-3.5 py-1 text-[12px] font-bold text-white cursor-pointer"
                  >
                    {isTalbiyahPlaying ? 'Pause audio' : 'Listen'}
                  </button>
                </div>
              </section>
            </aside>
          </div>

          {/* Essential Duas & Complete Rites */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="z-tile p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[17px] font-bold text-ink">{TAWAF_DUA_YAMANI.title}</h2>
                <span className="text-[11px] text-ink-3">{TAWAF_DUA_YAMANI.reference}</span>
              </div>
              <p dir="rtl" lang="ar" className="font-quran text-[22px] leading-loose text-ink text-right">
                {TAWAF_DUA_YAMANI.arabic}
              </p>
              <p className="text-[12px] text-ink-2 italic">{TAWAF_DUA_YAMANI.transliteration}</p>
              <p className="text-[13px] text-ink">{TAWAF_DUA_YAMANI.translation}</p>
            </article>

            <article className="z-tile p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[17px] font-bold text-ink">{SAFA_MARWAH_DUA.title}</h2>
                <span className="text-[11px] text-ink-3">{SAFA_MARWAH_DUA.reference}</span>
              </div>
              <p dir="rtl" lang="ar" className="font-quran text-[20px] leading-loose text-ink text-right">
                {SAFA_MARWAH_DUA.arabic}
              </p>
              <p className="text-[13px] text-ink-2">{SAFA_MARWAH_DUA.translation}</p>
            </article>
          </div>

          {/* Step Details Dialog */}
          {selectedStep && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
              <div className="fixed inset-0" onClick={() => setSelectedStep(null)} />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="umrah-step-heading"
                className="relative z-10 w-full max-w-lg rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog space-y-4 max-h-[85dvh] overflow-y-auto"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-hairline">
                  <div>
                    <span className="z-eyebrow text-cobalt">{selectedStep.location}</span>
                    <h2 id="umrah-step-heading" className="font-display text-[20px] font-bold text-ink mt-1">
                      {selectedStep.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStep(null)}
                    className="rounded-full border border-hairline px-3 py-1 text-[12px] font-semibold text-ink cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <p className="text-[14px] text-ink-2 leading-relaxed">{selectedStep.desc}</p>

                {selectedStep.arabicText && (
                  <div className="rounded-[16px] bg-tile-alt border border-hairline p-4 space-y-2">
                    <p dir="rtl" lang="ar" className="font-quran text-[22px] leading-loose text-ink text-right">
                      {selectedStep.arabicText}
                    </p>
                    {selectedStep.transliteration && (
                      <p className="text-[12px] text-ink-2 italic">{selectedStep.transliteration}</p>
                    )}
                    {selectedStep.translation && (
                      <p className="text-[13px] text-ink">{selectedStep.translation}</p>
                    )}
                  </div>
                )}

                {selectedStep.ruleWarning && (
                  <div className="rounded-[14px] bg-saffron-soft border border-saffron/40 p-3.5 text-[13px] text-ink">
                    {selectedStep.ruleWarning}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}
