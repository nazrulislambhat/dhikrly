'use client';

import { useEffect, useState } from 'react';
import { getAllLogs, isPrayed } from '@/lib/salahStorage';
import { normalizeTasbihState } from '@/lib/tasbih';
import {
  ALL_SURAHS,
  QURAN_TRACKER_STORAGE_KEY,
  getQuranTrackerData,
  getSurahByNumber,
} from '@/lib/quranTracker';
import { QURAN_PROGRESS_KEY, type QuranReadingProgress } from '@/lib/quran';
import { PRAYERS } from '@/types/salah';

const TASBIH_KEY = 'tasbih_counter_v1';

interface TodayStatsSnapshot {
  weeklyPhrase: string;
  tasbihPhrase: string;
  quranPhrase: string;
}

function readStatsSnapshot(): TodayStatsSnapshot {
  if (typeof window === 'undefined') {
    return {
      weeklyPhrase: '0 of 35 prayers',
      tasbihPhrase: '0 of 33',
      quranPhrase: 'Begin Al-Fātiḥah',
    };
  }

  // 1. Weekly prayers over trailing 7 days
  const logs = getAllLogs();
  let prayedCount = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const day = logs[key];
    if (day?.prayers) {
      for (const p of PRAYERS) {
        if (isPrayed(day.prayers[p])) prayedCount++;
      }
    }
  }
  const weeklyPhrase = `${prayedCount} of 35 prayers`;

  // 2. Tasbīḥ today
  let tasbihPhrase = '0 of 33';
  try {
    const rawTasbih = localStorage.getItem(TASBIH_KEY);
    if (rawTasbih) {
      const parsed = normalizeTasbihState(JSON.parse(rawTasbih));
      if (parsed.target) {
        tasbihPhrase = `${parsed.count} of ${parsed.target}`;
      } else {
        tasbihPhrase = `${parsed.count} counted`;
      }
    }
  } catch {
    // keep default
  }

  // 3. Last Qur'an position
  let quranPhrase = 'Begin Al-Fātiḥah';
  try {
    const rawProgress = localStorage.getItem(QURAN_PROGRESS_KEY);
    if (rawProgress) {
      const prog = JSON.parse(rawProgress) as Partial<QuranReadingProgress>;
      if (prog.lastRead?.surah) {
        const surahMeta =
          getSurahByNumber(prog.lastRead.surah) ??
          ALL_SURAHS[prog.lastRead.surah - 1];
        const name = surahMeta?.englishName || `Surah ${prog.lastRead.surah}`;
        quranPhrase = `${name}, verse ${prog.lastRead.ayah || 1}`;
      }
    }
    if (quranPhrase === 'Begin Al-Fātiḥah') {
      const tracker = getQuranTrackerData();
      if (tracker.logs.length > 0) {
        const latest = tracker.logs[0];
        quranPhrase = `${latest.surahName}, verse ${latest.toAyah}`;
      }
    }
  } catch {
    // keep default
  }

  return { weeklyPhrase, tasbihPhrase, quranPhrase };
}

export function StatRow() {
  const [stats, setStats] = useState<TodayStatsSnapshot>({
    weeklyPhrase: '0 of 35 prayers',
    tasbihPhrase: '0 of 33',
    quranPhrase: 'Begin Al-Fātiḥah',
  });

  useEffect(() => {
    const refresh = () => setStats(readStatsSnapshot());
    queueMicrotask(refresh);
    window.addEventListener('dhikrly:salah-logs-updated', refresh);
    window.addEventListener('dhikrly:quran-tracker-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('dhikrly:salah-logs-updated', refresh);
      window.removeEventListener('dhikrly:quran-tracker-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  // Re-sync when tracker key changes from other tabs
  void QURAN_TRACKER_STORAGE_KEY;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-b border-vein sm:border-y-0">
      <div className="pk-stat !px-0 sm:!px-[var(--space-5)] !py-3 sm:!py-1 border-b border-rule sm:border-b-0">
        <div className="pk-stat__label">This week</div>
        <div suppressHydrationWarning className="pk-stat__value text-[24px] sm:text-[30px]">
          {stats.weeklyPhrase}
        </div>
      </div>

      <div className="pk-stat !px-0 sm:!px-[var(--space-5)] !py-3 sm:!py-1 border-b border-rule sm:border-b-0 sm:border-l sm:border-rule">
        <div className="pk-stat__label">Tasbīḥ today</div>
        <div suppressHydrationWarning className="pk-stat__value text-[24px] sm:text-[30px]">
          {stats.tasbihPhrase}
        </div>
      </div>

      <div className="pk-stat !px-0 sm:!px-[var(--space-5)] !py-3 sm:!py-1 sm:border-l sm:border-rule">
        <div className="pk-stat__label">Qur’an</div>
        <div suppressHydrationWarning className="pk-stat__value text-[24px] sm:text-[30px]">
          {stats.quranPhrase}
        </div>
      </div>
    </div>
  );
}
