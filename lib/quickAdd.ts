/**
 * Quick add: turn a sentence such as "Read al-Kahf every Friday after Jumuʿah"
 * into a reminder. Pure and synchronous, so it can run on every keystroke.
 *
 * The parser works on an accent-folded copy of the text that keeps every
 * character in place, so the spans it returns index the original text and can
 * be highlighted exactly where the user typed them.
 */
import { ALL_SURAHS } from '@/lib/quranTracker';

export type ReminderCategory = 'quran' | 'tasbih' | 'fast' | 'dua' | 'adhkar' | 'salah' | 'sadaqah' | 'other';
export type PrayerAnchor = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'jumuah';
export type DayPart = 'morning' | 'evening' | 'night';

export type ReminderWhen =
  | { kind: 'prayer'; prayer: PrayerAnchor; relation: 'before' | 'after' }
  | { kind: 'every-prayer' }
  | { kind: 'time'; hour: number; minute: number }
  | { kind: 'part'; part: DayPart };

export type ReminderRepeat =
  | { kind: 'daily' }
  | { kind: 'weekly'; days: number[] } // 0 = Sunday … 6 = Saturday
  | { kind: 'once'; date: string }; // YYYY-MM-DD

export interface Span {
  start: number;
  end: number;
  role: 'what' | 'when' | 'repeat' | 'count';
}

export interface ParsedReminder {
  title: string;
  category: ReminderCategory;
  repeat: ReminderRepeat;
  when: ReminderWhen | null;
  count: number | null;
  surah: number | null;
  spans: Span[];
}

/** Lower-case, strip diacritics and ʿ ʾ ’ one character at a time, keeping length. */
export function foldKeepingLength(text: string): string {
  let out = '';
  for (const ch of text) {
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    const c = /[ʿʾ’'`ʻʼ]/.test(ch) ? "'" : (base[0] ?? ch);
    // Astral characters take two UTF-16 units; pad so indices stay aligned.
    out += c.toLowerCase().padEnd(ch.length, ' ');
  }
  return out;
}

const DAY_WORDS: [RegExp, number][] = [
  [/\bsun(?:day)?s?\b/, 0],
  [/\bmon(?:day)?s?\b/, 1],
  [/\btue(?:s|sday)?s?\b/, 2],
  [/\bwed(?:nesday)?s?\b/, 3],
  [/\bthu(?:rs|rsday)?s?\b/, 4],
  [/\bfri(?:day)?s?\b/, 5],
  [/\bsat(?:urday)?s?\b/, 6],
];

const PRAYER_WORDS: [RegExp, PrayerAnchor][] = [
  [/\b(?:jumu'?ah|jumm?ah|jum'?a|friday prayer)\b/, 'jumuah'],
  [/\b(?:fajr|subh)\b/, 'fajr'],
  [/\b(?:dhuhr|zuhr|duhr|zohar|zuhar)\b/, 'dhuhr'],
  [/\basr\b/, 'asr'],
  [/\b(?:maghrib|magrib)\b/, 'maghrib'],
  [/\b(?:isha|esha|ishaa)\b/, 'isha'],
];

const CATEGORY_WORDS: [RegExp, ReminderCategory][] = [
  [/\b(?:qur'?an|quran|surah|surat|sura|juz'?|ayah|ayat|pages?\b|kahf|yasin|ya-?sin|mulk|baqarah|rahman|waqi'?ah)/, 'quran'],
  [/\b(?:tasbi?h|tasbeeh|subhanallah|alhamdulillah|allahu akbar|dhikr|zikr|istighfar|astaghfirullah|salawat|durood)\b/, 'tasbih'],
  [/\b(?:fast|fasting|sawm|roza|siyam)\b/, 'fast'],
  [/\b(?:adhkar|azkar|athkar)\b/, 'adhkar'],
  [/\b(?:du'?a|dua|duas|supplicat\w*)\b/, 'dua'],
  [/\b(?:sadaqah|sadaqa|charity|give)\b/, 'sadaqah'],
  [/\b(?:pray|prayer|salah|salat|duha|tahajjud|witr|qiyam|sunnah|nafl|rak'?ah)\b/, 'salah'],
];

const pad2 = (n: number) => String(n).padStart(2, '0');
const isoDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Find a surah named in the text ("al-Kahf", "surah 18", "yasin"). */
function findSurah(folded: string, taken: Span[] = []): { number: number; start: number; end: number } | null {
  const free = (start: number, end: number) => !taken.some((t) => start < t.end && end > t.start);
  const byNumber = /\b(?:surah|surat|sura)\s+(\d{1,3})\b/.exec(folded);
  if (byNumber) {
    const n = Number(byNumber[1]);
    if (n >= 1 && n <= 114 && free(byNumber.index, byNumber.index + byNumber[0].length)) return { number: n, start: byNumber.index, end: byNumber.index + byNumber[0].length };
  }
  for (const s of ALL_SURAHS) {
    const key = foldKeepingLength(s.englishName)
      .replace(/^(?:al|an|ar|as|at|ad|adh|az|ash|aal)[- ]/, '')
      .replace(/[^a-z]/g, '');
    if (key.length < 3) continue;
    // Short names (Hud, Qaf, Asr, Fajr…) count only after "surah" or "al-", so "after Asr" stays a prayer.
    const prefix = key.length <= 4 ? '(?:\\b(?:surah|surat|sura)\\s+(?:(?:al|an|ar|as|at|ad|adh|az|ash)[- ])?|\\b(?:al|an|ar|as|at|ad|adh|az|ash)[- ])' : '(?:\\b(?:surah|surat|sura)\\s+)?(?:\\b(?:al|an|ar|as|at|ad|adh|az|ash)[- ]?)?';
    const re = new RegExp(`${prefix}\\b${key.split('').join("[-' ]?")}\\b`, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(folded))) {
      if (free(m.index, m.index + m[0].length)) return { number: s.number, start: m.index, end: m.index + m[0].length };
    }
  }
  return null;
}

export function parseQuickAdd(text: string, now = new Date()): ParsedReminder {
  const folded = foldKeepingLength(text);
  const spans: Span[] = [];
  const mark = (start: number, end: number, role: Span['role']) => spans.push({ start, end, role });

  // ── When: prayer anchor, every prayer, clock time, part of day ──
  let when: ReminderWhen | null = null;
  const every = /\b(?:after|following)\s+(?:every|each|all(?:\s+(?:the|my))?|all five|the five)\s+(?:salah|salat|prayers?|namaz|fard)\b/.exec(folded);
  if (every) {
    when = { kind: 'every-prayer' };
    mark(every.index, every.index + every[0].length, 'when');
  }
  if (!when) {
    for (const [re, prayer] of PRAYER_WORDS) {
      const rel = new RegExp(`\\b(after|before|at)\\s+(?:the\\s+)?${re.source}`).exec(folded);
      if (rel) {
        when = { kind: 'prayer', prayer, relation: rel[1] === 'before' ? 'before' : 'after' };
        mark(rel.index, rel.index + rel[0].length, 'when');
        break;
      }
    }
  }
  if (!when) {
    const t = /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?=\s|$|[,.!])/.exec(folded);
    const hasAt = t && /\bat\s+\d/.test(t[0]);
    if (t && (hasAt || t[2] || t[3])) {
      let hour = Number(t[1]);
      const minute = t[2] ? Number(t[2]) : 0;
      const ap = t[3]?.replace(/\./g, '');
      if (hour <= 23 && minute <= 59) {
        if (ap === 'pm' && hour < 12) hour += 12;
        else if (ap === 'am' && hour === 12) hour = 0;
        else if (!ap && hour >= 1 && hour <= 6) hour += 12; // "at 5" means 5 PM, not 5 AM
        when = { kind: 'time', hour, minute };
        mark(t.index, t.index + t[0].length, 'when');
      }
    }
  }
  if (!when) {
    const part = /\b(?:every\s+|each\s+|in the\s+|this\s+)?(morning|evening|night|tonight|before (?:bed|sleep|sleeping))\b/.exec(folded);
    if (part) {
      const word = part[1];
      when = { kind: 'part', part: word === 'morning' ? 'morning' : word === 'evening' ? 'evening' : 'night' };
      mark(part.index, part.index + part[0].length, 'when');
    }
  }

  // ── Repeat: every day, weekdays, named days, today / tomorrow ──
  let repeat: ReminderRepeat | null = null;
  const daily = /\b(?:every\s*day|everyday|each day|daily|every (?:morning|evening|night))\b/.exec(folded);
  if (daily || when?.kind === 'every-prayer') {
    repeat = { kind: 'daily' };
    if (daily && !spans.some((s) => s.start <= daily.index && s.end >= daily.index + daily[0].length)) {
      mark(daily.index, daily.index + daily[0].length, 'repeat');
    }
  }
  if (!repeat) {
    const weekdays = /\b(?:every\s+)?(weekdays|weekends)\b/.exec(folded);
    if (weekdays) {
      repeat = { kind: 'weekly', days: weekdays[1] === 'weekdays' ? [1, 2, 3, 4, 5] : [0, 6] };
      mark(weekdays.index, weekdays.index + weekdays[0].length, 'repeat');
    }
  }
  if (!repeat) {
    const found: { day: number; start: number; end: number }[] = [];
    for (const [re, day] of DAY_WORDS) {
      const g = new RegExp(re.source, 'g');
      let m: RegExpExecArray | null;
      while ((m = g.exec(folded))) {
        // "after Jumuʿah" already covers Friday; "friday prayer" is a prayer, not a day.
        if (spans.some((s) => m!.index >= s.start && m!.index < s.end)) continue;
        found.push({ day, start: m.index, end: m.index + m[0].length });
      }
    }
    if (found.length) {
      found.sort((a, b) => a.start - b.start);
      let start = found[0].start;
      const end = found[found.length - 1].end;
      const lead = /\b(every|each|on)\s+$/.exec(folded.slice(0, start));
      if (lead) start -= lead[0].length;
      const recurring = /\bevery|each\b/.test(lead?.[0] ?? '') || /s\b/.test(text.slice(found[0].start, found[0].end)) || found.length > 1;
      const days = [...new Set(found.map((f) => f.day))].sort((a, b) => a - b);
      if (recurring) repeat = { kind: 'weekly', days };
      else {
        const diff = (days[0] - now.getDay() + 7) % 7 || 7;
        repeat = { kind: 'once', date: isoDate(addDays(now, diff)) };
      }
      mark(start, end, 'repeat');
    }
  }
  if (!repeat && when?.kind === 'prayer' && when.prayer === 'jumuah') {
    repeat = { kind: 'weekly', days: [5] };
  }
  if (!repeat) {
    const rel = /\b(today|tonight|tomorrow)\b/.exec(folded);
    if (rel) {
      repeat = { kind: 'once', date: isoDate(addDays(now, rel[1] === 'tomorrow' ? 1 : 0)) };
      mark(rel.index, rel.index + rel[0].length, 'repeat');
      if (rel[1] === 'tonight' && !when) when = { kind: 'part', part: 'night' };
    }
  }
  if (!repeat) {
    // A habit tied to a prayer or part of the day repeats daily; a clock time is a one-off today.
    repeat = when && when.kind !== 'time' ? { kind: 'daily' } : { kind: 'once', date: isoDate(now) };
  }

  // ── Count: "33 tasbīḥ", "100 times", "3x", "2 pages" ──
  let count: number | null = null;
  const c = /\b(\d{1,4})\s*(?:x\b|times\b|×)/.exec(folded) ?? /\b(\d{1,4})\s+(?=tasbi|tasbeeh|subhanallah|istighfar|astaghfirullah|salawat|durood|dhikr|zikr|pages?\b|ayah|ayat|rak)/.exec(folded);
  if (c && !spans.some((s) => c.index >= s.start && c.index < s.end)) {
    count = Number(c[1]);
    mark(c.index, c.index + c[1].length + (/x|times|×/.test(c[0]) ? c[0].length - c[1].length : 0), 'count');
  }

  // ── What: category and surah ──
  let category: ReminderCategory = 'other';
  const surah = findSurah(folded, spans);
  if (surah) {
    category = 'quran';
    mark(surah.start, surah.end, 'what');
  }
  if (category === 'other') {
    for (const [re, cat] of CATEGORY_WORDS) {
      const m = re.exec(folded);
      if (m && !spans.some((s) => m.index >= s.start && m.index < s.end)) {
        category = cat;
        mark(m.index, m.index + m[0].length, 'what');
        break;
      }
    }
  }
  if (repeat.kind === 'weekly' && category === 'other' && /\bfast/.test(folded)) category = 'fast';

  // ── Title: the sentence without its timing words ──
  let title = text;
  for (const s of [...spans].filter((x) => x.role === 'when' || x.role === 'repeat').sort((a, b) => b.start - a.start)) {
    title = title.slice(0, s.start) + title.slice(s.end);
  }
  title = title
    .replace(/\b(?:remind me to|remind me|reminder to)\b/i, '')
    .replace(/\s+(?:and|on|every|each|at|after|before)\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim()
    .replace(/^[,.\s]+|[,.\s]+$/g, '');
  title = title ? title[0].toUpperCase() + title.slice(1) : '';

  spans.sort((a, b) => a.start - b.start);
  return { title, category, repeat, when, count, surah: surah?.number ?? null, spans };
}

// ── Human-readable labels for the "understood" chips ──

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const PRAYER_NAME: Record<PrayerAnchor, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
  jumuah: 'Jumuʿah',
};
export const CATEGORY_LABEL: Record<ReminderCategory, string> = {
  quran: 'Qur’an',
  tasbih: 'Tasbīḥ',
  fast: 'Fasting',
  dua: 'Duʿā',
  adhkar: 'Adhkār',
  salah: 'Ṣalāh',
  sadaqah: 'Ṣadaqah',
  other: 'Reminder',
};

export function repeatLabel(r: ReminderRepeat, now = new Date()): string {
  if (r.kind === 'daily') return 'Every day';
  if (r.kind === 'weekly') {
    const d = r.days;
    if (d.length === 7) return 'Every day';
    if (d.join() === '1,2,3,4,5') return 'Weekdays';
    if (d.join() === '0,6') return 'Weekends';
    if (d.length === 1) return `Every ${DAY_LONG[d[0]]}`;
    return d.map((x) => DAY_SHORT[x]).join(' & ');
  }
  const today = isoDate(now);
  if (r.date === today) return 'Today';
  if (r.date === isoDate(addDays(now, 1))) return 'Tomorrow';
  const [y, m, day] = r.date.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function whenLabel(w: ReminderWhen | null): string | null {
  if (!w) return null;
  if (w.kind === 'every-prayer') return 'After every ṣalāh';
  if (w.kind === 'prayer') return `${w.relation === 'before' ? 'Before' : 'After'} ${PRAYER_NAME[w.prayer]}`;
  if (w.kind === 'part') return w.part === 'morning' ? 'Morning' : w.part === 'evening' ? 'Evening' : 'Night';
  const h12 = w.hour % 12 || 12;
  return `${h12}:${pad2(w.minute)} ${w.hour < 12 ? 'AM' : 'PM'}`;
}

export function categoryLabel(p: Pick<ParsedReminder, 'category' | 'surah'>): string {
  if (p.category === 'quran' && p.surah) {
    const s = ALL_SURAHS.find((x) => x.number === p.surah);
    return `Qur’an · Sūrah ${p.surah}${s ? ` ${s.englishName}` : ''}`;
  }
  return CATEGORY_LABEL[p.category];
}

/** Examples shown under the bar; each one parses into something useful. */
export const QUICK_ADD_EXAMPLES = [
  'Read al-Kahf every Friday after Jumuʿah',
  '33 tasbīḥ after every ṣalāh',
  'Fast Monday and Thursday',
  'Duʿā for my exam tomorrow at 8',
  'Read Yā-Sīn after Fajr',
  'Morning adhkār every morning',
];
