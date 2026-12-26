/**
 * Appearance (light, dark or system, and the accent colour) follows the account.
 *
 * Two values sync through the change log (lib/sync/ops.ts): `themeMode` in the
 * settings and the accent. `dark` stays on each device, because "system" means
 * something different on a phone and a laptop: each device works it out from
 * the synced mode. The Android app reads and writes the same two values.
 */
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { ACCENT_EVENT, applyAccent, getAccent, type AccentId } from '@/lib/accent';

export type ThemeMode = 'glaze' | 'night' | 'system';

/** Fired by the sync engine when another device changes the appearance. */
export const APPEARANCE_EVENT = 'dhikrly:appearance-synced';
export const THEME_EVENT = 'dhikrly:theme-changed';

interface AppearanceSettings {
  dark?: boolean;
  themeMode?: ThemeMode;
}

export function isThemeMode(v: unknown): v is ThemeMode {
  return v === 'glaze' || v === 'night' || v === 'system';
}

/**
 * The chosen mode. Until someone picks one, the app follows the device's own
 * light or dark. `dark` is not read here: it is worked out on each device
 * from the mode, so it says nothing about a choice.
 */
export function themeModeOf(s: AppearanceSettings): ThemeMode {
  if (isThemeMode(s.themeMode)) return s.themeMode;
  return 'system';
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

export function resolveDark(mode: ThemeMode): boolean {
  return mode === 'system' ? systemPrefersDark() : mode === 'night';
}

/** Light or dark on <html>, with the browser's colour scheme and bar colour. */
export function applyDark(dark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.setAttribute('data-theme', dark ? 'night' : 'glaze');
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelectorAll('meta[name="theme-color"]:not([media])').forEach((el) => {
    el.setAttribute('content', dark ? '#0e1116' : '#ffffff');
  });
}

/** Choose a mode on this device; it syncs to the account's other devices. */
export function setThemeMode(mode: ThemeMode): boolean {
  const dark = resolveDark(mode);
  save(SETTINGS_KEY, { ...load<Record<string, unknown>>(SETTINGS_KEY, {}), themeMode: mode, dark });
  applyDark(dark);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { dark, mode } }));
  return dark;
}

/**
 * Apply what is stored now: after another device changed it, or when the
 * system's own light or dark changes under "system". Writes only `dark`,
 * which stays on this device, so nothing is sent back.
 */
export function applyStoredAppearance(): { dark: boolean; mode: ThemeMode; accent: AccentId } {
  const settings = load<AppearanceSettings & Record<string, unknown>>(SETTINGS_KEY, {});
  const mode = themeModeOf(settings);
  const dark = resolveDark(mode);
  if (settings.dark !== dark) save(SETTINGS_KEY, { ...settings, dark });
  applyDark(dark);
  const accent = getAccent();
  applyAccent(accent);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { dark, mode } }));
  window.dispatchEvent(new CustomEvent<AccentId>(ACCENT_EVENT, { detail: accent }));
  return { dark, mode, accent };
}
