export type AccentColorKey = 'forest' | 'pine' | 'sunnah' | 'sage' | 'gold';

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
 * Dhikrly 5-Color System:
 * 1. #073B3A - Deep Pine Teal
 * 2. #0B6E4F - Forest Sanctuary
 * 3. #08A045 - Vivid Sunnah Green
 * 4. #6BBF59 - Apple Sage
 * 5. #DDB771 - Gilded Antique Gold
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

export function applyAccentTheme(accent: AccentColorKey, isDark?: boolean) {
  if (typeof document === 'undefined') return;
  const darkActive = typeof isDark === 'boolean'
    ? isDark
    : document.documentElement.classList.contains('dark');

  const palette = ACCENT_PALETTES[accent] || ACCENT_PALETTES.forest;
  const colors = darkActive ? palette.dark : palette.light;
  const root = document.documentElement;

  root.style.setProperty('--app-primary', colors.primary);
  root.style.setProperty('--app-primary-hover', colors.primaryHover);
  root.style.setProperty('--app-primary-light', colors.primaryLight);
  root.style.setProperty('--app-primary-subtle', colors.primarySubtle);
  root.style.setProperty('--app-primary-fg', colors.primaryFg);
  root.style.setProperty('--app-accent', colors.primary);

  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  } catch {}

  window.dispatchEvent(new CustomEvent('dhikrly:accent-changed', { detail: { accent } }));
}
