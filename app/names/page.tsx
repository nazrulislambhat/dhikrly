'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Volume2,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { playCheck, playComplete } from '@/lib/sounds';
import {
  DIVINE_NAMES,
  NAMES_MEMORIZED_KEY,
  NAMES_FAVORITES_KEY,
  type DivineName,
} from '@/lib/namesData';
import {
  updateMediaMetadata,
  setMediaPlaybackState,
  startBackgroundAudioKeepAlive,
  stopBackgroundAudioKeepAlive,
  registerMediaActionHandlers,
} from '@/lib/mediaSession';
import { speakArabicText } from '@/lib/duaAudio';

export default function NamesPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedName, setSelectedName] = useState<DivineName | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'flashcard'>('grid');

  // Flashcard state
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Memorization and Favorites state
  const [memorized, setMemorized] = useState<Record<number, boolean>>({});
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});

  // Audio Playback state
  const [playingNumber, setPlayingNumber] = useState<number | null>(null);
  const [isContinuousTour, setIsContinuousTour] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark]);

  useEffect(() => {
    queueMicrotask(() => {
      setMemorized(load<Record<number, boolean>>(NAMES_MEMORIZED_KEY, {}));
      setFavorites(load<Record<number, boolean>>(NAMES_FAVORITES_KEY, {}));
    });
  }, []);

  const toggleMemorized = (num: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = { ...memorized, [num]: !memorized[num] };
    setMemorized(updated);
    save(NAMES_MEMORIZED_KEY, updated);

    if (updated[num]) {
      playCheck();
    }
  };

  const toggleFavorite = (num: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = { ...favorites, [num]: !favorites[num] };
    setFavorites(updated);
    save(NAMES_FAVORITES_KEY, updated);
  };

  const playNameAudio = (item: DivineName, continuous = false) => {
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

      setPlayingNumber(item.number);
      setIsContinuousTour(continuous);

      // Start background keepalive
      startBackgroundAudioKeepAlive();

      // Configure MediaSession for lockscreen
      updateMediaMetadata({
        title: `${item.transliteration} (${item.meaning})`,
        artist: `${item.nameAr} · Asmā' Allāh al-Ḥusnā`,
        album: '99 Names of Allah · Dhikrly',
        artwork: [
          { src: '/assets/app-icons/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/assets/app-icons/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      setMediaPlaybackState('playing');

      registerMediaActionHandlers({
        onPlay: () => playNameAudio(item, continuous),
        onPause: stopAudio,
        onStop: stopAudio,
      });

      // Procedural sacred melody
      const freqs = item.frequencies;
      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.28);

        gain.gain.setValueAtTime(0, now + idx * 0.28);
        gain.gain.linearRampToValueAtTime(0.25, now + idx * 0.28 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.28);
        osc.stop(now + idx * 0.28 + 1.25);
      });

      // Also speak the Arabic name with configured voice (male baritone default)
      speakArabicText(item.nameAr);

      const totalDurationMs = freqs.length * 300 + 1200;

      if (audioTimerRef.current) clearTimeout(audioTimerRef.current);

      audioTimerRef.current = setTimeout(() => {
        if (continuous) {
          const nextIndex = item.number % DIVINE_NAMES.length;
          playNameAudio(DIVINE_NAMES[nextIndex], true);
        } else {
          setPlayingNumber(null);
          setMediaPlaybackState('none');
          stopBackgroundAudioKeepAlive();
        }
      }, totalDurationMs);
    } catch {
      // Audio fallback
    }
  };

  const stopAudio = () => {
    if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingNumber(null);
    setIsContinuousTour(false);
    setMediaPlaybackState('none');
    stopBackgroundAudioKeepAlive();
  };

  const filteredNames = useMemo(() => {
    return DIVINE_NAMES.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.nameAr.includes(searchQuery) ||
        String(item.number) === q
      );
    });
  }, [selectedCategory, searchQuery]);

  const memorizedCount = Object.values(memorized).filter(Boolean).length;
  const progressPct = Math.round((memorizedCount / 99) * 100);

  const cardClass = 'pk-frame';

  return (
    <AppShell active="names" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>The 99 Beautiful Names · أَسْمَاءُ اللَّهِ الحُسْنَى</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl text-ink">
              Asmā&apos; Allāh al-Ḥusnā
            </h1>
            <p className="mt-1 text-sm text-ink-2 max-w-2xl">
              Immerse your heart in the attributes of the Divine. Explore reflections, listen to pronunciation,
              and track your memorization of all 99 Names.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                if (isContinuousTour) {
                  stopAudio();
                } else {
                  playNameAudio(DIVINE_NAMES[0], true);
                }
              }}
              className={`pk-btn ${isContinuousTour ? 'pk-btn--primary' : 'pk-btn--outline'}`}
            >
              {isContinuousTour ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pause 99 Names Tour</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Audio Tour (All 99)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'grid' ? 'flashcard' : 'grid')}
              className="pk-btn pk-btn--outline"
            >
              <Layers className="h-4 w-4 text-lapis" />
              <span>{viewMode === 'grid' ? 'Flashcard Mode' : 'Grid View'}</span>
            </button>
          </div>
        </header>

        {/* ── MEMORIZATION PROGRESS CARD ── */}
        <section className={`${cardClass} mb-6 p-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Hifdh Memorization Tracker
                </h2>
                <span className="pk-badge pk-badge--malachite">
                  {memorizedCount} of 99 ({progressPct}%)
                </span>
              </div>
              <p className="text-xs text-ink-2 mt-0.5">
                “To Allah belong ninety-nine names; whoever preserves them will enter Paradise.” (Sahih al-Bukhari 2736)
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setMemorized({});
                save(NAMES_MEMORIZED_KEY, {});
              }}
              className="pk-btn pk-btn--outline self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Hifdh</span>
            </button>
          </div>

          <div className="h-2 w-full bg-bg-sunken border border-line overflow-hidden">
            <div
              className="h-full bg-malachite transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>

        {/* ── SEARCH & ATTRIBUTE CATEGORIES ── */}
        <div className="mb-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by number, Arabic, transliteration, or meaning (e.g. Ar-Rahman, 1, King)..."
              className="pk-field__input w-full pl-10 pr-4 text-xs text-ink"
            />
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 min-w-max">
              {['All', 'Mercy', 'Majesty', 'Knowledge', 'Power', 'Creation', 'Forgiveness'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-11 border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'border-carnelian bg-carnelian text-bg-raised'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        {/* ── FLASHCARD MODE ── */}
        {viewMode === 'flashcard' && (
          <div className="mb-8 flex flex-col items-center">
            {filteredNames.length > 0 ? (
              <div className="w-full max-w-md">
                <div
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="cursor-pointer min-h-[22rem] pk-frame pk-frame--raised p-8 text-center flex flex-col items-center justify-between transition-colors"
                >
                  <div className="w-full flex items-center justify-between text-xs text-ink-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
                      Name #{filteredNames[flashcardIndex].number} of 99
                    </span>
                    <span className="pk-badge pk-badge--lapis">
                      {filteredNames[flashcardIndex].category}
                    </span>
                  </div>

                  {!isFlipped ? (
                    <div className="my-auto space-y-4">
                      <div className="flex justify-center">
                        <VineDivider variant="card" />
                      </div>
                      <p
                        className="font-arabic text-5xl sm:text-6xl text-lapis"
                        dir="rtl"
                        lang="ar"
                      >
                        {filteredNames[flashcardIndex].nameAr}
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-ink">
                        {filteredNames[flashcardIndex].transliteration}
                      </h3>
                      <p className="text-xs text-ink-3 italic">
                        Tap anywhere on card to reveal meaning &amp; contemplation
                      </p>
                    </div>
                  ) : (
                    <div className="my-auto space-y-3">
                      <h4 className="font-display text-2xl font-semibold text-ink">
                        “{filteredNames[flashcardIndex].meaning}”
                      </h4>
                      <p className="text-xs text-ink-2 leading-relaxed">
                        {filteredNames[flashcardIndex].explanation}
                      </p>
                      <div className="border border-line bg-bg-sunken p-3 text-xs text-left">
                        <strong className="block font-mono text-[10px] uppercase tracking-[0.12em] text-lapis mb-1">
                          Tadabbur (Reflection)
                        </strong>
                        <span className="text-ink-2">{filteredNames[flashcardIndex].reflection}</span>
                      </div>
                    </div>
                  )}

                  <div className="w-full flex items-center justify-between pt-4 border-t border-line">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playNameAudio(filteredNames[flashcardIndex]);
                      }}
                      className="min-h-11 min-w-11 grid place-items-center border border-line bg-bg-sunken text-lapis hover:border-line-strong cursor-pointer"
                      aria-label="Listen"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) =>
                        toggleMemorized(filteredNames[flashcardIndex].number, e)
                      }
                      className={`pk-btn ${
                        memorized[filteredNames[flashcardIndex].number]
                          ? 'border-malachite bg-malachite text-bg-raised'
                          : 'pk-btn--outline'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>
                        {memorized[filteredNames[flashcardIndex].number]
                          ? 'Memorized'
                          : 'Mark Memorized'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Flashcard Next/Prev Navigation */}
                <div className="mt-4 flex items-center justify-between w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setFlashcardIndex((prev) =>
                        prev > 0 ? prev - 1 : filteredNames.length - 1,
                      );
                    }}
                    className="pk-btn pk-btn--outline"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  <span className="font-mono text-xs text-ink-2">
                    {flashcardIndex + 1} / {filteredNames.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setFlashcardIndex((prev) =>
                        prev < filteredNames.length - 1 ? prev + 1 : 0,
                      );
                    }}
                    className="pk-btn pk-btn--outline"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-2">No divine names found.</p>
            )}
          </div>
        )}

        {/* ── GRID VIEW (99 NAMES CARDS) ── */}
        {viewMode === 'grid' && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            {filteredNames.map((item) => {
              const isMemorized = Boolean(memorized[item.number]);
              const isFav = Boolean(favorites[item.number]);
              const isThisPlaying = playingNumber === item.number;

              return (
                <div
                  key={item.number}
                  onClick={() => setSelectedName(item)}
                  className={`${cardClass} p-5 cursor-pointer transition-colors hover:border-line-strong ${
                    isMemorized ? 'border-malachite bg-bg-sunken' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex h-7 w-7 items-center justify-center border border-line bg-bg-sunken font-mono text-[11px] font-medium text-ink">
                      {item.number}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(item.number, e)}
                        className="min-h-9 min-w-9 grid place-items-center text-ink-3 hover:text-carnelian cursor-pointer"
                        title="Favorite"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isFav ? 'text-carnelian fill-carnelian' : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleMemorized(item.number, e)}
                        className={`min-h-9 min-w-9 grid place-items-center transition-colors cursor-pointer ${
                          isMemorized
                            ? 'text-malachite'
                            : 'text-ink-3 hover:text-malachite'
                        }`}
                        title={isMemorized ? 'Memorized' : 'Mark as memorized'}
                      >
                        <CheckCircle2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <div className="my-3 text-center">
                    <p
                      className="font-arabic text-3xl text-lapis"
                      dir="rtl"
                      lang="ar"
                    >
                      {item.nameAr}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                      {item.transliteration}
                    </h3>
                    <p className="font-display italic text-sm text-ink-2">
                      “{item.meaning}”
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                    <span className="pk-badge">
                      {item.category}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isThisPlaying) {
                          stopAudio();
                        } else {
                          playNameAudio(item);
                        }
                      }}
                      className={`inline-flex min-h-9 items-center gap-1 px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                        isThisPlaying
                          ? 'border-lapis bg-lapis text-bg-raised'
                          : 'border-line bg-bg-sunken text-lapis hover:border-line-strong'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{isThisPlaying ? 'Playing' : 'Listen'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ── DETAILS & CONTEMPLATION (TADABBUR) MODAL ── */}
        {selectedName && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="fixed inset-0" onClick={() => setSelectedName(null)} />
            <div className="relative z-10 w-full max-w-lg pk-frame pk-frame--raised shadow-overlay p-6">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                  Name #{selectedName.number} of 99 · {selectedName.category}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedName(null)}
                  className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
                  aria-label="Close"
                >
                  <CloseOutlineIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="my-5 text-center">
                <div className="flex justify-center mb-3">
                  <VineDivider variant="card" />
                </div>
                <p
                  className="font-arabic text-5xl text-lapis mb-2"
                  dir="rtl"
                  lang="ar"
                >
                  {selectedName.nameAr}
                </p>
                <h3 className="font-display text-2xl font-semibold text-ink">
                  {selectedName.transliteration}
                </h3>
                <p className="font-display italic text-base text-ink-2 mt-1">
                  “{selectedName.meaning}”
                </p>
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <div className="border border-line bg-bg-sunken p-4">
                  <strong className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 mb-1">
                    Meaning &amp; Explanation
                  </strong>
                  <p className="text-ink-2">{selectedName.explanation}</p>
                </div>

                <div className="border border-line bg-bg-sunken p-4">
                  <strong className="block font-mono text-[10px] uppercase tracking-[0.12em] text-lapis mb-1">
                    Contemplation &amp; Reflection
                  </strong>
                  <p className="text-ink-2">{selectedName.reflection}</p>
                  <span className="block mt-2 font-mono text-[10px] text-ink-3">
                    Qur&apos;anic Occurrence: {selectedName.quranicReference}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-line flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => playNameAudio(selectedName)}
                  className="pk-btn pk-btn--primary"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Pronounce &amp; Listen</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleMemorized(selectedName.number)}
                  className={`pk-btn ${
                    memorized[selectedName.number]
                      ? 'border-malachite bg-malachite text-bg-raised'
                      : 'pk-btn--outline'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {memorized[selectedName.number] ? 'Memorized' : 'Mark Memorized'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
