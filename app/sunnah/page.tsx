'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { KhatamStar, ZelligeDiamond } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { playCheck } from '@/lib/sounds';
import {
  SUNNAH_ITEMS,
  SUNNAH_CATEGORIES,
  SUNNAH_STORAGE_KEY,
  SUNNAH_NOTIF_SETTINGS_KEY,
  DEFAULT_SUNNAH_NOTIFS,
  type SunnahItem,
  type SunnahCategory,
  type SunnahNotificationSettings,
} from '@/lib/sunnahData';
import { sunnahAudioEngine } from '@/lib/sunnahAudio';
import { fireNotification } from '@/components/NotificationSettings';

const CHECKLIST_OVERRIDES: Array<{ id: string; label: string }> = [
  { id: 'miswak-sunnah', label: 'Miswāk before ṣalāh' },
  { id: 'fajr-rawatib', label: 'Two rak‘ah before Fajr' },
  { id: 'sayyidul-istighfar', label: 'Morning adhkār' },
  { id: 'duha-prayer', label: 'Ḍuḥā prayer' },
  { id: 'dhuhr-rawatib', label: 'Four before & two after Dhuhr' },
  { id: 'drinking-water-sunnah', label: 'Seated water in three breaths' },
  { id: 'ayatul-kursi-fard', label: 'Āyat al-Kursī after each prayer' },
  { id: 'maghrib-rawatib', label: 'Two rak‘ah after Maghrib' },
  { id: 'isha-rawatib', label: 'Two rak‘ah after ‘Ishāʾ' },
  { id: 'sleep-sunnahs', label: 'Wuḍūʾ & 3 Quls before sleep' },
  { id: 'surah-mulk-night', label: 'Sūrah al-Mulk before sleep' },
  { id: 'tahajjud-vigil', label: 'Tahajjud night prayer' },
  { id: 'friday-kahf', label: 'Sūrah al-Kahf on Jumu‘ah' },
  { id: 'friday-salawat', label: 'Abundant ṣalawāt on Jumu‘ah' },
  { id: 'monday-thursday-fasting', label: 'Monday & Thursday sunnah fast' },
  { id: 'white-days-fasting', label: 'White days fast (13, 14, 15)' },
];

function getHijriDayMonth(date: Date): { day: number; month: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
    }).formatToParts(date);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 0);
    const month = parts.find((p) => p.type === 'month')?.value ?? 'Hijri';
    return { day, month };
  } catch {
    return { day: 0, month: 'Hijri' };
  }
}

export default function SunnahPage() {
  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [completed, setCompleted] = useState<Record<string, boolean>>(
    () => load<Record<string, boolean>>(`${SUNNAH_STORAGE_KEY}${new Date().toISOString().slice(0, 10)}`, {}),
  );

  const [activeCategory, setActiveCategory] = useState<SunnahCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<SunnahItem | null>(SUNNAH_ITEMS[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSunnah, setCurrentSunnah] = useState<SunnahItem>(SUNNAH_ITEMS[0]);
  const [volume, setVolume] = useState(0.8);
  const [notifSettings, setNotifSettings] = useState<SunnahNotificationSettings>(() =>
    load<SunnahNotificationSettings>(SUNNAH_NOTIF_SETTINGS_KEY, DEFAULT_SUNNAH_NOTIFS),
  );
  const [showTools, setShowTools] = useState(false);
  const [notificationTestSent, setNotificationTestSent] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    sunnahAudioEngine.setOnStateChange((playing, item) => {
      setIsPlaying(playing);
      if (item) setCurrentSunnah(item);
    });
    return () => {
      sunnahAudioEngine.stop();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      const analyser = sunnahAudioEngine.getAnalyser();
      const data = new Uint8Array(analyser ? analyser.frequencyBinCount : 32);
      if (analyser) {
        analyser.getByteFrequencyData(data);
      }
      const bars = 28;
      const barWidth = width / bars;
      ctx.fillStyle = dark ? '#9EB6FF' : '#24468E';
      for (let i = 0; i < bars; i++) {
        const val = data[i % data.length] ?? 0;
        const barH = isPlaying ? Math.max(4, (val / 255) * height) : 4;
        ctx.fillRect(i * barWidth + 1, (height - barH) / 2, Math.max(2, barWidth - 3), barH);
      }
      animFrameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, dark]);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const handleToggleCompleted = (id: string) => {
    const next = { ...completed, [id]: !completed[id] };
    setCompleted(next);
    save(`${SUNNAH_STORAGE_KEY}${todayKey}`, next);
    if (next[id]) playCheck();
  };

  const handlePlaySunnah = (item: SunnahItem) => {
    if (isPlaying && currentSunnah.id === item.id) {
      sunnahAudioEngine.pause();
    } else {
      setCurrentSunnah(item);
      sunnahAudioEngine.playSunnah(item);
    }
  };

  const handleCopy = (item: SunnahItem) => {
    const text = `${item.title} (${item.titleAr})\n\n${item.arabicText || ''}\n\n${
      item.transliteration || ''
    }\n\n${item.translation || item.desc}\n\nVirtue: ${item.virtue}\nReference: ${item.reference}`;
    navigator.clipboard.writeText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveNotifSettings = (next: SunnahNotificationSettings) => {
    setNotifSettings(next);
    save(SUNNAH_NOTIF_SETTINGS_KEY, next);
  };

  const handleTestNotification = async () => {
    setNotificationTestSent(true);
    playCheck();
    await fireNotification(`Sunnah reminder: ${currentSunnah.title}`, {
      body: currentSunnah.virtue,
    });
    setTimeout(() => setNotificationTestSent(false), 3000);
  };

  const doneCount = CHECKLIST_OVERRIDES.filter((c) => completed[c.id]).length;

  const { upcomingDays, whiteMonthName, daysUntilFriday } = useMemo(() => {
    const now = new Date();
    const list: Array<{
      key: string;
      dow: string;
      num: number;
      isMonThu: boolean;
      isWhite: boolean;
    }> = [];
    let monthName = 'Hijri';
    for (let i = 0; i < 10; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const dayOfWeek = d.getDay();
      const isMonThu = dayOfWeek === 1 || dayOfWeek === 4;
      const hijri = getHijriDayMonth(d);
      const isWhite = hijri.day >= 13 && hijri.day <= 15;
      if (isWhite && hijri.month) monthName = hijri.month;
      list.push({
        key: d.toISOString().slice(0, 10),
        dow: d.toLocaleDateString('en-US', { weekday: 'short' }),
        num: d.getDate(),
        isMonThu,
        isWhite,
      });
    }
    const dow = now.getDay();
    const daysToFri = (5 - dow + 7) % 7;
    return {
      upcomingDays: list,
      whiteMonthName: monthName,
      daysUntilFriday: daysToFri,
    };
  }, []);

  const filteredItems = useMemo(() => {
    return SUNNAH_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.reference.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const checklistRows = CHECKLIST_OVERRIDES.map((row) => ({
    ...row,
    item: SUNNAH_ITEMS.find((s) => s.id === row.id) ?? SUNNAH_ITEMS[0],
  }));

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="sunnah" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-5">
          {/* Header (Mockup 10-sunnah) */}
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
                Sunnah
              </h1>
              <p className="mt-1.5 text-[14px] text-ink-2">
                Small acts of the Prophet ﷺ through the day
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTools((v) => !v)}
              className="rounded-full border border-hairline bg-tile px-4 py-2 text-[13px] font-semibold text-ink hover:bg-cobalt-soft cursor-pointer"
            >
              {showTools ? 'Hide audio & reminders' : 'Audio & reminders'}
            </button>
          </header>

          {/* Main 2-column grid matching Mockup 10-sunnah */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Daily sunnah tile list */}
            <section className="lg:col-span-8 space-y-3" aria-labelledby="daily-sunnah-heading">
              <div className="flex flex-wrap items-center gap-3">
                <h2 id="daily-sunnah-heading" className="font-display text-[20px] font-bold text-ink">
                  Daily sunnah
                </h2>
                <span className="rounded-full bg-cobalt px-3 py-1 text-[12px] font-bold text-white tabular-nums">
                  {doneCount} of {CHECKLIST_OVERRIDES.length} today
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {checklistRows.map(({ id, label, item }) => {
                  const done = Boolean(completed[id]);
                  const isFocused = selectedItem?.id === item.id;
                  return (
                    <div
                      key={id}
                      className={`rounded-[18px] border px-4 py-3.5 flex items-center justify-between gap-2 transition-colors ${
                        done
                          ? 'bg-cobalt-soft border-cobalt/35'
                          : 'bg-tile border-hairline hover:bg-tile-alt'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleCompleted(id)}
                        className="flex flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
                        aria-pressed={done}
                      >
                        <KhatamStar state={done ? 'prayed' : 'later'} size={18} className="shrink-0" />
                        <span className="text-[14px] font-medium text-ink truncate">{label}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        aria-label={`Read source for ${label}`}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold shrink-0 cursor-pointer ${
                          isFocused
                            ? 'bg-cobalt text-white'
                            : 'text-ink-3 hover:text-cobalt'
                        }`}
                      >
                        Source
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right: Sunnah fasts calendar & Jumu'ah card */}
            <aside className="lg:col-span-4 space-y-4">
              <section className="z-tile p-5 space-y-4" aria-labelledby="sunnah-fasts-heading">
                <div>
                  <h2 id="sunnah-fasts-heading" className="font-display text-[19px] font-bold text-ink">
                    Sunnah fasts
                  </h2>
                  <p className="text-[13px] text-ink-2 mt-0.5">
                    Mondays, Thursdays and the white days
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {upcomingDays.map((d) => {
                    const cls = d.isWhite
                      ? 'bg-mint text-white'
                      : d.isMonThu
                        ? 'bg-saffron text-on-saffron'
                        : 'bg-tile-alt text-ink';
                    return (
                      <div
                        key={d.key}
                        className={`rounded-[12px] py-2 px-1 text-center ${cls}`}
                      >
                        <div className={`text-[11px] font-semibold ${d.isWhite ? 'text-white/95' : ''}`}>
                          {d.dow}
                        </div>
                        <div className="font-display text-[20px] font-bold leading-tight tabular-nums mt-0.5">
                          {d.num}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline text-[12px] text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    <ZelligeDiamond tone="saffron" size={10} />
                    <span>Monday or Thursday</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ZelligeDiamond tone="mint" size={10} />
                    <span>White days, 13–15 {whiteMonthName}</span>
                  </span>
                </div>
              </section>

              <section className="rounded-[22px] bg-saffron-soft border border-saffron/40 p-5 space-y-1.5">
                <h2 className="font-display text-[19px] font-bold text-ink">
                  {daysUntilFriday === 0
                    ? 'Jumu‘ah today'
                    : daysUntilFriday === 1
                      ? 'Jumu‘ah tomorrow'
                      : `Jumu‘ah in ${daysUntilFriday} days`}
                </h2>
                <p className="text-[13px] text-ink-2 leading-relaxed">
                  Ghusl, early to the masjid, Al-Kahf, and many ṣalawāt.
                </p>
              </section>

              {selectedItem && (
                <section className="z-tile p-5 space-y-3" aria-label="Selected sunnah details">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="z-eyebrow text-cobalt">{selectedItem.reference}</span>
                      <h3 className="font-display text-[17px] font-bold text-ink mt-1">
                        {selectedItem.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlaySunnah(selectedItem)}
                      className="rounded-full bg-cobalt px-3.5 py-1.5 text-[12px] font-bold text-white cursor-pointer shrink-0"
                    >
                      {isPlaying && currentSunnah.id === selectedItem.id ? 'Pause' : 'Listen'}
                    </button>
                  </div>

                  {selectedItem.arabicText && (
                    <div className="rounded-[14px] bg-tile-alt border border-hairline p-3.5 space-y-1.5">
                      <p dir="rtl" lang="ar" className="font-quran text-[20px] leading-loose text-ink text-right">
                        {selectedItem.arabicText}
                      </p>
                      {selectedItem.translation && (
                        <p className="text-[12px] text-ink-2">“{selectedItem.translation}”</p>
                      )}
                    </div>
                  )}

                  <p className="text-[13px] text-ink-2 leading-relaxed">{selectedItem.hadith}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-hairline text-[12px]">
                    <span className="font-semibold text-mint-ink">{selectedItem.virtue}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedItem)}
                      className="font-semibold text-cobalt hover:underline cursor-pointer shrink-0 ml-2"
                    >
                      {copiedId === selectedItem.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </section>
              )}
            </aside>
          </div>

          {/* Expandable Audio Console & Reference Library */}
          {showTools && (
            <section className="z-tile p-5 sm:p-6 space-y-5" aria-label="Sunnah audio and reminders">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="z-eyebrow text-cobalt">Now playing</span>
                      <h2 className="font-display text-[18px] font-bold text-ink">
                        {currentSunnah.audioTitle || currentSunnah.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlaySunnah(currentSunnah)}
                        className="rounded-full bg-saffron px-4 py-1.5 text-[12px] font-bold text-on-saffron cursor-pointer"
                      >
                        {isPlaying ? 'Pause' : 'Play'}
                      </button>
                      <button
                        type="button"
                        onClick={handleTestNotification}
                        className="rounded-full border border-hairline bg-tile-alt px-3.5 py-1.5 text-[12px] font-semibold text-ink cursor-pointer"
                      >
                        {notificationTestSent ? 'Alert sent' : 'Test reminder'}
                      </button>
                    </div>
                  </div>
                  <canvas ref={canvasRef} width={520} height={44} className="w-full h-11 rounded-[12px] bg-tile-alt border border-hairline" />
                  <div className="flex items-center gap-3 text-[12px] text-ink-2">
                    <span>Volume</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setVolume(v);
                        sunnahAudioEngine.setVolume(v);
                      }}
                      className="accent-cobalt flex-1 max-w-[180px]"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2">
                  <span className="z-eyebrow text-cobalt">Sunnah reminders</span>
                  <div className="divide-y divide-hairline">
                    {(
                      [
                        ['fajrEnabled', 'Fajr two rak‘ah reminder'],
                        ['duhaEnabled', 'Ḍuḥā forenoon reminder'],
                        ['fridayEnabled', 'Friday Sūrah al-Kahf reminder'],
                        ['fastingEnabled', 'Monday & Thursday fasting alert'],
                      ] as const
                    ).map(([key, label]) => {
                      const on = notifSettings[key];
                      return (
                        <div key={key} className="z-row py-2">
                          <span className="text-[13px] text-ink">{label}</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() =>
                              handleSaveNotifSettings({ ...notifSettings, [key]: !on })
                            }
                            className="z-tog cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-hairline space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {SUNNAH_CATEGORIES.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setActiveCategory(cat.key)}
                        className={`z-chip cursor-pointer ${
                          activeCategory === cat.key ? 'bg-cobalt text-white border-cobalt' : ''
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter sunnah library…"
                    className="rounded-full border border-hairline bg-tile-alt px-3.5 py-1.5 text-[13px] text-ink outline-none focus:border-cobalt"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredItems.map((item) => (
                    <div key={item.id} className="rounded-[16px] border border-hairline bg-tile-alt p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-[15px] font-bold text-ink">{item.title}</h3>
                        <span className="text-[11px] text-ink-3">{item.reference}</span>
                      </div>
                      <p className="text-[12px] text-ink-2">{item.hadith}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
      </AppShell>
    </div>
  );
}
