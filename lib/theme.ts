export type PresetAccentKey = 'forest' | 'pine' | 'sunnah' | 'sage' | 'gold' | 'vermilion';
export type AccentColorKey = PresetAccentKey | string;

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
export const ACCENT_PALETTES: Record<PresetAccentKey, AccentThemeDef> = {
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

export const DEFAULT_ACCENT: PresetAccentKey = 'forest';
export const ACCENT_STORAGE_KEY = 'dhikrly_accent_color_v1';

const LEGACY_ACCENT_MAP: Record<string, PresetAccentKey> = {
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

/**
 * Normalizes a hex string into uppercase '#RRGGBB'.
 * Accepts '#RGB', 'RGB', '#RRGGBB', 'RRGGBB'.
 * Returns null if invalid.
 */
export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null;
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`.toUpperCase();
  }
  return null;
}

export function isValidHex(input: string | null | undefined): boolean {
  return normalizeHex(input) !== null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Calculates accessible foreground color (white or deep sanctuary pine)
 * based on the YIQ luminance formula.
 */
export function getContrastColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#ffffff';
  const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return yiq >= 160 ? '#073B3A' : '#ffffff';
}

/**
 * Adjusts brightness of a hex color by a given percentage (-100 to 100).
 * Positive = lighter, Negative = darker.
 */
export function adjustBrightness(hex: string, percent: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const factor = 1 + percent / 100;
  return rgbToHex(rgb.r * factor, rgb.g * factor, rgb.b * factor);
}

/**
 * Generates dynamic AccentThemeDef for any custom hex code.
 */
export function generateCustomPalette(hex: string, name?: string): AccentThemeDef {
  const norm = normalizeHex(hex) || '#0B6E4F';
  const rgb = hexToRgb(norm) || { r: 11, g: 110, b: 79 };
  const fg = getContrastColor(norm);

  return {
    key: norm,
    name: name || `Custom (${norm})`,
    dot: norm,
    light: {
      primary: norm,
      primaryHover: adjustBrightness(norm, -12),
      primaryLight: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`,
      primarySubtle: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.08)`,
      primaryFg: fg,
    },
    dark: {
      primary: norm,
      primaryHover: adjustBrightness(norm, 15),
      primaryLight: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22)`,
      primarySubtle: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`,
      primaryFg: fg,
    },
  };
}

export function getAccentPalette(accent: AccentColorKey | string): AccentThemeDef {
  if (accent in ACCENT_PALETTES) {
    return ACCENT_PALETTES[accent as PresetAccentKey];
  }
  if (accent in LEGACY_ACCENT_MAP) {
    const legacyKey = LEGACY_ACCENT_MAP[accent];
    return ACCENT_PALETTES[legacyKey] || ACCENT_PALETTES[DEFAULT_ACCENT];
  }
  const customHex = normalizeHex(accent);
  if (customHex) {
    return generateCustomPalette(customHex);
  }
  return ACCENT_PALETTES[DEFAULT_ACCENT];
}

export function getAccentHex(accent: AccentColorKey | string): string {
  return getAccentPalette(accent).dot;
}

export function getAccentName(accent: AccentColorKey | string): string {
  return getAccentPalette(accent).name;
}

export function getSavedAccent(): AccentColorKey {
  if (typeof window === 'undefined') return DEFAULT_ACCENT;
  try {
    const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (!raw) return DEFAULT_ACCENT;
    if (raw in ACCENT_PALETTES) return raw as PresetAccentKey;
    if (raw in LEGACY_ACCENT_MAP) return LEGACY_ACCENT_MAP[raw];
    const customHex = normalizeHex(raw);
    if (customHex) return customHex;
  } catch {}
  return DEFAULT_ACCENT;
}

export function applyAccentTheme(accent: AccentColorKey | string, isDark?: boolean) {
  if (typeof document === 'undefined') return;

  let canonicalAccent: AccentColorKey = DEFAULT_ACCENT;
  if (accent in ACCENT_PALETTES) {
    canonicalAccent = accent as PresetAccentKey;
  } else if (accent in LEGACY_ACCENT_MAP) {
    canonicalAccent = LEGACY_ACCENT_MAP[accent];
  } else {
    const custom = normalizeHex(accent);
    if (custom) {
      canonicalAccent = custom;
    }
  }

  const darkActive = typeof isDark === 'boolean'
    ? isDark
    : document.documentElement.classList.contains('dark');

  const palette = getAccentPalette(canonicalAccent);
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
