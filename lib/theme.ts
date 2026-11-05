export type AccentColorKey = 'emerald' | 'amber' | 'teal' | 'sky' | 'rose' | 'violet';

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

export const ACCENT_PALETTES: Record<AccentColorKey, AccentThemeDef> = {
  emerald: {
    key: 'emerald',
    name: 'Sacred Emerald',
    dot: '#0F766E',
    light: {
      primary: '#0F766E',
      primaryHover: '#0F5C52',
      primaryLight: '#ECF9F6',
      primarySubtle: '#F7F2E8',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#3AB5A5',
      primaryHover: '#5EEAD4',
      primaryLight: 'rgba(58, 181, 165, 0.16)',
      primarySubtle: 'rgba(58, 181, 165, 0.08)',
      primaryFg: '#06201C',
    },
  },
  amber: {
    key: 'amber',
    name: 'Desert Gold',
    dot: '#F2B934',
    light: {
      primary: '#D99A1E',
      primaryHover: '#B27613',
      primaryLight: '#FFF8E1',
      primarySubtle: '#FFEDB3',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#F2B934',
      primaryHover: '#FBD05E',
      primaryLight: 'rgba(242, 185, 52, 0.16)',
      primarySubtle: 'rgba(242, 185, 52, 0.08)',
      primaryFg: '#0A1412',
    },
  },
  teal: {
    key: 'teal',
    name: 'Oasis Mint',
    dot: '#5EEAD4',
    light: {
      primary: '#1A9A8C',
      primaryHover: '#0F766E',
      primaryLight: '#ECF9F6',
      primarySubtle: '#D0F1EA',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#5EEAD4',
      primaryHover: '#A3E3D7',
      primaryLight: 'rgba(94, 234, 212, 0.16)',
      primarySubtle: 'rgba(94, 234, 212, 0.08)',
      primaryFg: '#06201C',
    },
  },
  sky: {
    key: 'sky',
    name: 'Night Ocean',
    dot: '#3AB5A5',
    light: {
      primary: '#0F766E',
      primaryHover: '#0F5C52',
      primaryLight: '#ECF9F6',
      primarySubtle: '#D0F1EA',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#3AB5A5',
      primaryHover: '#5EEAD4',
      primaryLight: 'rgba(58, 181, 165, 0.16)',
      primarySubtle: 'rgba(58, 181, 165, 0.08)',
      primaryFg: '#06201C',
    },
  },
  rose: {
    key: 'rose',
    name: 'Warm Ochre',
    dot: '#D99A1E',
    light: {
      primary: '#B27613',
      primaryHover: '#8A5A10',
      primaryLight: '#FFF8E1',
      primarySubtle: '#FFEDB3',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#F7C244',
      primaryHover: '#FFE08A',
      primaryLight: 'rgba(247, 194, 68, 0.16)',
      primarySubtle: 'rgba(247, 194, 68, 0.08)',
      primaryFg: '#0A1412',
    },
  },
  violet: {
    key: 'violet',
    name: 'Deep Forest',
    dot: '#0B3B33',
    light: {
      primary: '#0B453D',
      primaryHover: '#08322C',
      primaryLight: '#ECF9F6',
      primarySubtle: '#D0F1EA',
      primaryFg: '#FFFFFF',
    },
    dark: {
      primary: '#6FCFC0',
      primaryHover: '#A3E3D7',
      primaryLight: 'rgba(111, 207, 192, 0.16)',
      primarySubtle: 'rgba(111, 207, 192, 0.08)',
      primaryFg: '#06201C',
    },
  },
};

export const DEFAULT_ACCENT: AccentColorKey = 'emerald';
export const ACCENT_STORAGE_KEY = 'dhikrly_accent_color_v1';

export function getSavedAccent(): AccentColorKey {
  if (typeof window === 'undefined') return DEFAULT_ACCENT;
  try {
    const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (raw && raw in ACCENT_PALETTES) return raw as AccentColorKey;
  } catch {}
  return DEFAULT_ACCENT;
}

export function applyAccentTheme(accent: AccentColorKey, isDark?: boolean) {
  if (typeof document === 'undefined') return;
  const darkActive = typeof isDark === 'boolean'
    ? isDark
    : document.documentElement.classList.contains('dark');

  const palette = ACCENT_PALETTES[accent] || ACCENT_PALETTES.emerald;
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
