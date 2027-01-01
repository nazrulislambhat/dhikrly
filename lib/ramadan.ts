/**
 * Ramadan Tracker, Duas, 30-Day Calendar & Quran Khatmah Planner
 */

import type { QadaState } from './qadaStorage';

export interface RamadanDayRecord {
  day: number; // 1 - 30
  date?: string; // YYYY-MM-DD
  fasted: boolean;
  prayersCount: number; // 0 - 5
  tarawih: boolean;
  tarawihRakahs?: number; // 8, 20
  quranJuz: boolean;
  juzNumber?: number; // 1 - 30
  sadaqah: boolean;
  notes?: string;
}

export interface RamadanDua {
  id: string;
  category: 'iftar' | 'suhoor' | 'qadr' | 'ashra' | 'taraweeh';
  title: string;
  titleAr: string;
  ar: string;
  transliteration: string;
  en: string;
  reference: string;
  significance: string;
}

export const RAMADAN_DUAS: RamadanDua[] = [
  {
    id: 'iftar-thahaba',
    category: 'iftar',
    title: 'Dua at the Time of Breaking Fast (Iftar)',
    titleAr: 'دعاء الإفطار المأثور',
    ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ',
    transliteration: 'Dhahaba adh-dhama’u wabtallatil-‘urooqu wa thabatal-ajru in sha’ Allah.',
    en: 'The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.',
    reference: 'Sunan Abi Dawud (2357) — Sahih',
    significance: 'Recited immediately upon taking the first sip of water or date at Maghrib.',
  },
  {
    id: 'iftar-allahumma',
    category: 'iftar',
    title: 'Dua Before Breaking Fast',
    titleAr: 'اللهم إني لك صمت',
    ar: 'اللَّهُمَّ إِنِّي لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ',
    transliteration: 'Allāhumma innī laka ṣumtu wa bika āmantu wa ‘alā rizqika afṭart.',
    en: 'O Allah, for You I have fasted, in You I have believed, and with Your provision I have broken my fast.',
    reference: 'Abu Dawud (2358)',
    significance: 'Traditional supplication expressing gratitude for the sustenance provided.',
  },
  {
    id: 'suhoor-niyyah',
    category: 'suhoor',
    title: 'Intention for Fasting (Niyyah)',
    titleAr: 'نية الصيام',
    ar: 'وَبِصَوْمِ غَدٍ نَوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
    transliteration: 'Wa bi-sawmi ghadin nawaytu min shahri Ramadan.',
    en: 'I intend to fast tomorrow for the month of Ramadan.',
    reference: 'Classical Fiqh formulation of intention',
    significance: 'Intention in the heart made before the dawn (Fajr) prayer.',
  },
  {
    id: 'laylatul-qadr',
    category: 'qadr',
    title: 'Dua for Laylatul Qadr (Night of Decree)',
    titleAr: 'دعاء ليلة القدر',
    ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    transliteration: 'Allāhumma innaka ‘afuwwun tuḥibbul-‘afwa fa‘fu ‘annī.',
    en: 'O Allah, You are the One Who pardons greatly, and You love to pardon, so pardon me.',
    reference: 'Jami` at-Tirmidhi (3513) — Sahih',
    significance: 'Taught directly by the Prophet ﷺ to Aisha (ra) to repeat throughout the last ten nights.',
  },
  {
    id: 'ashra-1',
    category: 'ashra',
    title: 'First Ashra Dua (Days 1–10: Mercy)',
    titleAr: 'دعاء العشر الأوائل (الرحمة)',
    ar: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',
    transliteration: 'Rabbi-ghfir war-ḥam wa anta khayrur-rāḥimīn.',
    en: 'My Lord, forgive and have mercy, and You are the best of the merciful.',
    reference: 'Surah Al-Mu’minun (23:118)',
    significance: 'Repeated during the first ten days focusing on Allah’s divine Mercy (Rahmah).',
  },
  {
    id: 'ashra-2',
    category: 'ashra',
    title: 'Second Ashra Dua (Days 11–20: Forgiveness)',
    titleAr: 'دعاء العشر الأواسط (المغفرة)',
    ar: 'أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ',
    transliteration: 'Astaghfirullāha rabbī min kulli dhambin wa atūbu ilayh.',
    en: 'I seek forgiveness from Allah, my Lord, from every sin and I turn to Him in repentance.',
    reference: 'Hadith on Istighfar',
    significance: 'Repeated during the middle ten days dedicated to Seeking Forgiveness (Maghfirah).',
  },
  {
    id: 'ashra-3',
    category: 'ashra',
    title: 'Third Ashra Dua (Days 21–30: Deliverance from Hellfire)',
    titleAr: 'دعاء العشر الأواخر (العتق من النار)',
    ar: 'اللَّهُمَّ أَجِرْنَا مِنَ النَّارِ يَا مُجِيرُ يَا مُجِيرُ يَا مُجِيرُ',
    transliteration: 'Allāhumma ajirnā minan-nār yā mujīru yā mujīru yā mujīr.',
    en: 'O Allah, save us from the fire of Hell, O Protector, O Protector, O Protector.',
    reference: 'Sunan an-Nasa’i & Tirmidhi',
    significance: 'Recited with urgency in the final ten nights seeking release from the Fire.',
  },
];

export const RAMADAN_TRACKER_STORAGE_KEY = 'dhikrly_ramadan_tracker_v1';
export const RAMADAN_KHATMAH_STORAGE_KEY = 'dhikrly_ramadan_khatmah_v1';

export function getRamadanTrackerData(): Record<number, RamadanDayRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RAMADAN_TRACKER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveRamadanDayRecord(record: RamadanDayRecord) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRamadanTrackerData();
    existing[record.day] = record;
    window.localStorage.setItem(RAMADAN_TRACKER_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // LocalStorage quota or disabled
  }
}

export function getKhatmahProgress(): KhatmahStored {
  if (typeof window === 'undefined') return { completedJuz: [], completedPages: 0 };
  try {
    const raw = window.localStorage.getItem(RAMADAN_KHATMAH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { completedJuz: [], completedPages: 0 };
  } catch {
    return { completedJuz: [], completedPages: 0 };
  }
}

export function saveKhatmahProgress(data: KhatmahStored) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RAMADAN_KHATMAH_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // LocalStorage
  }
}

// ── Ramadan mode, as mobile/packages/dhikrly_core/lib/src/ramadan_plan.dart ──


function hijriParts(date: Date): { year: number; month: number; day: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).formatToParts(date);
    const get = (t: string) => Number.parseInt(parts.find((p) => p.type === t)?.value ?? '', 10);
    const year = get('year');
    const month = get('month');
    const day = get('day');
    return Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day) ? { year, month, day } : null;
  } catch {
    return null;
  }
}

function utcDay(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m - 1, d));
}

export interface RamadanWhen {
  /** Its Hijri year. */
  year: number;
  /** Today's day of it, or null before it begins. */
  day: number | null;
  /** 29 or 30. */
  length: number;
  /** Its first day, as a UTC midnight. */
  start: Date;
}

/** The Ramadan to show on a local calendar day: this one while it runs, else the next. */
export function ramadanWhen(today: Date): RamadanWhen | null {
  const base = utcDay(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const h = hijriParts(base);
  if (!h) return null;
  const DAY = 86_400_000;
  // Back to the first of Ramaḍān while it runs, else on to it.
  let start: Date;
  if (h.month === 9) {
    start = new Date(base.getTime() - (h.day - 1) * DAY);
  } else {
    let t = base.getTime();
    for (let i = 0; i < 400; i++) {
      t += DAY;
      const p = hijriParts(new Date(t));
      if (p && p.month === 9 && p.day === 1) break;
    }
    start = new Date(t);
  }
  const startParts = hijriParts(start);
  if (!startParts || startParts.month !== 9) return null;
  const after29 = hijriParts(new Date(start.getTime() + 29 * DAY));
  return {
    year: startParts.year,
    day: h.month === 9 ? h.day : null,
    length: after29 && after29.month === 9 ? 30 : 29,
    start,
  };
}

/** Night n begins at Maghrib on day n − 1. The odd nights of the last ten. */
export const ODD_NIGHTS = [21, 23, 25, 27, 29];

export type FastMark = 'none' | 'fasted' | 'missed';

type Tracker = Record<string, Partial<RamadanDayRecord> & { missed?: boolean; hijriYear?: number }>;

/** A day of this year's Ramadan; days saved in another year read as empty. */
export function ramadanDayOf(tracker: unknown, day: number, year: number): Tracker[string] {
  const all = (tracker && typeof tracker === 'object' ? tracker : {}) as Tracker;
  const d = all[String(day)];
  return d && typeof d === 'object' && d.hijriYear === year ? d : {};
}

export function fastMarkOf(d: Tracker[string]): FastMark {
  return d.fasted ? 'fasted' : d.missed ? 'missed' : 'none';
}

/**
 * The tracker and qaḍāʾ after marking a day's fast. Missing a fast adds one
 * to the fasts owed; taking the mark away takes it off again.
 */
export function markFast(
  tracker: unknown,
  qada: QadaState,
  day: number,
  year: number,
  mark: FastMark,
  date?: string,
): { tracker: Tracker; qada: QadaState } {
  const current = ramadanDayOf(tracker, day, year);
  const before = fastMarkOf(current);
  const all: Tracker = { ...((tracker && typeof tracker === 'object' ? tracker : {}) as Tracker) };
  all[String(day)] = {
    prayersCount: 0,
    tarawih: false,
    quranJuz: false,
    sadaqah: false,
    ...current,
    day,
    hijriYear: year,
    fasted: mark === 'fasted',
    missed: mark === 'missed',
    ...((date ?? current.date) ? { date: date ?? current.date } : {}),
  };
  let fasts = Math.max(0, qada.fasts || 0);
  if (before !== 'missed' && mark === 'missed') fasts += 1;
  if (before === 'missed' && mark !== 'missed') fasts = Math.max(0, fasts - 1);
  return { tracker: all, qada: { ...qada, fasts } };
}

/** The tracker with another of a day's fields set, keeping the year. */
export function setRamadanField(tracker: unknown, day: number, year: number, field: string, value: unknown): Tracker {
  const current = ramadanDayOf(tracker, day, year);
  const all: Tracker = { ...((tracker && typeof tracker === 'object' ? tracker : {}) as Tracker) };
  all[String(day)] = {
    day,
    fasted: false,
    prayersCount: 0,
    tarawih: false,
    quranJuz: false,
    sadaqah: false,
    ...current,
    hijriYear: year,
    [field]: value,
  };
  return all;
}

export function saveRamadanTracker(tracker: Tracker) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RAMADAN_TRACKER_STORAGE_KEY, JSON.stringify(tracker));
  } catch {
    // LocalStorage quota or disabled
  }
}

// Khatmah as pages a day.

export const QURAN_PAGES = 604;
export type KhatmahGoal = 'day30' | 'night27' | 'twice';

export interface KhatmahStored {
  completedJuz?: number[];
  completedPages?: number;
  goal?: KhatmahGoal;
  year?: number;
  doneDay?: number | null;
  doneFrom?: number | null;
  doneTo?: number | null;
}

export interface KhatmahDay {
  day: number;
  /** Pages from the start of the plan: 1 to 604, or to 1208 twice. */
  from: number;
  to: number;
}

export interface KhatmahPlan {
  goal: KhatmahGoal;
  total: number;
  read: number;
  endDay: number;
  /** Today's pages, or null once finished. */
  today: KhatmahDay | null;
  doneToday: boolean;
  /** Pages behind an even pace, shared over the days left. */
  behind: number;
  coming: KhatmahDay[];
  finished: boolean;
}

export function khatmahGoalOf(stored: unknown): KhatmahGoal {
  const g = (stored as KhatmahStored | null)?.goal;
  return g === 'night27' || g === 'twice' ? g : 'day30';
}

/** A page of the plan as a page of the muṣḥaf, 1 to 604. */
export function mushafPageOf(planPage: number): number {
  return ((planPage - 1) % QURAN_PAGES) + 1;
}

const num0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : 0);

export function khatmahPlan(stored: unknown, year: number, today: number, length: number): KhatmahPlan {
  const s = (stored && typeof stored === 'object' ? stored : {}) as KhatmahStored;
  const sameYear = s.year === year;
  const goal = khatmahGoalOf(s);
  const total = goal === 'twice' ? QURAN_PAGES * 2 : QURAN_PAGES;
  const endDay = goal === 'night27' ? 26 : length;
  const read = sameYear ? Math.min(total, Math.max(0, num0(s.completedPages))) : 0;
  const day = Math.min(endDay, Math.max(1, today));
  const doneToday = sameYear && num0(s.doneDay) === today && num0(s.doneTo) > 0;

  const comingFrom = (firstDay: number, alreadyRead: number, max = 4): KhatmahDay[] => {
    const out: KhatmahDay[] = [];
    let r = alreadyRead;
    for (let d = firstDay; d <= endDay && out.length < max && r < total; d++) {
      const share = Math.ceil((total - r) / (endDay - d + 1));
      out.push({ day: d, from: r + 1, to: r + share });
      r += share;
    }
    return out;
  };

  if (doneToday) {
    return {
      goal,
      total,
      read,
      endDay,
      today: { day: today, from: num0(s.doneFrom), to: num0(s.doneTo) },
      doneToday: true,
      behind: 0,
      coming: comingFrom(today + 1, read),
      finished: read >= total,
    };
  }
  const days = comingFrom(day, read, 5);
  const expected = Math.floor((total * (day - 1)) / endDay);
  return {
    goal,
    total,
    read,
    endDay,
    today: days[0] ?? null,
    doneToday: false,
    behind: Math.max(0, expected - read),
    coming: days.slice(1),
    finished: read >= total,
  };
}

export function markKhatmahRead(stored: unknown, plan: KhatmahPlan, year: number, today: number): KhatmahStored {
  const base = { ...((stored && typeof stored === 'object' ? stored : {}) as KhatmahStored) };
  if (!plan.today || plan.doneToday) return base;
  return {
    ...base,
    year,
    goal: plan.goal,
    completedPages: plan.today.to,
    doneDay: today,
    doneFrom: plan.today.from,
    doneTo: plan.today.to,
  };
}

export function unmarkKhatmahRead(stored: unknown, plan: KhatmahPlan): KhatmahStored {
  const base = { ...((stored && typeof stored === 'object' ? stored : {}) as KhatmahStored) };
  if (!plan.today || !plan.doneToday) return base;
  return { ...base, completedPages: plan.today.from - 1, doneDay: null, doneFrom: null, doneTo: null };
}

export function withKhatmahGoal(stored: unknown, goal: KhatmahGoal, year: number): KhatmahStored {
  const base = { ...((stored && typeof stored === 'object' ? stored : {}) as KhatmahStored) };
  const sameYear = base.year === year;
  return {
    ...base,
    ...(sameYear ? {} : { completedPages: 0, doneDay: null, doneFrom: null, doneTo: null }),
    year,
    goal,
  };
}
