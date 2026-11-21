---
name: dhikrly-standards
description: >-
  Enforces Dhikrly's core engineering, design system, accessibility, and Halal Khidmah standards.
  Use when creating or editing any UI components, styling, Arabic typography, or implementing new features.
---

# Dhikrly Standards & Sanctuary Design System

Comprehensive engineering guidelines, visual design tokens, and ethical rules for all Dhikrly code.

## 1. Non-Negotiable Product Principles ("Halal Khidmah")

- **Zero Ads & Zero Data Monetisation**: Never integrate third-party trackers, ad networks, or user behavioral telemetry.
- **Zero Dark Patterns & Zero Guilt**: Never use manipulative countdown timers, shaming copy, or guilt mechanics for broken streaks. Missed days degrade with compassionate Islamic encouragement ("Begin again with Bismillah").
- **Offline-First**: Every core feature (Adhkār, Qur'an reading, Tasbīḥ, Ṣalāh times, Qada tracking) must work without an internet connection.
- **Reverent Iconography**:
  - **NEVER** use AI sparkle icons (`Sparkles`) or generic magic stars.
  - **DO** use Islamic and calm spiritual motifs: `Heart`, `BookOpen`, `CircleDot` (Tasbīḥ/Rosary), `MoonStar` (Crescent), `Coffee` (Barakah/Support), `ShieldCheck`.
- **Arabic Text Fidelity**:
  - Use Uthmani script with full vocalization (ḥarakāt/diacritics).
  - Never strip diacritics, truncate text, or break Arabic ligatures.
  - Always enforce `dir="rtl"` and `lang="ar"`, with `font-arabic` or `font-quran` classes.

## 2. Sanctuary Palette & Design Tokens

Use the official Sanctuary design tokens defined in `tailwind.config.ts` and `app/globals.css`:

Token Name        | Hex Value | Purpose
:---------------- | :-------- | :-----------------------------------------------
**Pine Teal**     | `#073B3A` | Primary brand deep shade, hero headers
**Forest Sanctuary** | `#0B6E4F` | Primary interactive buttons, badges, highlights
**Vivid Sunnah**  | `#08A045` | Success indicators, completion checkmarks
**Apple Sage**    | `#6BBF59` | Secondary accents, soft borders, subtle pills
**Antique Gold**  | `#DDB771` | Warm spiritual accents, Jumu'ah banners, streaks
**Fiery Vermilion** | `#FF3A20` | Critical warnings & delete actions only

### Dark Mode & Anti-FOUC
- Always test both light and dark modes.
- Never use unstyled raw inputs; use Sanctuary border styles (`border-border`, `bg-surface`, `bg-canvas`, `text-ink`, `text-muted`).
- Prevent Flash of Unstyled Content (FOUC) by ensuring client state reads localStorage in hydration-safe patterns (`useSyncExternalStore` or `mounted` state).

## 3. Accessibility Standards (WCAG 2.1 AA)

- **Touch Targets**: All interactive elements (buttons, inputs, clickable pills) must have a touch target of at least **44×44px** (`min-h-11` or `h-11` on mobile).
- **Reduced Motion**: Respect `prefers-reduced-motion: reduce`. Disable or simplify animations when reduced motion is preferred:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .animate-spin, .animate-pulse, .transition-all {
      animation: none !important;
      transition: none !important;
    }
  }
  ```
- **Keyboard Navigation**: Ensure visible focus outlines (`focus-visible:ring-2 focus-visible:ring-primary`), logical tab orders, and standard shortcuts (<kbd>Space</kbd>/<kbd>Enter</kbd> to activate, <kbd>Esc</kbd> to dismiss modals).
- **Screen Readers**: Use meaningful `aria-label`, `aria-pressed`, `aria-expanded`, and quiet `aria-live="polite"` regions for dynamic count updates.

## 4. Code Quality & Architecture

- **React 19 & Next.js App Router**: Avoid `set-state-in-effect` warnings. For external stores or `localStorage` subscriptions, prefer `useSyncExternalStore` with queueMicrotask fallback.
- **Strict TypeScript**: Never use `any` unless strictly justified with an explanation. Keep all domain interfaces typed in `types/`.
- **Testing**: Unit tests in Vitest (`npm test`), E2E tests in Playwright (`npm run test:e2e`).
