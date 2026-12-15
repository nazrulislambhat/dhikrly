import { defineTheme, type TokenValue } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

// Dhikrly: neutral surfaces, the brand's green (or the accent the person
// chose) as the one accent, and gold kept for the prayer that is due now.
// Text pairs below hold 4.5:1 or better (WCAG 2.1 AA) in both modes.

const sans =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

const dhikrlyLocalTokens: Record<string, TokenValue> = {
  // The prayer that is due now: its time, its mark in the day's five dots.
  '--dhikrly-color-prayer-now': ['#8A5D0F', '#DDB771'],
  // Arabic reading text (Qur'an, adhkar, du'a). Loaded in app/globals.css.
  '--dhikrly-font-arabic': "'Scheherazade New', 'Amiri', 'Noto Naskh Arabic', serif",
};

export const dhikrlyTheme = defineTheme({
  name: 'dhikrly',
  extends: neutralTheme,
  localTokens: dhikrlyLocalTokens,

  // Plus Jakarta Sans is the brand's interface face (loaded in app/globals.css).
  // Neutral's scale is kept; headings get hierarchy from size, at 500-600.
  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: { family: 'Plus Jakarta Sans', fallbacks: sans },
    heading: {
      family: 'Plus Jakarta Sans',
      fallbacks: sans,
      weight: 'medium',
      weights: { 1: 'semibold', 2: 'semibold' },
    },
    code: {
      family: 'ui-monospace',
      fallbacks: '"SF Mono", Monaco, Consolas, "Liberation Mono", monospace',
    },
  },

  // The accent follows the colour the person picks in Settings: lib/theme.ts
  // (applyAccentTheme) writes --app-primary and its on-colour per mode on
  // <html>. The fallbacks are the default, Forest (#0B6E4F, white text 6.25:1).
  tokens: {
    '--color-accent': 'var(--app-primary, #0B6E4F)',
    '--color-on-accent': 'var(--app-primary-fg, #FFFFFF)',
    '--color-accent-muted': 'var(--app-primary-light, #0B6E4F29)',
    // Accent as text or as a focus ring: mixed toward the text colour so every
    // preset (gold and sage included) keeps >= 4.95:1 on the page in both modes.
    '--color-text-accent': [
      'color-mix(in srgb, var(--app-primary, #0B6E4F) 55%, #000)',
      'color-mix(in srgb, var(--app-primary, #0B6E4F) 50%, #fff)',
    ],
    '--focus-outline-color': 'var(--color-text-accent)',
  },
});
