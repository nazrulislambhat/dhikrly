'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Check,
  Copy,
  Lightbulb,
  Pause,
  Play,
  Search,
  Volume2,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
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
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  const [selectedCategory, setSelectedCategory] = useState<EmotionCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Audio Playback State
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [voiceGender, setVoiceGenderState] = useState<VoiceGender>(() => getVoiceGender());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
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

  const stopAudio = () => {
    stopDuaAudioEngine();
    setActiveAudioId(null);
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

  const cardClass = 'pk-frame';

  return (
    <AppShell active="tadabbur" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>Daily Tadabbur &amp; Situation-Based Du‘ā Finder</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              What is your heart carrying today?
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ink-2 max-w-2xl leading-relaxed">
              Filter authentic prophetic supplications by your current emotional state or life moment.
              Listen to authentic Arabic recitation with male and female voice options.
            </p>
          </div>

          {/* Voice Gender Switcher */}
          <div className="flex items-center gap-1 border border-line bg-bg-raised p-1 self-start md:self-auto shrink-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 px-2 flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5 text-lapis" />
              <span>Voice</span>
            </span>
            <button
              type="button"
              onClick={() => handleVoiceChange('male')}
              className={`min-h-10 flex items-center gap-1 px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                voiceGender === 'male'
                  ? 'bg-lapis text-bg-raised'
                  : 'text-ink-2 hover:text-ink'
              }`}
              title="Male reciter voice"
            >
              <span>Male</span>
            </button>
            <button
              type="button"
              onClick={() => handleVoiceChange('female')}
              className={`min-h-10 flex items-center gap-1 px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                voiceGender === 'female'
                  ? 'bg-lapis text-bg-raised'
                  : 'text-ink-2 hover:text-ink'
              }`}
              title="Female voice option"
            >
              <span>Female</span>
            </button>
          </div>
        </header>

        {/* ── DAILY TADABBUR SPOTLIGHT BANNER ── */}
        <section className="mb-8 pk-frame pk-frame--raised p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="pk-badge pk-badge--lapis">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Today’s Contemplation (Tadabbur)</span>
              </span>
              <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
                “When you ask, ask Allah; when you seek help, seek help from Allah.”
              </h2>
              <p className="mt-1.5 text-xs text-ink-2 max-w-2xl leading-relaxed">
                Remember that no sadness lasts forever, and no trial is placed upon you except that
                the cure, ease, and divine compensation have already been authored.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const random =
                  SITUATIONAL_DUAS[Math.floor(Math.random() * SITUATIONAL_DUAS.length)];
                playDuaAudio(random);
              }}
              className="pk-btn pk-btn--primary shrink-0 self-start md:self-auto"
            >
              <Volume2 className="h-4 w-4" />
              <span>Listen to a Du‘ā</span>
            </button>
          </div>
        </section>

        {/* ── MOOD & SITUATION CHIPS ── */}
        <section className="mb-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3 block mb-2.5">
            Select Your State or Situation
          </span>
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center gap-1.5 min-w-max">
              {EMOTION_TAGS.map((tag) => {
                const isSelected = selectedCategory === tag.key;
                const count =
                  tag.key === 'all'
                    ? SITUATIONAL_DUAS.length
                    : SITUATIONAL_DUAS.filter((d) => d.category === tag.key).length;

                return (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() => setSelectedCategory(tag.key)}
                    className={`min-h-11 flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-carnelian bg-carnelian text-bg-raised'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span>{tag.label}</span>
                    <span className="font-mono text-[10px] opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── SEARCH INPUT ── */}
        <div className="mb-8 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by keywords, symptoms, or situation (e.g. debt, sadness, exam, headache, fear)…"
            className="pk-field__input w-full pl-10 pr-4 text-xs text-ink"
          />
        </div>

        {/* ── SITUATIONAL DU‘A CARDS ── */}
        <section className="space-y-4 mb-8">
          {filteredDuas.map((dua) => {
            const isPlaying = activeAudioId === dua.id;
            const isCopied = copiedId === dua.id;

            return (
              <div
                key={dua.id}
                className={`${cardClass} p-6 transition-colors ${
                  isPlaying ? 'border-lapis bg-bg-sunken' : ''
                }`}
              >
                {/* Top: Mood Badge & Action buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-line">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pk-badge pk-badge--carnelian">
                      <span>{dua.emotionLabel}</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                      {dua.hadithReference}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => playDuaAudio(dua)}
                      className={`pk-btn ${isPlaying ? 'pk-btn--primary' : 'pk-btn--outline'}`}
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5 fill-current" />
                          <span>Pause Audio</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Listen &amp; Recite</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(dua)}
                      className="min-h-11 min-w-11 grid place-items-center border border-line bg-bg-sunken text-ink-2 hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
                      title="Copy du‘ā"
                    >
                      {isCopied ? (
                        <Check className="h-4 w-4 text-malachite" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <h3 className="font-display text-xl font-semibold text-ink mb-1.5">
                  {dua.title}
                </h3>

                <p className="text-xs text-ink-2 mb-4 leading-relaxed">
                  Context: {dua.context}
                </p>

                {/* Arabic Text Block */}
                <div className="my-4 border border-line bg-bg-sunken p-5 space-y-3">
                  <div className="flex justify-center">
                    <VineDivider variant="card" />
                  </div>
                  <p
                    className="font-arabic text-2xl sm:text-3xl text-ink leading-loose text-right select-text"
                    dir="rtl"
                    lang="ar"
                  >
                    {dua.arabicText}
                  </p>
                  <p className="text-xs font-medium text-lapis text-left leading-relaxed">
                    {dua.transliteration}
                  </p>
                  <p className="font-display italic text-base text-ink-2 text-left leading-relaxed">
                    “{dua.translation}”
                  </p>
                </div>

                {/* Virtue & Action Tip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="border border-line bg-bg-sunken p-3.5">
                    <strong className="font-mono text-[10px] uppercase tracking-[0.12em] text-malachite block mb-1">
                      Promised Virtue
                    </strong>
                    <span className="text-ink-2">{dua.virtue}</span>
                  </div>

                  <div className="border border-line bg-bg-sunken p-3.5">
                    <strong className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1">
                      Sunnah Practical Tip
                    </strong>
                    <span className="text-ink-2">{dua.actionTip}</span>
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
