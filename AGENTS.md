# Dhikrly design system: Swiss

All UI work in this repo follows the Swiss design. Plan and pictures: `docs/design/swiss/` (`PLAN.md`, then `01-today.png` to `08-landing-mobile.png`). Match the pictures.

Before building or changing any screen:

1. Use the primitives in `components/ui/` (TopBar, Tabs, Row, SectionHead, Card, Button, Toggle, RoundButton, StatusDot, Sheet, BigNumber). Build new pieces from them rather than adding new styles.
2. Use only the tokens in `app/swiss/tokens.css`, through Tailwind names: `bg-bg`, `bg-alt`, `bg-fill`, `border-line`, `text-ink`, `text-ink-2`, `text-ink-3`, `bg-tint`, `text-on-tint`, `bg-tint-soft`, `text-danger`, `rounded-[var(--radius-card)]`. Never hard-code a colour, font or radius.
3. Navigation lives in `lib/navigation.ts` and `components/AppShell.tsx`. Every page renders inside `AppShell` and starts with a `TopBar`.

Rules that are easy to get wrong:

- One colour. Tint marks the action, the next prayer and the current page; everything else is ink, grey and white (or the dark equivalents).
- Inter for everything except sacred text. Qur’an, adhkār and duʿāʾ use Amiri (`font-quran`), always with the meaning and a named source.
- Icons only in navigation (bottom bar on phones). Lists, cards and buttons are words.
- Phone first: 20px gutters, full-width rows with hairline dividers, 44px minimum tap targets, bottom navigation clear of the home indicator.
- Prayer state is a circle (`StatusDot`): filled with a tick when prayed, ringed when next, empty when later, red ring when missed.
- Cards are grey on white, 20px corners, no shadow, never nested.
- Big figures use `BigNumber` or `.s-number` (heavy, tabular).
- Light and dark both work: `data-theme="glaze"` and `data-theme="night"` (plus `.dark`).
- Figures in the pictures are examples; use real data.

Also read before any UI or copy work:

- `.agents/rules/design-rules.md`: the 30 design and copy rules (no arrows on buttons, no interpuncts, no sparkles, no uppercase eyebrows, no made-up numbers, sacred text only from named sources, and more).

Commits and PR descriptions must not include "Co-Authored-By: Claude", Claude-Session lines or "Generated with Claude Code".
