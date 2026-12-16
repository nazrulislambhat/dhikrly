'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { playCheck } from '@/lib/sounds';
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

type NameFilter = 'all' | 'learned' | 'favorites';

export default function NamesPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<NameFilter>('all');
  const [activeIndex, setActiveIndex] = useState(4); // Default 5th name (As-Salām) matching mockup
  const [detailName, setDetailName] = useState<DivineName | null>(null);
  const [dailyThreeMode, setDailyThreeMode] = useState(false);

  const [memorized, setMemorized] = useState<Record<number, boolean>>(
    () => load<Record<number, boolean>>(NAMES_MEMORIZED_KEY, {}),
  );
  const [favorites, setFavorites] = useState<Record<number, boolean>>(
    () => load<Record<number, boolean>>(NAMES_FAVORITES_KEY, {}),
  );

  const [playingNumber, setPlayingNumber] = useState<number | null>(null);
  const [isContinuousTour, setIsContinuousTour] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    return () => {
      if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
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

  const toggleMemorized = (num: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = { ...memorized, [num]: !memorized[num] };
    setMemorized(updated);
    save(NAMES_MEMORIZED_KEY, updated);
    if (updated[num]) playCheck();
  };

  const toggleFavorite = (num: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = { ...favorites, [num]: !favorites[num] };
    setFavorites(updated);
    save(NAMES_FAVORITES_KEY, updated);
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
      startBackgroundAudioKeepAlive();

      updateMediaMetadata({
        title: `${item.transliteration} (${item.meaning})`,
        artist: `${item.nameAr} · Asmāʾ Allāh al-Ḥusnā`,
        album: 'The 99 Names · Dhikrly',
        artwork: [
          { src: '/app-icons/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/app-icons/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      setMediaPlaybackState('playing');

      registerMediaActionHandlers({
        onPlay: () => playNameAudio(item, continuous),
        onPause: stopAudio,
        onStop: stopAudio,
      });

      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;
      item.frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.28);
        gain.gain.setValueAtTime(0, now + idx * 0.28);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.28 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.28);
        osc.stop(now + idx * 0.28 + 1.15);
      });

      speakArabicText(item.nameAr);

      const totalMs = item.frequencies.length * 300 + 1200;
      if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
      audioTimerRef.current = setTimeout(() => {
        if (continuous) {
          const nextItem = DIVINE_NAMES[item.number % DIVINE_NAMES.length];
          setActiveIndex(nextItem.number - 1);
          playNameAudio(nextItem, true);
        } else {
          setPlayingNumber(null);
          setMediaPlaybackState('none');
          stopBackgroundAudioKeepAlive();
        }
      }, totalMs);
    } catch {
      // ignore web audio errors
    }
  };

  const memorizedCount = Object.values(memorized).filter(Boolean).length;
  const favCount = Object.values(favorites).filter(Boolean).length;

  const filteredNames = useMemo(() => {
    const base = dailyThreeMode
      ? DIVINE_NAMES.filter((item) => !memorized[item.number]).slice(0, 3)
      : DIVINE_NAMES;

    return base.filter((item) => {
      if (filterMode === 'learned' && !memorized[item.number]) return false;
      if (filterMode === 'favorites' && !favorites[item.number]) return false;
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
  }, [dailyThreeMode, filterMode, memorized, favorites, searchQuery]);

  const currentStudyName =
    DIVINE_NAMES[Math.min(Math.max(activeIndex, 0), DIVINE_NAMES.length - 1)] ?? DIVINE_NAMES[0];

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="names" dark={dark} onToggleDark={handleToggleDark}>
        <main className="z-content-wrap py-4 sm:py-6 space-y-5">
          {/* Header */}
          <header>
            <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
              The 99 Names
            </h1>
            <p className="mt-1.5 text-[14px] text-ink-2">
              Learn the Names of Allah with meanings and recitation
            </p>
          </header>

          {/* Controls row (Mockup 12-names) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search a name or meaning"
                aria-label="Search a name or meaning"
                className="w-full sm:w-[240px] rounded-full border border-hairline bg-tile px-4 py-2 text-[13px] text-ink outline-none focus:border-cobalt"
              />
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`z-chip cursor-pointer ${
                  filterMode === 'all' ? 'bg-cobalt text-white border-cobalt' : ''
                }`}
              >
                All 99
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('learned')}
                className={`z-chip cursor-pointer ${
                  filterMode === 'learned' ? 'bg-cobalt text-white border-cobalt' : ''
                }`}
              >
                Learned {memorizedCount}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('favorites')}
                className={`z-chip cursor-pointer ${
                  filterMode === 'favorites' ? 'bg-cobalt text-white border-cobalt' : ''
                }`}
              >
                Favourites{favCount > 0 ? ` ${favCount}` : ''}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isContinuousTour) {
                    stopAudio();
                  } else {
                    playNameAudio(currentStudyName, true);
                  }
                }}
                className="rounded-full border-[1.5px] border-cobalt px-4 py-2 text-[13px] font-bold text-cobalt hover:bg-cobalt-soft cursor-pointer"
              >
                {isContinuousTour ? 'Pause audio' : 'Listen to all'}
              </button>
              <button
                type="button"
                onClick={() => setDailyThreeMode((v) => !v)}
                className={`rounded-full px-4 py-2 text-[13px] font-bold cursor-pointer ${
                  dailyThreeMode
                    ? 'bg-saffron text-on-saffron'
                    : 'bg-cobalt text-white hover:bg-cobalt-deep'
                }`}
              >
                {dailyThreeMode ? 'Show all names' : 'Learn 3 a day'}
              </button>
            </div>
          </div>

          {/* Mobile Single-Name Pattern Stage (Mockup 12-names phone) */}
          <section className="md:hidden space-y-4" aria-label="Single name study card">
            <div className="relative overflow-hidden rounded-[22px] z-pattern-cobalt p-6">
              <div className="mx-auto rounded-[18px] bg-cobalt-deep p-[7px]">
                <div className="rounded-[12px] bg-tile px-5 py-6 text-center space-y-2">
                  <div className="text-[12px] font-semibold text-ink-3 tabular-nums">
                    {currentStudyName.number} of 99
                  </div>
                  <p dir="rtl" lang="ar" className="font-quran text-[42px] leading-[1.45] text-ink">
                    {currentStudyName.nameAr}
                  </p>
                  <div className="font-display text-[20px] font-bold text-ink">
                    {currentStudyName.transliteration}
                  </div>
                  <div className="text-[13px] text-ink-2">{currentStudyName.meaning}</div>
                </div>
              </div>
            </div>

            <p className="text-[14px] text-ink-2 leading-relaxed">
              {currentStudyName.explanation} {currentStudyName.quranicReference}.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playNameAudio(currentStudyName)}
                className="flex-1 rounded-full border-[1.5px] border-cobalt py-2.5 text-[13px] font-bold text-cobalt cursor-pointer"
              >
                {playingNumber === currentStudyName.number ? 'Playing…' : 'Listen'}
              </button>
              <button
                type="button"
                onClick={() => toggleMemorized(currentStudyName.number)}
                className={`flex-1 rounded-full py-2.5 text-[13px] font-bold cursor-pointer ${
                  memorized[currentStudyName.number]
                    ? 'bg-cobalt-soft text-cobalt'
                    : 'bg-cobalt text-white'
                }`}
              >
                {memorized[currentStudyName.number] ? 'Learned' : 'Mark as learned'}
              </button>
            </div>

            <div className="flex items-center justify-between text-[13px]">
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i - 1 + 99) % 99)}
                className="font-semibold text-cobalt cursor-pointer"
              >
                ← Previous
              </button>
              <button
                type="button"
                onClick={() => setDetailName(currentStudyName)}
                className="font-semibold text-ink-2 cursor-pointer"
              >
                Reflection
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i + 1) % 99)}
                className="font-semibold text-cobalt cursor-pointer"
              >
                Next →
              </button>
            </div>
          </section>

          {/* 99 Names Grid (Desktop 6 columns, compact on mobile below study card) */}
          {filteredNames.length === 0 ? (
            <div className="z-tile p-8 text-center space-y-2">
              <KhatamStar state="later" size={24} className="mx-auto" />
              <p className="font-display text-[17px] font-bold text-ink">No matching names</p>
              <p className="text-[13px] text-ink-2">Try another spelling or switch back to All 99.</p>
            </div>
          ) : (
            <section
              aria-label="99 Names of Allah grid"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4"
            >
              {filteredNames.map((item) => {
                const isActive =
                  playingNumber === item.number || currentStudyName.number === item.number;
                const isLearned = Boolean(memorized[item.number]);
                const isFav = Boolean(favorites[item.number]);

                return (
                  <article
                    key={item.number}
                    onClick={() => {
                      setActiveIndex(item.number - 1);
                      setDetailName(item);
                    }}
                    className={`rounded-[22px] border p-4 text-center cursor-pointer transition-colors flex flex-col justify-between min-h-[156px] ${
                      isActive
                        ? 'bg-cobalt text-white border-cobalt'
                        : 'bg-tile text-ink border-hairline hover:bg-tile-alt'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className={isActive ? 'text-white/80' : 'text-ink-3'}>
                        {item.number}
                      </span>
                      <div className="flex items-center gap-1">
                        {isLearned && (
                          <KhatamStar state={isActive ? 'next' : 'prayed'} size={12} />
                        )}
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(item.number, e)}
                          aria-label={isFav ? `Remove ${item.transliteration} from favourites` : `Favourite ${item.transliteration}`}
                          className={`text-[12px] cursor-pointer px-1 ${
                            isFav
                              ? isActive
                                ? 'text-saffron font-bold'
                                : 'text-cobalt font-bold'
                              : isActive
                                ? 'text-white/50 hover:text-white'
                                : 'text-ink-3 hover:text-cobalt'
                          }`}
                        >
                          {isFav ? '★' : '☆'}
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      lang="ar"
                      className={`font-quran text-[30px] leading-[1.45] my-1 ${
                        isActive ? 'text-white' : 'text-ink'
                      }`}
                    >
                      {item.nameAr}
                    </p>

                    <div>
                      <h2
                        className={`font-display text-[14px] font-bold ${
                          isActive ? 'text-white' : 'text-ink'
                        }`}
                      >
                        {item.transliteration}
                      </h2>
                      <p
                        className={`mt-0.5 text-[11px] leading-snug ${
                          isActive ? 'text-white/85' : 'text-ink-3'
                        }`}
                      >
                        {item.meaning}
                      </p>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Contemplation & Audio Dialog */}
          {detailName && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
              <div className="fixed inset-0" onClick={() => setDetailName(null)} />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="name-detail-heading"
                className="relative z-10 w-full max-w-lg rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-hairline">
                  <span className="text-[12px] font-semibold text-ink-3">
                    {detailName.number} of 99 · {detailName.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDetailName(null)}
                    className="rounded-full border border-hairline px-3 py-1 text-[12px] font-semibold text-ink hover:bg-tile-alt cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="text-center space-y-1 py-2">
                  <p dir="rtl" lang="ar" className="font-quran text-[46px] leading-[1.4] text-ink">
                    {detailName.nameAr}
                  </p>
                  <h2 id="name-detail-heading" className="font-display text-[22px] font-bold text-ink">
                    {detailName.transliteration}
                  </h2>
                  <p className="text-[14px] font-semibold text-cobalt">{detailName.meaning}</p>
                </div>

                <div className="rounded-[16px] bg-tile-alt border border-hairline p-4 space-y-2 text-[13px] text-ink-2 leading-relaxed">
                  <p>{detailName.explanation}</p>
                  <p className="pt-2 border-t border-hairline text-ink">
                    {detailName.reflection}
                  </p>
                  <p className="text-[12px] font-semibold text-ink-3">
                    Source: {detailName.quranicReference}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => playNameAudio(detailName)}
                    className="rounded-full bg-cobalt px-4 py-2 text-[13px] font-bold text-white hover:bg-cobalt-deep cursor-pointer"
                  >
                    {playingNumber === detailName.number ? 'Playing…' : 'Listen'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(detailName.number)}
                      className="rounded-full border border-hairline bg-tile-alt px-3.5 py-2 text-[13px] font-semibold text-ink cursor-pointer"
                    >
                      {favorites[detailName.number] ? 'Favourited' : 'Favourite'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMemorized(detailName.number)}
                      className={`rounded-full px-4 py-2 text-[13px] font-bold cursor-pointer ${
                        memorized[detailName.number]
                          ? 'bg-cobalt-soft text-cobalt'
                          : 'border-[1.5px] border-cobalt text-cobalt'
                      }`}
                    >
                      {memorized[detailName.number] ? 'Learned' : 'Mark as learned'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}
