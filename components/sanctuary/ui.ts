/**
 * Sanctuary class vocabulary. Pages and dialogs use these strings instead of
 * re-deriving their own card, button and chip styles, so every screen keeps
 * the same radius, height, contrast and focus treatment.
 */

/** Plain content card. */
export const card = 'rounded-3xl border border-border bg-surface shadow-xs';
/** Card with the standard inner padding. */
export const cardPad = `${card} p-5 sm:p-6`;
/** Deep pine hero card (next prayer, featured content). */
export const deepCard = 'rounded-3xl bg-deep text-deep-fg shadow-md';
/** Soft mint panel for tips and positive states. */
export const mintPanel = 'rounded-2xl bg-mint text-mint-ink';
/** Soft gold panel for notices and seasonal highlights. */
export const goldPanel = 'rounded-2xl bg-gold-soft text-gold-ink';

const btnBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
/** Filled primary action. */
export const btnPrimary = `${btnBase} bg-primary text-primary-fg hover:bg-primary-hover`;
/** Outlined secondary action. */
export const btnSecondary = `${btnBase} border border-border bg-surface text-ink hover:bg-surface-hover`;
/** Low-emphasis text action. */
export const btnGhost = `${btnBase} text-ink hover:bg-surface-hover`;
/** Gold action on deep surfaces. */
export const btnGold = `${btnBase} bg-gold text-deep hover:brightness-105`;
/** Square icon-only button. */
export const btnIcon =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface text-icon transition-colors hover:bg-surface-hover';

/** Selectable chip; pass the active state to `chip()`. */
export function chip(active: boolean): string {
  return `inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
    active
      ? 'bg-primary text-primary-fg'
      : 'border border-border bg-surface text-ink hover:bg-surface-hover'
  }`;
}

/** Small uppercase section label. */
export const sectionLabel = 'text-[11px] font-bold uppercase tracking-[0.14em] text-muted';
/** Text input / select. */
export const field =
  'min-h-11 w-full rounded-2xl border border-border bg-canvas px-4 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none';
