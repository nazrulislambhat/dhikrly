'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  Check,
  Copy,
  Heart,
  Moon,
  MoonStar,
  Pencil,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { load, SETTINGS_KEY } from '@/lib/storage';
import { getSalahSettings } from '@/lib/salahStorage';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import {
  getKhatmahProgress,
  getRamadanTrackerData,
  RAMADAN_DUAS,
  saveKhatmahProgress,
  saveRamadanDayRecord,
  type RamadanDayRecord,
  type RamadanDua,
} from '@/lib/ramadan';
import { playCheck } from '@/lib/sounds';

const ASHRA_TABS = [
  { id: 'all', label: 'All Du‘ās' },
  { id: 'iftar', label: 'Ifṭār & Suḥūr' },
  { id: 'qadr', label: 'Laylatul Qadr' },
  { id: 'ashra', label: 'Three Ashras' },
];

type ActiveSection = 'journey' | 'khatmah' | 'duas';

export default function RamadanPage() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [dark, setDark] = useState<boolean>(false);

  const salahSettings = useMemo(() => getSalahSettings(), []);
  const { times, loading: timesLoading } = usePrayerTimes(
    salahSettings.location,
    salahSettings.calcMethod,
    salahSettings.asrMethod,
  );

  const [activeSection, setActiveSection] = useState<ActiveSection>('journey');
  const [activeDuaTab, setActiveDuaTab] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 30-day tracking data
  const [trackerData, setTrackerData] = useState<Record<number, RamadanDayRecord>>({});
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [showDayModal, setShowDayModal] = useState(false);

  // Khatmah data (30 Juz)
  const [khatmah, setKhatmah] = useState<{ completedJuz: number[]; completedPages: number }>({
    completedJuz: [],
    completedPages: 0,
  });

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const savedDark = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark;
    const savedTracker = getRamadanTrackerData();
    const savedKhatmah = getKhatmahProgress();
    document.documentElement.classList.toggle('dark', savedDark);
    document.documentElement.dataset.theme = savedDark ? 'onyx' : 'marble';

    queueMicrotask(() => {
      setMounted(true);
      setDark(savedDark);
      setTrackerData(savedTracker);
      setKhatmah(savedKhatmah);
    });

    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark, mounted]);

  // Iftar & Suhoor countdown calculation
  const { countdownText, countdownSub, isFastingHours } = useMemo(() => {
    if (!times || !mounted) {
      return {
        countdownText: '--:--',
        countdownSub: 'Configure location in Ṣalāh settings for prayer times',
        isFastingHours: false,
      };
    }

    const currentMs = now.getTime();
    const fajrMs = times.fajr.getTime();
    const maghribMs = times.maghrib.getTime();

    // Are we between Fajr and Maghrib?
    if (currentMs >= fajrMs && currentMs < maghribMs) {
      // Fasting now! Countdown to Iftar
      const diffMs = maghribMs - currentMs;
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return {
        countdownText: `${hours}h ${mins}m`,
        countdownSub: `Remaining until Ifṭār (${times.maghrib.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        isFastingHours: true,
      };
    } else {
      // Outside fasting hours! Countdown to Suhoor / Fajr
      let targetFajr = fajrMs;
      if (currentMs >= maghribMs) {
        // Next day Fajr
        targetFajr += 24 * 60 * 60 * 1000;
      }
      const diffMs = targetFajr - currentMs;
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return {
        countdownText: `${hours}h ${mins}m`,
        countdownSub: `Until Suḥūr ends · Fajr begins`,
        isFastingHours: false,
      };
    }
  }, [times, now]);

  const handleToggleFastDay = (dayNum: number) => {
    playCheck();
    const existing = trackerData[dayNum] ?? {
      day: dayNum,
      fasted: false,
      prayersCount: 5,
      tarawih: false,
      quranJuz: false,
      sadaqah: false,
    };
    const updated = { ...existing, fasted: !existing.fasted };
    saveRamadanDayRecord(updated);
    setTrackerData((prev) => ({ ...prev, [dayNum]: updated }));
  };

  const handleSaveDayDetails = (updated: RamadanDayRecord) => {
    saveRamadanDayRecord(updated);
    setTrackerData((prev) => ({ ...prev, [updated.day]: updated }));
  };

  const handleToggleJuz = (juz: number) => {
    playCheck();
    setKhatmah((prev) => {
      const exists = prev.completedJuz.includes(juz);
      const nextJuz = exists
        ? prev.completedJuz.filter((j) => j !== juz)
        : [...prev.completedJuz, juz].sort((a, b) => a - b);
      const next = {
        completedJuz: nextJuz,
        completedPages: nextJuz.length * 20,
      };
      saveKhatmahProgress(next);
      return next;
    });
  };

  const handleCopyDua = (dua: RamadanDua) => {
    navigator.clipboard.writeText(`${dua.titleAr}\n${dua.ar}\n\n${dua.transliteration}\n\n${dua.en}`);
    setCopiedId(dua.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredDuas = useMemo(() => {
    if (activeDuaTab === 'all') return RAMADAN_DUAS;
    if (activeDuaTab === 'iftar') return RAMADAN_DUAS.filter((d) => d.category === 'iftar' || d.category === 'suhoor');
    if (activeDuaTab === 'qadr') return RAMADAN_DUAS.filter((d) => d.category === 'qadr');
    if (activeDuaTab === 'ashra') return RAMADAN_DUAS.filter((d) => d.category === 'ashra');
    return RAMADAN_DUAS;
  }, [activeDuaTab]);

  // Overall 30 days stats
  const totalFastedDays = Object.values(trackerData).filter((d) => d.fasted).length;
  const totalTarawihNights = Object.values(trackerData).filter((d) => d.tarawih).length;
  const totalSadaqahDays = Object.values(trackerData).filter((d) => d.sadaqah).length;
  const khatmahPercentage = Math.round((khatmah.completedJuz.length / 30) * 100);

  const cardBase = 'pk-frame';

  return (
    <AppShell active="ramadan" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
              <InlayFlower tone="carnelian" size={14} />
              <span>Ramadan Kareem · رَمَضَانُ كَرِيم</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Ramadan Companion
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ink-2">
              Daily fasts, prayer countdowns, Qur’an Khatmah planner, and authentic supplications.
            </p>
          </div>

          <div className="border border-line bg-bg-raised px-4 py-2.5 text-right shrink-0">
            <p className="font-arabic text-base sm:text-lg text-lapis" dir="rtl" lang="ar">
              شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ
            </p>
            <p className="font-display italic text-xs text-ink-2 mt-0.5">
              “The month of Ramadan in which was revealed the Quran” (2:185)
            </p>
          </div>
        </header>

        {/* Live Ramadan Status Hub */}
        <div className="mb-6 pk-frame pk-frame--raised p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            {/* Left: State & Countdown */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div
                className={`grid h-14 w-14 sm:h-16 sm:w-16 shrink-0 place-items-center border ${
                  isFastingHours
                    ? 'border-jasper bg-bg-sunken text-ink'
                    : 'border-lapis bg-bg-sunken text-lapis'
                }`}
              >
                {isFastingHours ? (
                  <Sun className="h-6 w-6 sm:h-7 sm:w-7" />
                ) : (
                  <MoonStar className="h-6 w-6 sm:h-7 sm:w-7" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`pk-badge ${
                      isFastingHours ? 'border-jasper bg-bg-sunken text-ink font-semibold' : 'pk-badge--lapis'
                    }`}
                  >
                    {isFastingHours ? 'Fasting Hours' : 'Iftar & Night Hours'}
                  </span>
                </div>

                <p
                  suppressHydrationWarning
                  className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-ink"
                >
                  {countdownText}
                </p>
                <p suppressHydrationWarning className="text-xs text-ink-2">
                  {countdownSub}
                </p>
              </div>
            </div>

            {/* Right: Quick Suhoor & Iftar Times */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 shrink-0">
              <div className="border border-line bg-bg-sunken px-4 py-2.5 text-center">
                <span className="flex items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                  <Sunrise className="h-3 w-3 text-jasper" /> Suḥūr Ends
                </span>
                <p
                  suppressHydrationWarning
                  className="mt-0.5 font-mono text-sm sm:text-base font-medium tabular-nums text-ink"
                >
                  {times?.fajr.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) ?? '--:--'}
                </p>
              </div>

              <div className="border border-line bg-bg-sunken px-4 py-2.5 text-center">
                <span className="flex items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                  <Sunset className="h-3 w-3 text-carnelian" /> Ifṭār Begins
                </span>
                <p
                  suppressHydrationWarning
                  className="mt-0.5 font-mono text-sm sm:text-base font-medium tabular-nums text-lapis"
                >
                  {times?.maghrib.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) ?? '--:--'}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-1.5">
                <span className="text-ink-2">Fasts:</span>
                <strong className="font-mono text-malachite font-medium">
                  {totalFastedDays} / 30
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-ink-2">Tarāwīḥ:</span>
                <strong className="font-mono text-lapis font-medium">
                  {totalTarawihNights} nights
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-ink-2">Khatmah:</span>
                <strong className="font-mono text-carnelian font-medium">
                  {khatmah.completedJuz.length}/30 ({khatmahPercentage}%)
                </strong>
              </div>
            </div>

            {salahSettings.location && (
              <div className="text-xs text-ink-3">
                Times for {salahSettings.location.city}, {salahSettings.location.country}
              </div>
            )}
          </div>
        </div>

        {/* ── Segmented Navigation ── */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-1 border border-line bg-bg-sunken p-1">
          {[
            { id: 'journey', label: '30-Day Journey', icon: Calendar, badge: `${totalFastedDays}/30` },
            { id: 'khatmah', label: 'Qur’an Khatmah', icon: BookOpen, badge: `${khatmahPercentage}%` },
            { id: 'duas', label: 'Supplications', icon: Heart, badge: filteredDuas.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id as ActiveSection)}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-carnelian text-bg-raised'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`font-mono px-1.5 py-0.5 text-[10px] ${
                    isActive
                      ? 'bg-black/20 text-bg-raised'
                      : 'bg-bg-raised border border-line text-ink-3'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: 30-Day Ramadan Journey & Deeds Tracker ── */}
        {activeSection === 'journey' && (
          <section className={`p-5 sm:p-6 ${cardBase}`} aria-label="30-Day Fasting Journey">
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  30-Day Journey &amp; Deeds Tracker
                </h2>
                <p className="text-xs text-ink-2">
                  Tap any day to mark your fast. Click the edit button to log Tarāwīḥ, Ṣadaqah, and Qur’an.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="pk-badge pk-badge--malachite">
                  <Check className="h-3 w-3" /> {totalFastedDays} Fasts
                </span>
                <span className="pk-badge pk-badge--lapis">
                  <Moon className="h-3 w-3" /> {totalTarawihNights} Tarāwīḥ
                </span>
                {totalSadaqahDays > 0 && (
                  <span className="pk-badge pk-badge--carnelian">
                    <Heart className="h-3 w-3" /> {totalSadaqahDays} Ṣadaqah
                  </span>
                )}
              </div>
            </div>

            {/* 30-Day Calendar Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
                const rec = trackerData[day];
                const isFasted = rec?.fasted;
                const isTarawih = rec?.tarawih;
                const isSadaqah = rec?.sadaqah;
                const isLastTen = day >= 21;
                const isOddNight = isLastTen && day % 2 !== 0;

                return (
                  <div
                    key={day}
                    onClick={() => handleToggleFastDay(day)}
                    className={`group relative flex flex-col justify-between p-2 sm:p-2.5 border cursor-pointer transition-colors ${
                      isFasted
                        ? 'border-malachite bg-bg-sunken'
                        : 'border-line bg-bg-raised hover:border-line-strong'
                    } ${isOddNight && !isFasted ? 'border-jasper' : ''}`}
                    title={`Day ${day}${isOddNight ? ' · Blessed Odd Night' : ''}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`font-mono text-[11px] font-medium ${isFasted ? 'text-malachite' : 'text-ink'}`}>
                        {day}
                      </span>
                      {isOddNight && (
                        <span className="h-1.5 w-1.5 rounded-full bg-jasper" title="Laylatul Qadr candidate night" />
                      )}
                    </div>

                    <div className="my-1.5 grid h-6 place-items-center">
                      {isFasted ? (
                        <span className="grid h-5 w-5 place-items-center bg-malachite text-bg-raised">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="text-[10px] text-ink-3">○</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between w-full font-mono text-[9px] text-ink-3">
                      <div className="flex items-center gap-1">
                        {isTarawih && <span title="Tarāwīḥ prayed">T</span>}
                        {isSadaqah && <span title="Ṣadaqah given">S</span>}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDay(day);
                          setShowDayModal(true);
                        }}
                        className="p-0.5 text-ink-3 hover:text-lapis opacity-60 sm:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Edit day deeds"
                        aria-label={`Edit Day ${day} deeds`}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-malachite" /> Fasted
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-jasper" /> Last 10 Odd Nights
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="font-mono text-[10px] text-ink-3">T/S</span> Tarāwīḥ / Ṣadaqah
                </span>
              </div>
              <span className="italic">Tap any day to toggle fast</span>
            </div>
          </section>
        )}

        {/* ── TAB 2: Qur’an Khatmah Planner (30 Juz) ── */}
        {activeSection === 'khatmah' && (
          <section className={`p-5 sm:p-6 ${cardBase}`} aria-label="Qur’an Khatmah Planner">
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-lapis" />
                  <h2 className="font-display text-lg font-semibold text-ink">
                    30-Day Qur’an Khatmah Planner
                  </h2>
                </div>
                <p className="text-xs text-ink-2">
                  Complete the entire Qur’an this blessed month. 1 Juz per day = 4 pages after each Farḍ prayer.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-malachite">
                  {khatmah.completedJuz.length} of 30 Juz ({khatmahPercentage}%)
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4 h-2 w-full bg-bg-sunken border border-line overflow-hidden">
              <div
                className="h-full bg-malachite transition-all duration-300"
                style={{ width: `${khatmahPercentage}%` }}
              />
            </div>

            {/* Compact 30-Juz Tiles */}
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
                const isDone = khatmah.completedJuz.includes(juz);
                return (
                  <button
                    key={juz}
                    type="button"
                    onClick={() => handleToggleJuz(juz)}
                    className={`flex min-h-11 flex-col items-center justify-center p-2 border text-xs font-medium transition-colors cursor-pointer ${
                      isDone
                        ? 'border-malachite bg-bg-sunken text-malachite'
                        : 'border-line bg-bg-raised text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span>Juz {juz}</span>
                    {isDone ? (
                      <Check className="h-3 w-3 mt-0.5 text-malachite" />
                    ) : (
                      <span className="font-mono text-[9px] text-ink-3 mt-0.5">20p</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Prophetic Rhythm Guidance */}
            <div className="mt-5 pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-2">
              <span>
                <strong>Steady Pace:</strong> Read 4 pages after Fajr, Dhuhr, Asr, Maghrib, and Isha to finish 1 Juz every day without fatigue.
              </span>
              <Link
                href="/quran"
                className="inline-flex items-center gap-1 font-medium text-lapis hover:underline shrink-0"
              >
                <span>Open Qur’an Reader</span>
                <span>→</span>
              </Link>
            </div>
          </section>
        )}

        {/* ── TAB 3: Essential Ramadan Supplications ── */}
        {activeSection === 'duas' && (
          <section className={`p-5 sm:p-6 ${cardBase}`} aria-label="Ramadan Supplications">
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Essential Ramadan Supplications
                </h2>
                <p className="text-xs text-ink-2">
                  Authentic prophetic duas for Ifṭār, Suḥūr, Laylatul Qadr, and the Three Ashras
                </p>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-1 border border-line bg-bg-sunken p-1">
                {ASHRA_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveDuaTab(tab.id)}
                    className={`min-h-9 px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      activeDuaTab === tab.id
                        ? 'bg-lapis text-bg-raised'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dua Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDuas.map((dua) => {
                const isCopied = copiedId === dua.id;
                return (
                  <div
                    key={dua.id}
                    className="border border-line bg-bg-sunken p-5 flex flex-col justify-between transition-colors hover:border-line-strong"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="pk-badge pk-badge--lapis">
                          {dua.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyDua(dua)}
                          className="min-h-9 min-w-9 grid place-items-center border border-line bg-bg-raised text-ink-3 hover:text-ink transition-colors cursor-pointer"
                          title="Copy dua text"
                          aria-label="Copy dua text"
                        >
                          {isCopied ? <Check className="h-3.5 w-3.5 text-malachite" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      <div className="flex justify-center mb-2">
                        <VineDivider variant="card" />
                      </div>

                      <p
                        className="text-right text-xl sm:text-2xl leading-relaxed text-ink font-arabic mb-3"
                        dir="rtl"
                        lang="ar"
                      >
                        {dua.ar}
                      </p>

                      <p className="text-xs font-medium text-lapis mb-2">
                        {dua.transliteration}
                      </p>

                      <p className="font-display italic text-base text-ink-2 leading-relaxed mb-3">
                        “{dua.en}”
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-line flex items-center justify-between text-[11px] text-ink-3">
                      <span className="font-medium">{dua.reference}</span>
                      <span className="italic">{dua.significance}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Day Deeds Detail Modal ── */}
        {showDayModal && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="pk-frame pk-frame--raised shadow-overlay w-full max-w-sm p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Ramadan Day {selectedDay} Deeds
                  </h3>
                  <p className="text-xs text-ink-2">Track daily habits</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDayModal(false)}
                  className="min-h-11 min-w-11 grid place-items-center text-ink-3 hover:text-ink cursor-pointer"
                  aria-label="Close"
                >
                  <CloseOutlineIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                {/* Fasted */}
                <label className="flex min-h-12 items-center justify-between p-3 border border-line bg-bg-sunken cursor-pointer">
                  <span className="text-xs font-medium text-ink">Observed Fast (Ṣawm)</span>
                  <input
                    type="checkbox"
                    checked={trackerData[selectedDay]?.fasted ?? false}
                    onChange={(e) => {
                      const cur = trackerData[selectedDay] ?? { day: selectedDay, fasted: false, prayersCount: 5, tarawih: false, quranJuz: false, sadaqah: false };
                      handleSaveDayDetails({ ...cur, fasted: e.target.checked });
                    }}
                    className="h-4 w-4 accent-lapis cursor-pointer"
                  />
                </label>

                {/* Tarawih */}
                <label className="flex min-h-12 items-center justify-between p-3 border border-line bg-bg-sunken cursor-pointer">
                  <span className="text-xs font-medium text-ink">Prayed Tarāwīḥ (Qiyām)</span>
                  <input
                    type="checkbox"
                    checked={trackerData[selectedDay]?.tarawih ?? false}
                    onChange={(e) => {
                      const cur = trackerData[selectedDay] ?? { day: selectedDay, fasted: false, prayersCount: 5, tarawih: false, quranJuz: false, sadaqah: false };
                      handleSaveDayDetails({ ...cur, tarawih: e.target.checked });
                    }}
                    className="h-4 w-4 accent-lapis cursor-pointer"
                  />
                </label>

                {/* Sadaqah */}
                <label className="flex min-h-12 items-center justify-between p-3 border border-line bg-bg-sunken cursor-pointer">
                  <span className="text-xs font-medium text-ink">Gave Ṣadaqah (Charity)</span>
                  <input
                    type="checkbox"
                    checked={trackerData[selectedDay]?.sadaqah ?? false}
                    onChange={(e) => {
                      const cur = trackerData[selectedDay] ?? { day: selectedDay, fasted: false, prayersCount: 5, tarawih: false, quranJuz: false, sadaqah: false };
                      handleSaveDayDetails({ ...cur, sadaqah: e.target.checked });
                    }}
                    className="h-4 w-4 accent-lapis cursor-pointer"
                  />
                </label>

                {/* Quran */}
                <label className="flex min-h-12 items-center justify-between p-3 border border-line bg-bg-sunken cursor-pointer">
                  <span className="text-xs font-medium text-ink">Recited Daily Qur’an</span>
                  <input
                    type="checkbox"
                    checked={trackerData[selectedDay]?.quranJuz ?? false}
                    onChange={(e) => {
                      const cur = trackerData[selectedDay] ?? { day: selectedDay, fasted: false, prayersCount: 5, tarawih: false, quranJuz: false, sadaqah: false };
                      handleSaveDayDetails({ ...cur, quranJuz: e.target.checked });
                    }}
                    className="h-4 w-4 accent-lapis cursor-pointer"
                  />
                </label>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setShowDayModal(false)}
                  className="pk-btn pk-btn--primary w-full justify-center"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
