export type ProTier = 'free' | 'monthly' | 'annual' | 'lifetime';

export interface ProStatus {
  isPro: boolean;
  tier: ProTier;
  activatedAt?: string;
  expiresAt?: string;
  promoCode?: string;
}

export const PRO_STORAGE_KEY = 'dhikrly_pro_status_v1';

/**
 * 50 Generated 1-Year Dhikrly Pro Promo Codes (all legacy vouchers grant lifetime free access).
 */
export const FIFTY_PROMO_CODES = [
  'DHIKR-1YR-8A2F',
  'DHIKR-1YR-3B7C',
  'DHIKR-1YR-9D4E',
  'DHIKR-1YR-5F1A',
  'DHIKR-1YR-2G8H',
  'DHIKR-1YR-6J3K',
  'DHIKR-1YR-4L9M',
  'DHIKR-1YR-7N2P',
  'DHIKR-1YR-1Q8R',
  'DHIKR-1YR-5S4T',
  'DHIKR-1YR-9U2V',
  'DHIKR-1YR-3W7X',
  'DHIKR-1YR-8Y1Z',
  'DHIKR-1YR-4A6B',
  'DHIKR-1YR-2C9D',
  'DHIKR-1YR-7E3F',
  'DHIKR-1YR-1G8H',
  'DHIKR-1YR-6J4K',
  'DHIKR-1YR-2L7M',
  'DHIKR-1YR-9N1P',
  'DHIKR-1YR-5Q8R',
  'DHIKR-1YR-3S2T',
  'DHIKR-1YR-8U6V',
  'DHIKR-1YR-4W1X',
  'DHIKR-1YR-7Y9Z',
  'DHIKR-1YR-2A4B',
  'DHIKR-1YR-6C8D',
  'DHIKR-1YR-1E3F',
  'DHIKR-1YR-5G9H',
  'DHIKR-1YR-9J2K',
  'DHIKR-1YR-3L6M',
  'DHIKR-1YR-8N4P',
  'DHIKR-1YR-4Q1R',
  'DHIKR-1YR-7S8T',
  'DHIKR-1YR-2U5V',
  'DHIKR-1YR-6W9X',
  'DHIKR-1YR-1Y3Z',
  'DHIKR-1YR-5A7B',
  'DHIKR-1YR-9C2D',
  'DHIKR-1YR-3E8F',
  'DHIKR-1YR-8G4H',
  'DHIKR-1YR-4J1K',
  'DHIKR-1YR-7L6M',
  'DHIKR-1YR-2N9P',
  'DHIKR-1YR-6Q3R',
  'DHIKR-1YR-1S8T',
  'DHIKR-1YR-5U2V',
  'DHIKR-1YR-9W7X',
  'DHIKR-1YR-3Y1Z',
  'DHIKR-1YR-8A5B',
] as const;

// Base promo codes mapping
export const VALID_PROMO_CODES: Record<string, { tier: ProTier; label: string }> = {
  DHIKRLY2026: { tier: 'lifetime', label: 'Dhikrly Free Waqf Pass' },
  RAMADAN: { tier: 'lifetime', label: 'Ramadan Free Waqf Pass' },
  STUDENT: { tier: 'lifetime', label: 'Student Free Waqf Pass' },
  BARAKAH: { tier: 'lifetime', label: 'Barakah Free Waqf Pass' },
};

for (const code of FIFTY_PROMO_CODES) {
  VALID_PROMO_CODES[code] = {
    tier: 'lifetime',
    label: 'Dhikrly Free Waqf Pass',
  };
}

export const PRO_FEATURES = [
  {
    id: 'ai_hifdh',
    title: 'AI Quran Memorization & Hifdh Coach',
    desc: 'Interactive voice-listening that hides ayahs, checks pronunciation, and flags memorization lapses in real-time.',
    icon: 'Mic',
  },
  {
    id: 'cloud_sync',
    title: 'End-to-End Encrypted Cloud Sync',
    desc: 'Seamless real-time synchronization across phone, tablet, and PC so you never lose streaks or bookmarks.',
    icon: 'Cloud',
  },
  {
    id: 'soundscapes',
    title: 'Studio Ambient Soundscape Mixer',
    desc: 'Multi-track studio mixer blending Makkah rain, Madinah night wind, and high-bitrate studio reciter audio.',
    icon: 'Headphones',
  },
  {
    id: 'analytics',
    title: 'Spiritual Analytics & Annual Soul Report',
    desc: 'Deep monthly consistency trends, prayer punctuality metrics, and shareable annual Dhikrly Reflections.',
    icon: 'LineChart',
  },
  {
    id: 'zakat_screener',
    title: 'Equity, Crypto & 401(k) Zakat Screener',
    desc: 'Automated AAOIFI Shariah screening and zakat calculations for investment portfolios.',
    icon: 'Scale',
  },
  {
    id: 'family_circles',
    title: 'Family & Halāqah Group Circles',
    desc: 'Private family circles to complete Ramadan khatmahs together and share spiritual habits.',
    icon: 'Users',
  },
  {
    id: 'waqf_giveback',
    title: '100% Free Waqf for the Ummah',
    desc: 'All companion features are completely free forever with zero ads, zero tracking, and zero subscriptions.',
    icon: 'HeartHandshake',
  },
];

/**
 * In Dhikrly, every feature is 100% free and permanently unlocked for the Ummah.
 * No subscriptions, no payments, no paywalls.
 */
export function getProStatus(): ProStatus {
  return {
    isPro: true,
    tier: 'lifetime',
    activatedAt: '2026-01-01T00:00:00.000Z',
  };
}

export function saveProStatus(status: ProStatus): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PRO_STORAGE_KEY, JSON.stringify(status));
    window.dispatchEvent(new Event('dhikrly:pro-updated'));
  } catch {
    // Ignore storage quota
  }
}

export function isProActive(): boolean {
  return true;
}

/**
 * Validates promo code (everything is already 100% free).
 */
export function applyPromoCode(code: string): { success: boolean; message: string; tier?: ProTier } {
  const clean = code.trim().toUpperCase();
  const match = VALID_PROMO_CODES[clean];
  if (!match) {
    return { success: false, message: 'Invalid promo code. Please enter a valid Dhikrly voucher code.' };
  }

  return {
    success: true,
    message: `Alhamdulillah! All Dhikrly features are already 100% free forever for all users.`,
    tier: 'lifetime',
  };
}
