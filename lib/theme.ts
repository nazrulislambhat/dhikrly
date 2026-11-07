export type AccentColorKey = 'forest' | 'pine' | 'sunnah' | 'sage' | 'gold' | 'vermilion';

export interface AccentThemeDef {
  key: AccentColorKey;
  name: string;
  dot: string;
  light: {
    primary: string;
    primaryHover: string;
    primaryLight: string;
    primarySubtle: string;
    primaryFg: string;
  };
  dark: {
    primary: string;
    primaryHover: string;
    primaryLight: string;
    primarySubtle: string;
    primaryFg: string;
  };
}

/**
 * Prohibited / Makrooh prayer windows & destructive action alert color:
 * #FF3A20 (Fiery Sun Vermilion)
 */
export const PROHIBITED_TIME_COLOR = '#FF3A20';

/**
 * Dhikrly 6-Color System:
 * 1. #073B3A - Deep Pine Teal
 * 2. #0B6E4F - Forest Sanctuary
 * 3. #08A045 - Vivid Sunnah Green
 * 4. #6BBF59 - Apple Sage
 * 5. #DDB771 - Gilded Antique Gold
 * 6. #FF3A20 - Fiery Vermilion
 */
export const ACCENT_PALETTES: Record<AccentColorKey, AccentThemeDef> = {
  forest: {
    key: 'forest',
    name: 'Forest Sanctuary',
    dot: '#0B6E4F',
    light: {
      primary: '#0B6E4F',
      primaryHover: '#073B3A',
      primaryLight: 'rgba(11, 110, 79, 0.16)',
      primarySubtle: 'rgba(11, 110, 79, 0.08)',
      primaryFg: '#ffffff',
    },
    dark: {
      primary: '#6BBF59',
      primaryHover: '#08A045',
      primaryLight: 'rgba(107, 191, 89, 0.16)',
      primarySubtle: 'rgba(107, 191, 89, 0.08)',
      primaryFg: '#073B3A',
    },
  },
  pine: {
    key: 'pine',
    name: 'Deep Pine',
    dot: '#073B3A',
    light: {
      primary: '#073B3A',
      primaryHover: '#0B6E4F',
      primaryLight: 'rgba(7, 59, 58, 0.16)',
      primarySubtle: 'rgba(7, 59, 58, 0.08)',
      primaryFg: '#ffffff',
    },
    dark: {
      primary: '#0B6E4F',
      primaryHover: '#6BBF59',
      primaryLight: 'rgba(11, 110, 79, 0.2)',
      primarySubtle: 'rgba(11, 110, 79, 0.1)',
      primaryFg: '#ffffff',
    },
  },
  sunnah: {
    key: 'sunnah',
    name: 'Vivid Sunnah',
    dot: '#08A045',
    light: {
      primary: '#08A045',
      primaryHover: '#0B6E4F',
      primaryLight: 'rgba(8, 160, 69, 0.16)',
      primarySubtle: 'rgba(8, 160, 69, 0.08)',
      primaryFg: '#ffffff',
    },
    dark: {
      primary: '#08A045',
      primaryHover: '#6BBF59',
      primaryLight: 'rgba(8, 160, 69, 0.2)',
      primarySubtle: 'rgba(8, 160, 69, 0.1)',
      primaryFg: '#ffffff',
    },
  },
  sage: {
    key: 'sage',
    name: 'Apple Sage',
    dot: '#6BBF59',
    light: {
      primary: '#6BBF59',
      primaryHover: '#0B6E4F',
      primaryLight: 'rgba(107, 191, 89, 0.2)',
      primarySubtle: 'rgba(107, 191, 89, 0.1)',
      primaryFg: '#073B3A',
    },
    dark: {
      primary: '#6BBF59',
      primaryHover: '#08A045',
      primaryLight: 'rgba(107, 191, 89, 0.2)',
      primarySubtle: 'rgba(107, 191, 89, 0.1)',
      primaryFg: '#073B3A',
    },
  },
  gold: {
    key: 'gold',
    name: 'Antique Gold',
    dot: '#DDB771',
    light: {
      primary: '#DDB771',
      primaryHover: '#0B6E4F',
      primaryLight: 'rgba(221, 183, 113, 0.2)',
      primarySubtle: 'rgba(221, 183, 113, 0.1)',
      primaryFg: '#073B3A',
    },
    dark: {
      primary: '#DDB771',
      primaryHover: '#6BBF59',
      primaryLight: 'rgba(221, 183, 113, 0.2)',
      primarySubtle: 'rgba(221, 183, 113, 0.1)',
      primaryFg: '#073B3A',
    },
  },
  vermilion: {
    key: 'vermilion',
    name: 'Fiery Vermilion',
    dot: '#FF3A20',
    light: {
      primary: '#FF3A20',
      primaryHover: '#D92A13',
      primaryLight: 'rgba(255, 58, 32, 0.16)',
      primarySubtle: 'rgba(255, 58, 32, 0.08)',
      primaryFg: '#ffffff',
    },
    dark: {
      primary: '#FF3A20',
      primaryHover: '#FF5A43',
      primaryLight: 'rgba(255, 58, 32, 0.22)',
      primarySubtle: 'rgba(255, 58, 32, 0.12)',
      primaryFg: '#ffffff',
    },
  },
};

export const DEFAULT_ACCENT: AccentColorKey = 'forest';
export const ACCENT_STORAGE_KEY = 'dhikrly_accent_color_v1';

const LEGACY_ACCENT_MAP: Record<string, AccentColorKey> = {
  emerald: 'forest',
  teal: 'pine',
  sky: 'forest',
  amber: 'gold',
  rose: 'gold',
  violet: 'pine',
  vermilion: 'vermilion',
  ff3a20: 'vermilion',
  '#ff3a20': 'vermilion',
  '#FF3A20': 'vermilion',
  red: 'vermilion',
  crimson: 'vermilion',
};

export function getSavedAccent(): AccentColorKey {
  if (typeof window === 'undefined') return DEFAULT_ACCENT;
  try {
    const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (raw && raw in ACCENT_PALETTES) return raw as AccentColorKey;
    if (raw && raw in LEGACY_ACCENT_MAP) return LEGACY_ACCENT_MAP[raw];
  } catch {}
  return DEFAULT_ACCENT;
}

export function applyAccentTheme(accent: AccentColorKey | string, isDark?: boolean) {
  if (typeof document === 'undefined') return;
  const canonicalAccent: AccentColorKey = (accent in ACCENT_PALETTES)
    ? (accent as AccentColorKey)
    : (LEGACY_ACCENT_MAP[accent] || DEFAULT_ACCENT);

  const darkActive = typeof isDark === 'boolean'
    ? isDark
    : document.documentElement.classList.contains('dark');

  const palette = ACCENT_PALETTES[canonicalAccent] || ACCENT_PALETTES.forest;
  const colors = darkActive ? palette.dark : palette.light;
  const root = document.documentElement;

  root.style.setProperty('--app-primary', colors.primary);
  root.style.setProperty('--app-primary-hover', colors.primaryHover);
  root.style.setProperty('--app-primary-light', colors.primaryLight);
  root.style.setProperty('--app-primary-subtle', colors.primarySubtle);
  root.style.setProperty('--app-primary-fg', colors.primaryFg);
  root.style.setProperty('--app-accent', colors.primary);

  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, canonicalAccent);
  } catch {}

  window.dispatchEvent(new CustomEvent('dhikrly:accent-changed', { detail: { accent: canonicalAccent } }));
}
