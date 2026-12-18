# Dhikrly design system: Swiss

All UI work in this repo follows the Swiss design. Plan and pictures: `docs/design/swiss/` (`PLAN.md`, then `01-today.png` to `08-landing-mobile.png`). Match the pictures.

Before building or changing any screen:

1. Use the primitives in `components/ui/` (TopBar, Tabs, Row, SectionHead, Card, Button, Toggle, RoundButton, Mark, Sheet, BigNumber) and the icons in `components/icons/` (DhikrlyIcon, StateIcon, ToolIcon). Build new pieces from them rather than adding new styles.
2. Use only the tokens in `app/swiss/tokens.css`, through Tailwind names: `bg-bg`, `bg-alt`, `bg-fill`, `border-line`, `text-ink`, `text-ink-2`, `text-ink-3`, `bg-tint`, `text-on-tint`, `bg-tint-soft`, `text-danger`, `rounded-[var(--radius-card)]`. Never hard-code a colour, font or radius.
3. Navigation lives in `lib/navigation.ts` and `components/AppShell.tsx` (one floating pill on every screen size). Every app page renders inside `AppShell` and starts with a `TopBar`. Website pages use `components/site/SiteShell.tsx`.

Rules that are easy to get wrong:

- One colour. Tint marks the action, the next prayer and the current page; everything else is ink, grey and white (or the dark equivalents).
- Inter for everything except sacred text. Qur’an, adhkār and duʿāʾ use Amiri (`font-quran`), always with the meaning and a named source.
- Icons from our own set only (`components/icons/README.md`): the pill bar, `ToolIcon` at the start of a tool row, `StateIcon` for state. Buttons and links are words.
- Phone first: 20px gutters, full-width rows with hairline dividers, 44px minimum tap targets, bottom navigation clear of the home indicator.
- State is a rounded-square tile (`StateIcon`, or `Mark` in dense lists): tint with a tick when done, tint ring when next, grey when not yet, red when missed. No radio circles.
- Motion comes from `app/swiss/motion.css`: press, state change, numbers rolling, sheets rising, titles revealing. Keep it under 400ms, tied to what the person did, and make sure it is off under reduced motion. One orchestrated moment per screen at most.
- Cards are grey on white, 20px corners, no shadow, never nested.
- Checkboxes are `Check` (or `Mark` without a number): a tile on a block with a horizon line; checked, it lands, fills and ticks. Native checkboxes get the same look from CSS. Bullets are `Bullet`, favourites `KeepIcon`. Chosen options use `z-chip` or `s-opt` with `is-on`.
- Buttons are block shadow with a horizon (rule 31): `Button`, or `s-btn s-btn--primary|secondary|danger`, and `s-quiet` for text buttons and TopBar actions. Don't hand-roll button colours.
- Big figures use `BigNumber` or `.s-number` (heavy, tabular).
- Light and dark both work: `data-theme="glaze"` and `data-theme="night"` (plus `.dark`).
- Figures in the pictures are examples; use real data.

Also read before any UI or copy work:

- `.agents/rules/design-rules.md`: the 30 design and copy rules (no arrows on buttons, no interpuncts, no sparkles, no uppercase eyebrows, no made-up numbers, sacred text only from named sources, and more).

Commits and PR descriptions must not include "Co-Authored-By: Claude", Claude-Session lines or "Generated with Claude Code".
