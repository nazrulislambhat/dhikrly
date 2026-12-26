/**
 * The calendar day a date falls on where the person is, as YYYY-MM-DD. Days
 * start at local midnight, not UTC midnight: a Fajr marked at 5:20 in India
 * belongs to that day, not the one before.
 */
export const getDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const getTodayKey = (): string => getDateKey(new Date());

/** “9 Rajab 1448”: day, month, year, no era. */
export const getHijriDayMonthYear = (date: Date = new Date(), timeZone?: string): string => {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).formatToParts(date);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    const day = get('day');
    const month = get('month');
    const year = get('year');
    return day && month && year ? `${day} ${month} ${year}` : '';
  } catch {
    return '';
  }
};

export const getHijriDate = (): string => {
  try {
    return new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '';
  }
};

export const getGregorianDate = (): string =>
  new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export const formatDateLabel = (key: string): string => {
  if (!key) return '';
  try {
    const iso = key.includes('T') ? key : `${key}T12:00:00`;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return key;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return key;
  }
};

export const formatSafeDate = (
  key: string | undefined | null,
  options?: Intl.DateTimeFormatOptions,
  fallback = '',
): string => {
  if (!key) return fallback;
  try {
    const iso = key.includes('T') ? key : `${key}T12:00:00`;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return fallback || key;
    return d.toLocaleDateString('en-US', options ?? { month: 'short', day: 'numeric' });
  } catch {
    return fallback || key;
  }
};

/** Returns date keys for the last N days (oldest → newest), excluding today. */
export const getRecentDayKeys = (n: number): string[] => {
  const keys: string[] = [];
  for (let i = n; i >= 1; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    keys.push(getDateKey(d));
  }
  return keys;
};
