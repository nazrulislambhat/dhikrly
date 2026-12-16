'use client';

import { useState, useEffect, useMemo } from 'react';
import { Copy, Pause, Play, Search, Volume2 } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { playCheck } from '@/lib/sounds';
import {
  SITUATIONAL_DUAS,
  EMOTION_TAGS,
  type SituationalDua,
  type EmotionCategory,
} from '@/lib/situationsData';
import {
  playDuaAudio as playDuaAudioEngine,
  stopDuaAudio as stopDuaAudioEngine,
  getVoiceGender,
  setVoiceGender,
  type VoiceGender,
} from '@/lib/duaAudio';

export default function TadabburPage() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark
      : false,
  );

  const [selectedCategory, setSelectedCategory] = useState<EmotionCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [voiceGender, setVoiceGenderState] = useState<VoiceGender>(() => getVoiceGender());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const handleGenderChange = (e: Event) => {
      const customEvent = e as CustomEvent<VoiceGender>;
      if (customEvent.detail) {
        setVoiceGenderState(customEvent.detail);
      }
    };
    window.addEventListener('dhikrly_voice_gender_changed', handleGenderChange);
    return () => {
      window.removeEventListener('dhikrly_voice_gender_changed', handleGenderChange);
      stopDuaAudioEngine();
    };
  }, []);

  const handleVoiceChange = (gender: VoiceGender) => {
    setVoiceGender(gender);
    setVoiceGenderState(gender);
    playCheck();
  };

  const handleCopy = (dua: SituationalDua) => {
    const text = `${dua.title}\n\n${dua.arabicText}\n\n${dua.transliteration}\n\n“${dua.translation}”\n\nVirtue: ${dua.virtue}\nSource: ${dua.hadithReference}`;
    navigator.clipboard.writeText(text);
    setCopiedId(dua.id);
    playCheck();
    setTimeout(() => setCopiedId(null), 2000);
  };

  const stopAudio = () => {
    stopDuaAudioEngine();
    setActiveAudioId(null);
  };

  const playDuaAudio = (dua: SituationalDua) => {
    if (activeAudioId === dua.id) {
      stopAudio();
      return;
    }

    setActiveAudioId(dua.id);
    playDuaAudioEngine(dua, {
      gender: voiceGender,
      onStart: () => setActiveAudioId(dua.id),
      onEnd: () => setActiveAudioId(null),
    }).catch(() => {
      setActiveAudioId(null);
    });
  };

  const filteredDuas = useMemo(() => {
    return SITUATIONAL_DUAS.filter((dua) => {
      if (selectedCategory !== 'all' && dua.category !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        dua.title.toLowerCase().includes(q) ||
        dua.emotionLabel.toLowerCase().includes(q) ||
        dua.translation.toLowerCase().includes(q) ||
        dua.transliteration.toLowerCase().includes(q) ||
        dua.context.toLowerCase().includes(q) ||
        dua.arabicText.includes(searchQuery)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <AppShell active="tadabbur" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-1.5rem),72rem)] px-1 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Tadabbur
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              Du‘ā’ and verses for how you feel
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-[14px] border border-hairline bg-tile p-1 self-start md:self-auto shrink-0">
            <span className="text-xs text-ink-3 px-2 font-medium flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
              <span>Voice</span>
            </span>
            <button
              type="button"
              onClick={() => handleVoiceChange('male')}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                voiceGender === 'male' ? 'bg-cobalt text-white' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Male
            </button>
            <button
              type="button"
              onClick={() => handleVoiceChange('female')}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                voiceGender === 'female' ? 'bg-cobalt text-white' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Female
            </button>
          </div>
        </header>

        {/* Patterned Feeling Picker Card (matching 07-tadabbur mockup) */}
        <section className="rounded-[22px] z-pattern-glaze border border-hairline p-6 sm:p-8 mb-6 text-center">
          <div className="z-tile mx-auto max-w-3xl p-5 sm:p-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              What is your heart carrying today?
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-2">
              Choose a feeling and we’ll show authentic du‘ā’ and verses with their sources.
            </p>

            {/* Mood Chips */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {EMOTION_TAGS.map((tag) => {
                const isSelected = selectedCategory === tag.key;
                return (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() => setSelectedCategory(tag.key)}
                    className={`z-chip ${isSelected ? 'is-active' : ''}`}
                  >
                    <span>{tag.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 relative max-w-xl mx-auto">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by need or feeling…"
                className="w-full rounded-[14px] border border-hairline bg-page pl-10 pr-4 py-2.5 text-xs sm:text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
              />
            </div>
          </div>
        </section>

        {/* Results Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          {filteredDuas.map((dua) => {
            const isPlaying = activeAudioId === dua.id;
            const isCopied = copiedId === dua.id;

            return (
              <div
                key={dua.id}
                className={`z-tile p-5 sm:p-6 flex flex-col justify-between transition-colors ${
                  isPlaying ? 'border-cobalt' : ''
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 font-medium text-cobalt">
                        {dua.emotionLabel}
                      </span>
                      <span className="text-ink-3">{dua.hadithReference}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => playDuaAudio(dua)}
                        className={`z-pill h-8 px-3 text-xs ${
                          isPlaying ? 'z-pill-primary' : 'z-pill-ghost'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-3 w-3 fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 fill-current" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(dua)}
                        className="grid h-8 w-8 place-items-center rounded-[10px] border border-hairline bg-page text-ink-2 hover:text-cobalt cursor-pointer"
                        title="Copy du‘ā’"
                        aria-label="Copy du‘ā’"
                      >
                        {isCopied ? <KhatamStar state="qibla" size={14} /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-ink">
                    {dua.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-3 italic">{dua.context}</p>

                  {/* Amiri Script */}
                  <div className="my-4 rounded-[16px] bg-page border border-hairline p-4 sm:p-5">
                    <p
                      className="font-quran text-2xl sm:text-[26px] text-ink leading-[2.2] text-right select-text"
                      dir="rtl"
                      lang="ar"
                    >
                      {dua.arabicText}
                    </p>
                  </div>

                  <p className="text-xs italic text-cobalt leading-relaxed">
                    {dua.transliteration}
                  </p>
                  <p className="mt-2 text-sm text-ink leading-relaxed">
                    {dua.translation}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-[12px] bg-page border border-hairline p-3">
                    <strong className="block font-semibold text-cobalt mb-0.5">Virtue</strong>
                    <span className="text-ink-2 leading-relaxed">{dua.virtue}</span>
                  </div>
                  <div className="rounded-[12px] bg-page border border-hairline p-3">
                    <strong className="block font-semibold text-ink mb-0.5">Practice</strong>
                    <span className="text-ink-2 leading-relaxed">{dua.actionTip}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
