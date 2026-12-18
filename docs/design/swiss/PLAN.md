# Swiss redesign plan

Branch: `feat/swiss-redesign` (from `develop`). Pictures in this folder are the reference for every screen.

## What changes

Dhikrly moves from the Zellige look (cobalt tiles, saffron stars, tile patterns, Reem Kufi) to a plain app look that works the same on any phone and in a browser:

- One sans-serif family, **Inter**, for everything except sacred text. **Amiri** stays for Qur’an, adhkār and duʿāʾ.
- White pages, grey cards (`--alt`), ink text, hairline dividers, and **one** colour: ultramarine `--tint`.
- Big tabular numerals carry the important figures (next prayer, counts, bearings).
- Phone first. A bottom navigation bar with five items: Today, Prayer, Qur’an, Dhikr, More. On desktop the same five plus every tool sit in a plain text sidebar.
- Icons only in navigation. Lists, cards and buttons are text.
- Light and dark, following the phone unless the user picks one.

## Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#0E1116` | Page |
| `--alt` | `#F4F5F8` | `#171B22` | Cards, search fields |
| `--fill` | `#EEF0F4` | `#232833` | Controls, progress tracks |
| `--line` | `#E6E8EE` | `#252A33` | Dividers |
| `--ink` | `#121A2B` | `#EEF0F5` | Text |
| `--ink-2` | `#5F6777` | `#9AA1B1` | Secondary text |
| `--ink-3` | `#A3A8B5` | `#5B6170` | Done, disabled, decoration only |
| `--tint` | `#2B3FD6` | `#8291FF` | The one colour: actions, next prayer, current page |
| `--on-tint` | `#FFFFFF` | `#0E1116` | Text on tint |
| `--tint-soft` | `#EEF0FD` | `#1D2350` | Highlighted row, secondary button |
| `--danger` | `#C0262D` | `#FF7B7F` | Delete and destructive only |

Radius: 14 buttons, 20 cards, 999 chips. Spacing on a 4px grid; page gutter 20px on phones.

The old Zellige variables (`--cobalt`, `--saffron`, `--bg-tile` …) are re-pointed at these tokens, so pages not yet rebuilt still read as one app while they wait.

## Phases

### Phase 1: foundations
- `app/swiss/tokens.css`: tokens above, Inter (self-hosted), type scale, remap of the Zellige variables, Zellige patterns and uppercase labels switched off.
- `components/ui/`: TopBar, Tabs, Row, SectionHead, Card, Button, Toggle, RoundButton, Sheet, StatusDot, BigNumber.
- New `AppShell`: bottom navigation on phones, text sidebar on desktop, same props as before so every page keeps working. Command palette (Ctrl K), update banner, sign-in and notification scheduling stay.
- New `/more` page: every tool as an index, then Settings and Pro.
- Remove motion that is not a response to the user: scroll reveal, tilt cards.
- `AGENTS.md` and `.agents/rules/` updated for the Swiss system.

### Phase 2: Today and prayer
- Today: next-prayer card with the countdown and “I’ve prayed”, the five prayers as a checklist, Friday readings on Fridays.
- Prayer times: Today, Week and Month tabs, night times, calculation settings.
- Qibla: dial, bearing, distance, one instruction.

### Phase 3: Qur’an, dhikr and tracking
- Qur’an index and reader header, continue card, tabs.
- Adhkār list with counts and the reading sheet.
- Tasbīḥ round counter with goal chips.
- Qaḍāʾ with round minus and plus buttons.
- Settings as plain lists with switches.

### Phase 4: website and the rest
- Landing page (`/`) as in `07-landing-desktop.png` and `08-landing-mobile.png`.
- Public pages (about, pro, download, contact, legal) on the same header and footer.
- Remaining tools (masjids, sunnah, names, ramadan, umrah, zakat, books, halal, insights, tadabbur, ambient) on the shared TopBar.
- Slop audit across the repo (see `.agents/rules/design-rules.md`): no interpuncts in UI copy, no arrows on buttons, no uppercase eyebrows, no sparkles, no pulsing dots, no glows.
- Gates: type-check, unit tests, lint, build, Playwright. Changelog and version bump. PR to `develop`.

## Not changing
Data, storage keys, sync, prayer-time calculation, Qur’an data and audio. The redesign is presentation only.
