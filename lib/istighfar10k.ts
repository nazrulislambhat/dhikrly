/**
 * lib/istighfar10k.ts
 *
 * Dedicated domain logic and offline-first storage for the 10,000 Istighfar
 * Sanctuary practice and its authenticated virtues from Qur'an and Sunnah.
 */

import { supabase, hasSupabaseConfig } from '@/lib/supabase';

export const ISTIGHFAR_10K_STORAGE_KEY = 'dhikrly_10k_istighfar_v1';
export const ISTIGHFAR_10K_EVENT = 'dhikrly:10k-istighfar-updated';
export const ISTIGHFAR_TARGET = 10_000;

export const HARDENED_LOCK_STORAGE_KEY = 'dhikrly_hardened_10k_lock_v1';
export const HARDENED_LOCK_EVENT = 'dhikrly:hardened-10k-lock-updated';
export const HARDENED_LOCK_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours fixed (120 mins)
export const HARDENED_LOCK_MIN_DURATION_MS = 90 * 60 * 1000; // 1.5 hours minimum (90 mins)

export interface HardenedLockState {
  isActive: boolean;
  startedAt: number;        // Epoch ms when user started the session
  durationMs: number;       // Fixed at 2 hours = 7,200,000 ms
  expiresAt: number;        // startedAt + durationMs
  target: number;           // 10,000
  initialCount: number;     // Count when locked session began
  minDurationMs: number;    // 1.5 hours = 5,400,000 ms
  exitReason: 'completed' | 'timeout' | null;
  exitedAt: number | null;
}

export interface HardenedLockStatus {
  isLocked: boolean;
  reason: 'active' | 'completed' | 'timeout' | 'idle';
  remainingMs: number;
  elapsedMs: number;
  isPastMinDuration: boolean;
  lockState: HardenedLockState | null;
}

export interface IstighfarFormula {
  id: string;
  name: string;
  ar: string;
  transliteration: string;
  en: string;
  hadithNote: string;
}

export const ISTIGHFAR_FORMULAS: readonly IstighfarFormula[] = [
  {
    id: 'astaghfirullah',
    name: 'Astaghfirullāh (Short & Frequent)',
    ar: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    en: 'I seek forgiveness from Allah.',
    hadithNote: 'The concise prophetic remembrance for continuous recitation throughout the day.',
  },
  {
    id: 'wa-atubu-ilayh',
    name: 'Astaghfirullāha wa Atūbu Ilayh',
    ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    transliteration: 'Astaghfirullāha wa atūbu ilayh',
    en: 'I seek forgiveness from Allah and I repent to Him.',
    hadithNote: 'Recited by the Prophet ﷺ more than 70 to 100 times daily (Sahih al-Bukhari & Muslim).',
  },
  {
    id: 'rabbi-ghfir-li',
    name: 'Rabbi-ghfir Lī wa Tub ‘Alayya',
    ar: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ',
    transliteration: 'Rabbi-ghfir lī wa tub ‘alayya innaka Antat-Tawwābur-Raḥīm',
    en: 'My Lord, forgive me and accept my repentance; indeed You are the Accepter of repentance, the Merciful.',
    hadithNote: 'Counted from the Prophet ﷺ 100 times in a single sitting (Abu Dawud & Tirmidhi).',
  },
];

export interface IstighfarVirtue {
  id: string;
  source: string;
  arabic?: string;
  text: string;
  benefit: string;
  category: 'quran' | 'hadith' | 'athar';
}

export const ISTIGHFAR_VIRTUES: readonly IstighfarVirtue[] = [
  {
    id: 'surah-nuh',
    source: 'Noble Qur’an · Surah Nūḥ (71:10–12)',
    arabic: 'فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا • يُرْسِلِ السَّمَاءَ عَلَيْكُمْ مِدْرَارًا • وَيُمْدِدْكُمْ بِأَمْوَالٍ وَبَنِينَ وَيَجْعَلْ لَكُمْ جَنَّاتٍ وَيَجْعَلْ لَكُمْ أَنْهَارًا',
    text: '“Ask forgiveness of your Lord; indeed, He is ever a Perpetual Forgiver. He will send [rain from] the sky upon you in showers, and give you increase in wealth and children and provide for you gardens and rivers.”',
    benefit: 'Opening the gates of Rizq (sustenance), righteous offspring, rainfall, and blessing in wealth.',
    category: 'quran',
  },
  {
    id: 'hadith-relief',
    source: 'Prophetic Sunnah · Sunan Abī Dāwūd & Ibn Mājah',
    arabic: 'مَنْ لَزِمَ الاِسْتِغْفَارَ جَعَلَ اللَّهُ لَهُ مِنْ كُلِّ هَمٍّ فَرَجًا، وَمِنْ كُلِّ ضِيقٍ مَخْرَجًا، وَرَزَقَهُ مِنْ حَيْثُ لاَ يَحْتَسِبُ',
    text: 'The Messenger of Allah ﷺ said: “Whoever constantly seeks forgiveness, Allah will appoint for him relief from every worry, a way out of every difficulty, and will provide for him from where he does not expect.”',
    benefit: 'Immediate relief from mental anxiety, opening doors during hardship, and uncalculated provision.',
    category: 'hadith',
  },
  {
    id: 'surah-anfal',
    source: 'Noble Qur’an · Surah Al-Anfāl (8:33)',
    arabic: 'وَمَا كَانَ اللَّهُ مُعَذِّبَهُمْ وَهُمْ يَسْتَغْفِرُونَ',
    text: '“And Allah would not punish them while they seek forgiveness.”',
    benefit: 'Divine protection against worldly calamities, punishment, and trials.',
    category: 'quran',
  },
  {
    id: 'surah-hud',
    source: 'Noble Qur’an · Surah Hūd (11:52)',
    arabic: 'وَيَا قَوْمِ اسْتَغْفِرُوا رَبَّكُمْ ثُمَّ تُوبُوا إِلَيْهِ يُرْسِلِ السَّمَاءَ عَلَيْكُمْ مِدْرَارًا وَيَزِدْكُمْ قُوَّةً إِلَىٰ قُوَّتِكُمْ',
    text: '“O my people, ask forgiveness of your Lord and then repent to Him; He will send rain upon you in abundance and increase you in strength added to your strength.”',
    benefit: 'Renewed physical vitality, spiritual resilience, and multiplied fortitude.',
    category: 'quran',
  },
  {
    id: 'ahmad-baker',
    source: 'Historical Athar · Imam Aḥmad ibn Ḥanbal & The Baker',
    text: 'Imam Ahmad once stayed the night unrecognized in a baker’s shop in Baghdad. He noticed the baker reciting Istighfar continuously with every knead of dough. When Imam Ahmad asked him what fruits he had seen, the baker replied: “By Allah, there is not a single supplication I ever made except that Allah answered it—except one: to meet Imam Ahmad ibn Hanbal.” Imam Ahmad wept and said: “Allah has brought me to you by force!”',
    benefit: 'The extraordinary power of habitual Istighfar to guarantee answered prayers.',
    category: 'athar',
  },
] as const;

export interface IstighfarMilestone {
  count: number;
  pct: number;
  title: string;
  titleAr: string;
  reflection: string;
}

export const ISTIGHFAR_MILESTONES: readonly IstighfarMilestone[] = [
  {
    count: 1_000,
    pct: 10,
    title: 'Dawn of Forgiveness',
    titleAr: 'فجر المغفرة',
    reflection: '1,000 Istighfār reached. Your heart begins shedding accumulated spiritual heaviness.',
  },
  {
    count: 2_500,
    pct: 25,
    title: 'Quarter Sanctuary',
    titleAr: 'ربع الورد',
    reflection: '2,500 Istighfār completed. Serenity begins settling into the tongue and chest.',
  },
  {
    count: 5_000,
    pct: 50,
    title: 'Midpoint of Mercy',
    titleAr: 'نصف المسير',
    reflection: '5,000 Istighfār reached. Halfway through the 10k journey—may Allah open doors of relief.',
  },
  {
    count: 7_500,
    pct: 75,
    title: 'Gates of Relief',
    titleAr: 'أبواب الفرج',
    reflection: '7,500 Istighfār reached. Stand steadfast as you approach the pinnacle of the devotion.',
  },
  {
    count: 10_000,
    pct: 100,
    title: '10,000 Completed · Alḥamdulillāh',
    titleAr: 'تمام المغفرة',
    reflection: 'Māshā’Allāh! 10,000 Istighfār accomplished. May Allah accept every breath, forgive every slip, and shower your life with Barakah.',
  },
] as const;

export interface Istighfar10kState {
  count: number;
  target: number;
  completedRounds: number;
  selectedFormulaId: string;
  dailyHistory: Record<string, number>;
  history: number[]; // stack of recent deltas for undo
  lastUpdated: string;
  completedAt: string | null;
}

export const DEFAULT_ISTIGHFAR_10K_STATE: Istighfar10kState = {
  count: 0,
  target: ISTIGHFAR_TARGET,
  completedRounds: 0,
  selectedFormulaId: 'astaghfirullah',
  dailyHistory: {},
  history: [],
  lastUpdated: new Date().toISOString(),
  completedAt: null,
};

function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sanitizeIstighfar10kState(raw: unknown): Istighfar10kState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ISTIGHFAR_10K_STATE };
  }
  const obj = raw as Partial<Istighfar10kState>;
  const count = Number.isSafeInteger(obj.count) && Number(obj.count) >= 0 ? Number(obj.count) : 0;
  const target = Number.isSafeInteger(obj.target) && Number(obj.target) > 0 ? Number(obj.target) : ISTIGHFAR_TARGET;
  const completedRounds =
    Number.isSafeInteger(obj.completedRounds) && Number(obj.completedRounds) >= 0
      ? Number(obj.completedRounds)
      : Math.floor(count / target);

  const formulaId = ISTIGHFAR_FORMULAS.some((f) => f.id === obj.selectedFormulaId)
    ? (obj.selectedFormulaId as string)
    : DEFAULT_ISTIGHFAR_10K_STATE.selectedFormulaId;

  const dailyHistory =
    obj.dailyHistory && typeof obj.dailyHistory === 'object' && !Array.isArray(obj.dailyHistory)
      ? (obj.dailyHistory as Record<string, number>)
      : {};

  const history = Array.isArray(obj.history)
    ? obj.history.filter((n): n is number => Number.isSafeInteger(n) && n > 0).slice(-30)
    : [];

  return {
    count,
    target,
    completedRounds,
    selectedFormulaId: formulaId,
    dailyHistory,
    history,
    lastUpdated: typeof obj.lastUpdated === 'string' ? obj.lastUpdated : new Date().toISOString(),
    completedAt: typeof obj.completedAt === 'string' ? obj.completedAt : null,
  };
}

let inMemoryState: Istighfar10kState | null = null;
let saveDebounceTimer: ReturnType<typeof setTimeout> | null = null;

export function resetIstighfar10kCache(): void {
  inMemoryState = null;
  if (saveDebounceTimer) {
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = null;
  }
}

export function loadIstighfar10kState(): Istighfar10kState {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return inMemoryState ? { ...inMemoryState } : { ...DEFAULT_ISTIGHFAR_10K_STATE };
  }
  if (saveDebounceTimer && inMemoryState) {
    return inMemoryState;
  }
  try {
    const raw = localStorage.getItem(ISTIGHFAR_10K_STORAGE_KEY);
    if (!raw) {
      inMemoryState = { ...DEFAULT_ISTIGHFAR_10K_STATE };
      return inMemoryState;
    }
    const parsed = JSON.parse(raw) as unknown;
    inMemoryState = sanitizeIstighfar10kState(parsed);
    return inMemoryState;
  } catch {
    inMemoryState = { ...DEFAULT_ISTIGHFAR_10K_STATE };
    return inMemoryState;
  }
}

export function flushIstighfar10kState(): void {
  if (!saveDebounceTimer || !inMemoryState) return;
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = null;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(ISTIGHFAR_10K_STORAGE_KEY, JSON.stringify(inMemoryState));
      window.dispatchEvent(new CustomEvent(ISTIGHFAR_10K_EVENT, { detail: inMemoryState }));
    } catch {
      // ignore
    }
  }
}

// Ensure pending state is flushed before tab close or navigation
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    flushIstighfar10kState();
  });
  window.addEventListener('pagehide', () => {
    flushIstighfar10kState();
  });
}

export function saveIstighfar10kState(state: Istighfar10kState, immediate = true): Istighfar10kState {
  const clean = sanitizeIstighfar10kState(state);
  inMemoryState = clean;

  if (immediate) {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ISTIGHFAR_10K_STORAGE_KEY, JSON.stringify(clean));
        window.dispatchEvent(new CustomEvent(ISTIGHFAR_10K_EVENT, { detail: clean }));
      } catch {
        // ignore storage errors
      }
    }
  } else {
    // Debounce rapid tapping: update in-memory state instantly, batch disk serialization & event dispatches
    if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(() => {
      saveDebounceTimer = null;
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && inMemoryState) {
        try {
          localStorage.setItem(ISTIGHFAR_10K_STORAGE_KEY, JSON.stringify(inMemoryState));
          window.dispatchEvent(new CustomEvent(ISTIGHFAR_10K_EVENT, { detail: inMemoryState }));
        } catch {
          // ignore
        }
      }
    }, 150);
  }
  return clean;
}

export function incrementIstighfar10k(delta: number): {
  state: Istighfar10kState;
  reachedMilestone: IstighfarMilestone | null;
  justCompleted: boolean;
} {
  const current = loadIstighfar10kState();
  const safeDelta = Math.max(1, Math.min(1000, Math.floor(delta || 1)));
  const prevCount = current.count;
  const newCount = prevCount + safeDelta;
  const today = getTodayKey();
  const todayPrev = current.dailyHistory[today] || 0;

  const justCompleted = prevCount < current.target && newCount >= current.target;
  const completedAt = justCompleted ? new Date().toISOString() : current.completedAt;
  const completedRounds = (current.completedRounds || 0) + (justCompleted ? 1 : 0);

  const nextState: Istighfar10kState = {
    ...current,
    count: newCount,
    completedRounds,
    dailyHistory: {
      ...current.dailyHistory,
      [today]: todayPrev + safeDelta,
    },
    history: [...current.history, safeDelta].slice(-30),
    lastUpdated: new Date().toISOString(),
    completedAt,
  };

  const reachedMilestone =
    ISTIGHFAR_MILESTONES.find(
      (m) => prevCount < m.count && newCount >= m.count,
    ) ?? null;

  // Immediate save on milestone or completion; debounced on regular rapid tap bursts
  const shouldSaveImmediately = justCompleted || reachedMilestone !== null;
  saveIstighfar10kState(nextState, shouldSaveImmediately);

  // Synchronize hardened lock if active
  try {
    const lock = getHardenedLockState();
    if (lock && lock.isActive && newCount >= lock.target) {
      checkHardenedLock(newCount);
    }
  } catch {
    // ignore
  }

  return {
    state: nextState,
    reachedMilestone,
    justCompleted,
  };
}

export function undoIstighfar10k(): Istighfar10kState {
  const current = loadIstighfar10kState();
  if (current.history.length === 0 || current.count <= 0) {
    return current;
  }

  const lastDelta = current.history[current.history.length - 1] ?? 1;
  const nextHistory = current.history.slice(0, -1);
  const newCount = Math.max(0, current.count - lastDelta);
  const today = getTodayKey();
  const todayCurrent = current.dailyHistory[today] || 0;
  const todayUpdated = Math.max(0, todayCurrent - lastDelta);

  const nextState: Istighfar10kState = {
    ...current,
    count: newCount,
    dailyHistory: {
      ...current.dailyHistory,
      [today]: todayUpdated,
    },
    history: nextHistory,
    completedAt: newCount >= current.target ? current.completedAt : null,
    lastUpdated: new Date().toISOString(),
  };

  return saveIstighfar10kState(nextState);
}

export function resetIstighfar10k(): Istighfar10kState {
  const current = loadIstighfar10kState();
  const nextState: Istighfar10kState = {
    ...current,
    count: 0,
    history: [],
    completedAt: null,
    lastUpdated: new Date().toISOString(),
  };
  return saveIstighfar10kState(nextState);
}

export function setIstighfar10kFormula(formulaId: string): Istighfar10kState {
  const current = loadIstighfar10kState();
  if (!ISTIGHFAR_FORMULAS.some((f) => f.id === formulaId)) {
    return current;
  }
  const nextState: Istighfar10kState = {
    ...current,
    selectedFormulaId: formulaId,
    lastUpdated: new Date().toISOString(),
  };
  return saveIstighfar10kState(nextState);
}

export function subscribeIstighfar10k(
  listener: (state: Istighfar10kState) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = (e: Event) => {
    const custom = e as CustomEvent<Istighfar10kState>;
    if (custom.detail) {
      listener(custom.detail);
    } else {
      listener(loadIstighfar10kState());
    }
  };
  window.addEventListener(ISTIGHFAR_10K_EVENT, handler);
  return () => {
    window.removeEventListener(ISTIGHFAR_10K_EVENT, handler);
  };
}

/**
 * Merges local and remote Istighfār 10k state non-destructively.
 * Protects user progress by taking max count and merging daily logs.
 */
export function mergeIstighfar10kState(
  local: Istighfar10kState,
  remote: Istighfar10kState | null | undefined,
): Istighfar10kState {
  if (!remote) return local;
  const cleanRemote = sanitizeIstighfar10kState(remote);
  const cleanLocal = sanitizeIstighfar10kState(local);

  const count = Math.max(cleanLocal.count, cleanRemote.count);
  const completedRounds = Math.max(cleanLocal.completedRounds, cleanRemote.completedRounds);

  const mergedDailyHistory: Record<string, number> = { ...cleanRemote.dailyHistory };
  for (const [date, val] of Object.entries(cleanLocal.dailyHistory)) {
    mergedDailyHistory[date] = Math.max(mergedDailyHistory[date] || 0, val);
  }

  const remoteTime = new Date(cleanRemote.lastUpdated).getTime();
  const localTime = new Date(cleanLocal.lastUpdated).getTime();
  const selectedFormulaId =
    remoteTime > localTime ? cleanRemote.selectedFormulaId : cleanLocal.selectedFormulaId;

  return {
    count,
    target: ISTIGHFAR_TARGET,
    completedRounds,
    selectedFormulaId,
    dailyHistory: mergedDailyHistory,
    history: cleanLocal.history,
    lastUpdated: new Date().toISOString(),
    completedAt: cleanLocal.completedAt || cleanRemote.completedAt,
  };
}

/**
 * Pushes 10,000 Istighfār state to Supabase.
 * Dual-layered for zero data loss:
 * 1. Upserts into `user_data` streak JSON payload.
 * 2. Fallback to `supabase.auth.updateUser` metadata.
 */
export async function pushIstighfar10kToSupabase(
  userId: string,
  state: Istighfar10kState,
): Promise<boolean> {
  if (!hasSupabaseConfig || !userId) return false;
  try {
    const { data: existingUser } = await supabase
      .from('user_data')
      .select('streak')
      .eq('user_id', userId)
      .maybeSingle();

    const existingStreak = (existingUser?.streak as Record<string, unknown>) || {};
    const updatedStreak = {
      ...existingStreak,
      istighfar_10k: state,
    };

    const { error: userError } = await supabase
      .from('user_data')
      .upsert(
        {
          user_id: userId,
          streak: updatedStreak,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (userError) {
      console.warn('Could not sync istighfar_10k to user_data:', userError.message);
    }

    // Also update account metadata fallback
    try {
      await supabase.auth.updateUser({
        data: {
          istighfar_10k: state,
          istighfar_10k_updated_at: new Date().toISOString(),
        },
      });
    } catch {
      // ignore metadata errors
    }

    return true;
  } catch (err) {
    console.error('pushIstighfar10kToSupabase exception:', err);
    return false;
  }
}

/**
 * Pulls remote 10k Istighfār data from Supabase.
 */
export async function pullIstighfar10kFromSupabase(
  userId: string,
): Promise<Istighfar10kState | null> {
  if (!hasSupabaseConfig || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('user_data')
      .select('streak')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.warn('Could not pull istighfar_10k from user_data:', error.message);
      return null;
    }

    const rawStreak = data?.streak as Record<string, unknown> | null;
    if (rawStreak?.istighfar_10k) {
      return sanitizeIstighfar10kState(rawStreak.istighfar_10k);
    }
    return null;
  } catch (err) {
    console.error('pullIstighfar10kFromSupabase exception:', err);
    return null;
  }
}

/* ─────────────────────────────────────────────
   HARDENED 10K LOCK MODE DOMAIN LOGIC
   Strict 2-hour, distraction-free sanctuary lock.
   Lock only lifts on:
   1. 10,000 completions reached
   2. 2 hours elapse
───────────────────────────────────────────── */

export function sanitizeHardenedLockState(raw: unknown): HardenedLockState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<HardenedLockState>;
  if (typeof obj.startedAt !== 'number' || !Number.isFinite(obj.startedAt)) return null;

  const durationMs = HARDENED_LOCK_DURATION_MS;
  const minDurationMs = HARDENED_LOCK_MIN_DURATION_MS;
  const startedAt = obj.startedAt;
  const expiresAt = obj.expiresAt && Number.isFinite(obj.expiresAt) ? obj.expiresAt : startedAt + durationMs;
  const target = Number.isSafeInteger(obj.target) && Number(obj.target) > 0 ? Number(obj.target) : ISTIGHFAR_TARGET;
  const initialCount = Number.isSafeInteger(obj.initialCount) && Number(obj.initialCount) >= 0 ? Number(obj.initialCount) : 0;
  const isActive = Boolean(obj.isActive);
  const exitReason = obj.exitReason === 'completed' || obj.exitReason === 'timeout' ? obj.exitReason : null;
  const exitedAt = typeof obj.exitedAt === 'number' && Number.isFinite(obj.exitedAt) ? obj.exitedAt : null;

  return {
    isActive,
    startedAt,
    durationMs,
    expiresAt,
    target,
    initialCount,
    minDurationMs,
    exitReason,
    exitedAt,
  };
}

export function getHardenedLockState(): HardenedLockState | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(HARDENED_LOCK_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeHardenedLockState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveHardenedLockState(lock: HardenedLockState | null): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }
  try {
    if (lock) {
      localStorage.setItem(HARDENED_LOCK_STORAGE_KEY, JSON.stringify(lock));
    } else {
      localStorage.removeItem(HARDENED_LOCK_STORAGE_KEY);
    }
    const now = Date.now();
    const status: HardenedLockStatus = lock
      ? {
          isLocked: lock.isActive,
          reason: lock.exitReason || (lock.isActive ? 'active' : 'idle'),
          remainingMs: Math.max(0, lock.expiresAt - now),
          elapsedMs: Math.max(0, (lock.exitedAt || now) - lock.startedAt),
          isPastMinDuration: (now - lock.startedAt) >= lock.minDurationMs,
          lockState: lock,
        }
      : {
          isLocked: false,
          reason: 'idle',
          remainingMs: 0,
          elapsedMs: 0,
          isPastMinDuration: false,
          lockState: null,
        };
    window.dispatchEvent(new CustomEvent(HARDENED_LOCK_EVENT, { detail: status }));
  } catch {
    // ignore storage errors
  }
}

export function startHardenedLock(currentCount: number): HardenedLockState {
  const now = Date.now();
  const newLock: HardenedLockState = {
    isActive: true,
    startedAt: now,
    durationMs: HARDENED_LOCK_DURATION_MS,
    expiresAt: now + HARDENED_LOCK_DURATION_MS,
    target: ISTIGHFAR_TARGET,
    initialCount: Math.max(0, Math.floor(currentCount || 0)),
    minDurationMs: HARDENED_LOCK_MIN_DURATION_MS,
    exitReason: null,
    exitedAt: null,
  };
  saveHardenedLockState(newLock);
  return newLock;
}

export function checkHardenedLock(currentCount?: number): HardenedLockStatus {
  const lock = getHardenedLockState();
  if (!lock) {
    return {
      isLocked: false,
      reason: 'idle',
      remainingMs: 0,
      elapsedMs: 0,
      isPastMinDuration: false,
      lockState: null,
    };
  }

  // Already exited and waiting for user dismissal
  if (lock.exitReason) {
    const elapsedMs = Math.max(0, (lock.exitedAt || Date.now()) - lock.startedAt);
    return {
      isLocked: false,
      reason: lock.exitReason,
      remainingMs: 0,
      elapsedMs,
      isPastMinDuration: elapsedMs >= lock.minDurationMs,
      lockState: lock,
    };
  }

  if (!lock.isActive) {
    return {
      isLocked: false,
      reason: 'idle',
      remainingMs: 0,
      elapsedMs: 0,
      isPastMinDuration: false,
      lockState: null,
    };
  }

  const now = Date.now();
  const count = typeof currentCount === 'number' ? currentCount : loadIstighfar10kState().count;

  // Condition 1: 10,000 Astaghfar target reached!
  if (count >= lock.target) {
    const elapsedMs = Math.max(0, now - lock.startedAt);
    const updated: HardenedLockState = {
      ...lock,
      isActive: false,
      exitReason: 'completed',
      exitedAt: now,
    };
    saveHardenedLockState(updated);
    return {
      isLocked: false,
      reason: 'completed',
      remainingMs: 0,
      elapsedMs,
      isPastMinDuration: elapsedMs >= lock.minDurationMs,
      lockState: updated,
    };
  }

  // Condition 2: 2 hours have elapsed!
  if (now >= lock.expiresAt) {
    const updated: HardenedLockState = {
      ...lock,
      isActive: false,
      exitReason: 'timeout',
      exitedAt: lock.expiresAt,
    };
    saveHardenedLockState(updated);
    return {
      isLocked: false,
      reason: 'timeout',
      remainingMs: 0,
      elapsedMs: lock.durationMs,
      isPastMinDuration: true,
      lockState: updated,
    };
  }

  // Active locked session
  const remainingMs = Math.max(0, lock.expiresAt - now);
  const elapsedMs = Math.max(0, now - lock.startedAt);
  return {
    isLocked: true,
    reason: 'active',
    remainingMs,
    elapsedMs,
    isPastMinDuration: elapsedMs >= lock.minDurationMs,
    lockState: lock,
  };
}

export function dismissHardenedLockExit(): void {
  saveHardenedLockState(null);
}

export function subscribeHardenedLock(
  listener: (status: HardenedLockStatus) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = (e: Event) => {
    const custom = e as CustomEvent<HardenedLockStatus>;
    if (custom.detail) {
      listener(custom.detail);
    } else {
      listener(checkHardenedLock());
    }
  };
  window.addEventListener(HARDENED_LOCK_EVENT, handler);
  return () => {
    window.removeEventListener(HARDENED_LOCK_EVENT, handler);
  };
}
