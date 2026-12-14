/** Today's card layout: which cards show, in what order. */

export type CardId = 'next' | 'salah' | 'tasbih' | 'adhkar' | 'qibla' | 'reminders' | 'quran' | 'sunnah' | 'masjid' | 'qada';

export const CARD_NAMES: Record<CardId, string> = {
  next: 'Next prayer',
  salah: 'Ṣalāh today',
  tasbih: 'Tasbīḥ',
  adhkar: 'Adhkār',
  qibla: 'Qibla',
  reminders: 'Your reminders',
  quran: 'Qur’an',
  sunnah: 'Daily Sunnah',
  masjid: 'Your masjid',
  qada: 'Qaḍāʾ',
};

export const DEFAULT_CARDS: CardId[] = ['next', 'salah', 'tasbih', 'adhkar', 'qibla', 'reminders', 'quran', 'sunnah', 'masjid', 'qada'];
export const TODAY_CARDS_KEY = 'dhikrly_today_cards_v1';

export interface CardLayout {
  order: CardId[];
  hidden: CardId[];
}

/** Known cards only, every card listed once; new cards added later appear at the end. */
export function sanitizeCardLayout(raw: unknown): CardLayout {
  const known = new Set<string>(DEFAULT_CARDS);
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CardLayout, unknown>>;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((c): c is CardId => typeof c === 'string' && known.has(c)) : []);
  const order = [...new Set(list(v.order))];
  for (const c of DEFAULT_CARDS) if (!order.includes(c)) order.push(c);
  return { order, hidden: [...new Set(list(v.hidden))] };
}

