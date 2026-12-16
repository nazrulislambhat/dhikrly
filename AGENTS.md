# Dhikrly design system: Zellige

All UI work in this repo follows the Zellige design system in `design-system/`.

Before building or changing any screen or component:

1. Read `design-system/README.md` (principles, colour rules, type, spacing, writing style).
2. Find the page in `design-system/assets/Mockups/` (desktop beside phone, numbered 01 to 28) and match it. `00-style-guide.png` shows every token.
3. Read the guidelines for each component you touch in `design-system/components/<Name>/README.md`.
4. Use only the tokens in `design-system/tokens.json` / `design-system/tokens.css`. Never hard-code a colour, size, radius or font. In Tailwind, use `design-system/tailwind-theme.css` (e.g. `bg-cobalt`, `text-ink`, `font-display`, `rounded-lg`).
5. Reuse the `z-` classes in `design-system/components/bundle.css` where they fit.

Rules that are easy to get wrong:

- The eight-point star is the only state shape: cobalt = done, saffron = next/now, outlined = later, garnet outline = missed, mint = qibla/success. No checkmarks, rings or badges.
- Content sits in tiles with 22px corners (`radius-lg`), 16px apart on desktop, 12px on phones. Tiles have no shadow. Never nest tiles.
- Text on saffron is always `on-saffron`. Saffron is never a text colour. White text on mint only at 20px+ bold.
- Text never sits directly on a zellige pattern; put it in a tile (see HeroPanel).
- Qur'an, adhkār and duʿāʾ use Amiri (`font-quran`), never Reem Kufi. Arabic always comes with its meaning and a source.
- Support both themes via `data-theme="glaze"` and `data-theme="night"`.
- Figures in the mockups (times, counts, prices) are examples; use real data.

Also read before any UI or copy work:

- `.agents/rules/design-rules.md`: the 30 design and copy rules for Dhikrly (no arrows on every button, no interpuncts, no sparkles, no made-up numbers, sacred text only from named sources, and more).
- `.agents/rules/sidebar-keeps-the-time.md`: the app sidebar, which changes colour with the part of the day. Pictures in `docs/design/sidebar-keeps-the-time/`, colours in `design-system/period-tokens.css`.

Commits and PR descriptions must not include "Co-Authored-By: Claude", Claude-Session lines or "Generated with Claude Code".
