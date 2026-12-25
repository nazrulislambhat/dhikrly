/**
 * Accent colour. Emerald is the default and is defined in app/swiss/tokens.css;
 * the others override --tint, --tint-soft and --on-tint through data-accent on
 * <html> (see app/swiss/accents.css). Every pair passes WCAG AA: the tint on
 * white and on the grey cards in light, and on the dark background in dark.
 */
export type AccentId = 'emerald' | 'blue' | 'teal' | 'plum' | 'rose' | 'amber' | 'gold' | 'graphite';

export interface Accent {
  id: AccentId;
  label: string;
  /** Swatch colours, light and dark, for the picker. */
  light: string;
  dark: string;
}

export const ACCENTS: Accent[] = [
  { id: 'emerald', label: 'Emerald', light: '#0b7a50', dark: '#3fcf95' },
  { id: 'blue', label: 'Blue', light: '#2b3fd6', dark: '#8291ff' },
  { id: 'teal', label: 'Teal', light: '#0e7468', dark: '#3fd0bd' },
  { id: 'plum', label: 'Plum', light: '#7b2fbe', dark: '#c49bff' },
  { id: 'rose', label: 'Rose', light: '#c0244f', dark: '#ff8aa6' },
  { id: 'amber', label: 'Amber', light: '#b4480b', dark: '#ffa25c' },
  { id: 'gold', label: 'Gold', light: '#8a6200', dark: '#f2c14e' },
  { id: 'graphite', label: 'Graphite', light: '#3d4656', dark: '#c4cbd8' },
];

export const DEFAULT_ACCENT: AccentId = 'emerald';
export const ACCENT_KEY = 'dhikrly_accent_v1';
export const ACCENT_EVENT = 'dhikrly:accent-changed';

export function isAccentId(value: unknown): value is AccentId {
  return typeof value === 'string' && ACCENTS.some((a) => a.id === value);
}

export function getAccent(): AccentId {
  if (typeof window === 'undefined') return DEFAULT_ACCENT;
  try {
    const saved = window.localStorage.getItem(ACCENT_KEY);
    // Green was retired when emerald became the default.
    if (saved === 'green') return DEFAULT_ACCENT;
    return isAccentId(saved) ? saved : DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

/** Puts the accent on <html>. Emerald removes the attribute so the defaults apply. */
export function applyAccent(id: AccentId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (id === DEFAULT_ACCENT) root.removeAttribute('data-accent');
  else root.setAttribute('data-accent', id);
}

export function setAccent(id: AccentId): void {
  try {
    window.localStorage.setItem(ACCENT_KEY, id);
  } catch {
    // Private mode: the choice lasts for this visit only.
  }
  applyAccent(id);
  window.dispatchEvent(new CustomEvent<AccentId>(ACCENT_EVENT, { detail: id }));
}
