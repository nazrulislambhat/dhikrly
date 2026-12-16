'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import AppShell from '@/components/AppShell';
import { KhatamStar } from '@/components/zellige/KhatamStar';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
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

const subscribeNoop = () => () => {};

function getHijriRamadanStatus(date: Date): {
  isRamadan: boolean;
  day: number;
  hijriYear: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(date);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 0);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    const yearRaw = parts.find((p) => p.type === 'year')?.value ?? '1448';
    const hijriYear = Number.parseInt(yearRaw, 10) || 1448;
    const isRamadan = month === 9;
    return {
      isRamadan,
      day: isRamadan ? Math.min(30, Math.max(1, day)) : 13,
      hijriYear: month >= 9 && !isRamadan ? hijriYear + 1 : hijriYear,
    };
  } catch {
    return { isRamadan: false, day: 13, hijriYear: 1448 };
  }
}

export default function RamadanPage() {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );

  const salahSettings = useMemo(() => getSalahSettings(), []);
  const { times } = usePrayerTimes(
    salahSettings.location,
    salahSettings.calcMethod,
    salahSettings.asrMethod,
  );

  const [trackerData, setTrackerData] = useState<Record<number, RamadanDayRecord>>(() =>
    getRamadanTrackerData(),
  );
  const [khatmah, setKhatmah] = useState<{ completedJuz: number[]; completedPages: number }>(() =>
    getKhatmahProgress(),
  );

  const initialHijri = useMemo(() => getHijriRamadanStatus(new Date()), []);
  const [selectedDay, setSelectedDay] = useState<number>(initialHijri.day);
  const [showDayModal, setShowDayModal] = useState(false);
  const [activeDuaTab, setActiveDuaTab] = useState<'all' | 'iftar' | 'qadr' | 'ashra'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      save(SETTINGS_KEY, { ...load(SETTINGS_KEY, {}), dark: next });
      return next;
    });
  };

  const { iftarTimeText, countdownLabel, suhoorTimeText } = useMemo(() => {
    if (!times || !mounted) {
      return {
        iftarTimeText: '6:31 PM',
        countdownLabel: 'in 2 h 14 min',
        suhoorTimeText: '5:21 AM',
      };
    }

    const fmt = (d: Date) =>
      d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const currentMs = now.getTime();
    const fajrMs = times.fajr.getTime();
    const maghribMs = times.maghrib.getTime();

    let diffMs = maghribMs - currentMs;
    if (currentMs >= maghribMs) {
      diffMs = fajrMs + 24 * 60 * 60 * 1000 - currentMs;
    } else if (currentMs < fajrMs) {
      diffMs = fajrMs - currentMs;
    }

    const hrs = Math.floor(Math.max(0, diffMs) / (1000 * 60 * 60));
    const mins = Math.floor((Math.max(0, diffMs) % (1000 * 60 * 60)) / (1000 * 60));

    return {
      iftarTimeText: fmt(times.maghrib),
      countdownLabel:
        currentMs >= fajrMs && currentMs < maghribMs
          ? `in ${hrs} h ${mins} min`
          : currentMs >= maghribMs
            ? `suḥūr in ${hrs} h ${mins} min`
            : `fajr in ${hrs} h ${mins} min`,
      suhoorTimeText: fmt(times.fajr),
    };
  }, [times, mounted, now]);

  const makeRecord = (day: number): RamadanDayRecord =>
    trackerData[day] ?? {
      day,
      fasted: false,
      prayersCount: 5,
      tarawih: false,
      quranJuz: false,
      sadaqah: false,
    };

  const handleToggleFastDay = (dayNum: number) => {
    playCheck();
    const cur = makeRecord(dayNum);
    const updated = { ...cur, fasted: !cur.fasted };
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
      const next = { completedJuz: nextJuz, completedPages: nextJuz.length * 20 };
      saveKhatmahProgress(next);
      return next;
    });
  };

  const handleCopyDua = (dua: RamadanDua) => {
    navigator.clipboard.writeText(`${dua.titleAr}\n${dua.ar}\n\n${dua.transliteration}\n\n${dua.en}`);
    setCopiedId(dua.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const totalFasted = Object.values(trackerData).filter((d) => d.fasted).length;
  const elapsedDays = initialHijri.isRamadan ? initialHijri.day : selectedDay;
  const owedFasts = Math.max(0, elapsedDays - totalFasted);
  const selectedRecord = makeRecord(selectedDay);

  const filteredDuas = useMemo(() => {
    if (activeDuaTab === 'all') return RAMADAN_DUAS;
    if (activeDuaTab === 'iftar') {
      return RAMADAN_DUAS.filter((d) => d.category === 'iftar' || d.category === 'suhoor');
    }
    if (activeDuaTab === 'qadr') return RAMADAN_DUAS.filter((d) => d.category === 'qadr');
    return RAMADAN_DUAS.filter((d) => d.category === 'ashra');
  }, [activeDuaTab]);

  const tonightDuaDone = Boolean(selectedRecord.notes?.includes('[iftar-dua]'));

  return (
    <div className="min-h-dvh bg-page text-ink">
      <AppShell active="ramadan" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-24px),1120px)] py-4 sm:py-6 space-y-4">
          <header>
            <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-ink leading-none">
              Ramaḍān
            </h1>
            <p className="mt-1.5 text-[14px] text-ink-2">
              Day {selectedDay} of 30
            </p>
          </header>

          {!initialHijri.isRamadan && (
            <div className="rounded-[16px] bg-saffron-soft border border-saffron/40 px-4 py-3 text-[13px] text-ink">
              Preview: Ramaḍān {initialHijri.hijriYear} is outside the current Hijri month. Showing day {selectedDay} layout with your saved logs.
            </div>
          )}

          {/* Top 3-column bento matching Mockup 15-ramadan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Ifṭār today card (text sits inside inset bg-page tiles over the Zellige pattern) */}
            <section className="lg:col-span-4 rounded-[22px] z-pattern-cobalt p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="rounded-[16px] bg-page border border-cobalt-deep/15 p-4 text-ink space-y-1">
                <div className="text-[12px] font-semibold text-ink-2">Ifṭār today</div>
                <div className="font-display text-[36px] font-bold leading-none tabular-nums text-ink">
                  {iftarTimeText}
                </div>
                <div className="text-[13px] font-medium text-cobalt">{countdownLabel}</div>
              </div>
              <div className="rounded-[12px] bg-page border border-cobalt-deep/15 px-4 py-2.5 text-[13px] font-medium text-ink">
                Suḥūr ends {suhoorTimeText} tomorrow
              </div>
            </section>

            {/* Fasts 30-star grid */}
            <section className="lg:col-span-4 z-tile p-5 space-y-3" aria-labelledby="fasts-heading">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 id="fasts-heading" className="font-display text-[19px] font-bold text-ink">
                    Fasts
                  </h2>
                  <p className="text-[12px] text-ink-2">
                    {totalFasted} kept, {owedFasts} to make up
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDayModal(true)}
                  className="text-[12px] font-semibold text-cobalt hover:underline cursor-pointer"
                >
                  Edit day {selectedDay}
                </button>
              </div>

              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: 30 }, (_, idx) => {
                  const day = idx + 1;
                  const kept = Boolean(trackerData[day]?.fasted);
                  const isToday = day === selectedDay;
                  const state = kept ? 'prayed' : isToday ? 'next' : 'later';
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        setSelectedDay(day);
                        handleToggleFastDay(day);
                      }}
                      aria-label={`Day ${day} ${kept ? 'fast kept' : 'mark fast'}`}
                      className="relative flex items-center justify-center cursor-pointer"
                    >
                      <KhatamStar state={state} size={26} />
                      <span
                        className={`pointer-events-none absolute text-[10px] font-bold tabular-nums ${
                          kept
                            ? 'text-white'
                            : isToday
                              ? 'text-on-saffron'
                              : 'text-ink-2'
                        }`}
                      >
                        {day}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Tonight switches */}
            <section className="lg:col-span-4 z-tile p-5 space-y-2" aria-labelledby="tonight-heading">
              <h2 id="tonight-heading" className="font-display text-[19px] font-bold text-ink mb-2">
                Tonight
              </h2>
              <div className="divide-y divide-hairline">
                <div className="z-row py-2.5">
                  <span className="text-[14px] text-ink">Tarāwīḥ prayed</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedRecord.tarawih}
                    onClick={() => {
                      playCheck();
                      handleSaveDayDetails({
                        ...selectedRecord,
                        tarawih: !selectedRecord.tarawih,
                      });
                    }}
                    className="z-tog cursor-pointer"
                  />
                </div>
                <div className="z-row py-2.5">
                  <span className="text-[14px] text-ink">Read 1 juz’</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedRecord.quranJuz}
                    onClick={() => {
                      playCheck();
                      handleSaveDayDetails({
                        ...selectedRecord,
                        quranJuz: !selectedRecord.quranJuz,
                      });
                    }}
                    className="z-tog cursor-pointer"
                  />
                </div>
                <div className="z-row py-2.5">
                  <span className="text-[14px] text-ink">Ṣadaqah given</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedRecord.sadaqah}
                    onClick={() => {
                      playCheck();
                      handleSaveDayDetails({
                        ...selectedRecord,
                        sadaqah: !selectedRecord.sadaqah,
                      });
                    }}
                    className="z-tog cursor-pointer"
                  />
                </div>
                <div className="z-row py-2.5">
                  <span className="text-[14px] text-ink">Du‘ā’ at ifṭār</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={tonightDuaDone}
                    onClick={() => {
                      playCheck();
                      const notes = tonightDuaDone
                        ? (selectedRecord.notes ?? '').replace('[iftar-dua]', '').trim()
                        : `${selectedRecord.notes ?? ''} [iftar-dua]`.trim();
                      handleSaveDayDetails({ ...selectedRecord, notes });
                    }}
                    className="z-tog cursor-pointer"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* The last ten nights */}
          <section className="z-tile p-5 space-y-4" aria-labelledby="last-ten-heading">
            <div>
              <h2 id="last-ten-heading" className="font-display text-[19px] font-bold text-ink">
                The last ten nights
              </h2>
              <p className="text-[12px] text-ink-2 mt-0.5">
                Seek Laylat al-Qadr in the odd nights
              </p>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {Array.from({ length: 10 }, (_, idx) => {
                const night = 21 + idx;
                const isOdd = night % 2 === 1;
                return (
                  <button
                    key={night}
                    type="button"
                    onClick={() => {
                      setSelectedDay(night);
                      setShowDayModal(true);
                    }}
                    className={`rounded-[14px] py-3 px-2 text-center cursor-pointer transition-colors ${
                      isOdd
                        ? 'bg-saffron text-on-saffron'
                        : 'bg-cobalt-soft text-ink hover:bg-cobalt hover:text-white'
                    }`}
                  >
                    <div className="font-display text-[18px] font-bold tabular-nums">{night}</div>
                    <div className="text-[11px] font-medium mt-0.5">
                      {isOdd ? 'odd night' : '\u00A0'}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 30-Juz Khatmah Planner & Duas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-5 z-tile p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[18px] font-bold text-ink">30-Juz’ Khatmah</h2>
                  <p className="text-[12px] text-ink-2">
                    {khatmah.completedJuz.length} of 30 completed
                  </p>
                </div>
                <span className="rounded-full bg-cobalt-soft px-3 py-1 text-[12px] font-bold text-cobalt tabular-nums">
                  {Math.round((khatmah.completedJuz.length / 30) * 100)}%
                </span>
              </div>

              <div className="z-bar">
                <span style={{ width: `${Math.round((khatmah.completedJuz.length / 30) * 100)}%` }} />
              </div>

              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
                  const done = khatmah.completedJuz.includes(juz);
                  return (
                    <button
                      key={juz}
                      type="button"
                      onClick={() => handleToggleJuz(juz)}
                      className={`rounded-[12px] py-2 text-[12px] font-bold tabular-nums cursor-pointer ${
                        done
                          ? 'bg-cobalt text-white'
                          : 'bg-tile-alt border border-hairline text-ink-2 hover:bg-cobalt-soft'
                      }`}
                    >
                      {juz}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-7 z-tile p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">Ramaḍān du‘āʾs</h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All'],
                      ['iftar', 'Ifṭār & Suḥūr'],
                      ['qadr', 'Laylat al-Qadr'],
                      ['ashra', 'Three Ashras'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveDuaTab(id)}
                      className={`z-chip cursor-pointer ${
                        activeDuaTab === id ? 'bg-cobalt text-white border-cobalt' : ''
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredDuas.map((dua) => (
                  <article key={dua.id} className="rounded-[16px] border border-hairline bg-tile-alt p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-[15px] font-bold text-ink">{dua.title}</h3>
                        <span className="text-[11px] text-ink-3">{dua.reference}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyDua(dua)}
                        className="text-[12px] font-semibold text-cobalt hover:underline cursor-pointer shrink-0"
                      >
                        {copiedId === dua.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p dir="rtl" lang="ar" className="font-quran text-[22px] leading-loose text-ink text-right">
                      {dua.ar}
                    </p>
                    <p className="text-[12px] text-ink-2 italic">{dua.transliteration}</p>
                    <p className="text-[13px] text-ink">{dua.en}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Day Details Modal */}
          {showDayModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
              <div className="fixed inset-0" onClick={() => setShowDayModal(false)} />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="ramadan-day-heading"
                className="relative z-10 w-full max-w-md rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 id="ramadan-day-heading" className="font-display text-[19px] font-bold text-ink">
                      Day {selectedDay} log
                    </h2>
                    <p className="text-[12px] text-ink-2">Update worship checklist for day {selectedDay}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDayModal(false)}
                    className="rounded-full border border-hairline px-3 py-1 text-[12px] font-semibold text-ink cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="divide-y divide-hairline">
                  {(
                    [
                      ['fasted', 'Fast kept'],
                      ['tarawih', 'Tarāwīḥ prayed'],
                      ['sadaqah', 'Ṣadaqah given'],
                      ['quranJuz', 'Daily Qur’an juz’'],
                    ] as const
                  ).map(([field, label]) => {
                    const checked = Boolean(selectedRecord[field]);
                    return (
                      <div key={field} className="z-row py-3">
                        <span className="text-[14px] text-ink">{label}</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          onClick={() =>
                            handleSaveDayDetails({
                              ...selectedRecord,
                              [field]: !checked,
                            })
                          }
                          className="z-tog cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowDayModal(false)}
                  className="w-full rounded-full bg-cobalt py-2.5 text-[13px] font-bold text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}
