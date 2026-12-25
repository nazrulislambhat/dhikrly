# Swiss redesign plan

Branch: `feat/swiss-redesign` (from `develop`). Pictures in this folder are the reference for every screen. The redesign changes presentation only: data, storage keys, sync, prayer-time calculation, Qur’an data and audio stay as they are.

## The look

- Phone first; looks like an app on any phone, not tied to iPhone or Android.
- White pages, grey cards (`--alt`), ink text, hairline dividers, one colour: ultramarine `--tint`.
- **Inter** for interface text, **Amiri** for Qur’an, adhkār and duʿāʾ (always with meaning and a named source).
- Big tabular numerals for the figure that matters (countdown, counts, bearing).
- Light and dark, following the phone unless the user picks one.
- **Custom icons, not radio circles.** Dhikrly has its own icon set (`components/icons/DhikrlyIcon.tsx`). State is shown by the icon’s tile: solid tint with a small tick when done, ringed tint when next, grey when not yet, red when missed (`StateIcon`). No plain radio-style circles for lists.
- **Pill bottom bar everywhere.** One floating pill centred at the bottom on phones, tablets and desktop: Today, Prayer, Qur’an, Dhikr, More, and Search on wider screens. No sidebar.
- No third-party icon set in the interface (no lucide). Icons appear in navigation and as the identity of items in a list (a prayer, an adhkār set, a Friday reading), never as decoration on buttons or cards.

## Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#0E1116` | Page |
| `--alt` | `#F4F5F8` | `#171B22` | Cards, search fields, icon tiles when later |
| `--fill` | `#EEF0F4` | `#232833` | Controls, progress tracks |
| `--line` | `#E6E8EE` | `#252A33` | Dividers |
| `--ink` | `#121A2B` | `#EEF0F5` | Text |
| `--ink-2` | `#5F6777` | `#9AA1B1` | Secondary text |
| `--ink-3` | `#A3A8B5` | `#5B6170` | Done, disabled, decoration only |
| `--tint` | `#0B7A50` | `#3FCF95` | Actions, next prayer, current page |
| `--on-tint` | `#FFFFFF` | `#0E1116` | Text and icons on tint |
| `--tint-soft` | `#EEF0FD` | `#1D2350` | Highlighted row, next-state icon tile |
| `--danger` | `#C0262D` | `#FF7B7F` | Delete and missed only |

All text pairs checked against WCAG AA (lowest is 5.2:1). Radius 14 buttons, 12 icon tiles, 20 cards, 999 pills. 4px grid, 20px phone gutter.

## Phases

Each phase ends with: type-check, unit tests, no new lint errors against `develop`, no hydration or console errors on the pages it touched (phone and desktop, light and dark), and one commit.

### Phase 1: foundations — done (`d4aef66`)
- `app/swiss/tokens.css`, Inter self-hosted, Tailwind names; Zellige variables re-pointed so untouched pages already follow.
- `components/ui/`: TopBar, Tabs, Row, SectionHead, Card, Button, Toggle, RoundButton, StatusDot, Sheet, BigNumber.
- AppShell with phone bottom bar and a desktop sidebar (the sidebar is replaced in phase 4).
- `/more` page; scroll-reveal and tilt motion removed; AGENTS.md and design rules updated.

### Phase 2: Today, prayer times, qibla — done (`0fc4b45`)
- Today: next-prayer card, mark the current prayer, prayer checklist, Friday readings.
- Prayer times: Today, Week, Month tabs; night times; calculation settings. Old tracker moved to `/salah/log` (Log tab).
- Qibla: dial, bearing, distance, plain instruction; compass permission and city list kept.
- Hijri dates as “9 Rajab 1448”.

### Phase 3: Qur’an, dhikr and tracking — done
- Pill bar on every screen size replaces the phone bar and the desktop sidebar. Search, theme and account are reached through Search and More.
- Qaḍāʾ: total card, round minus and plus per prayer, daily pace, estimate sheet.
- Tasbīḥ: round counter, goal chips, dhikr list, after-prayer sequence, sound and vibration, bead sound.
- Adhkār: TopBar, Daily and 10k Istighfār tabs, sets as rows, your duʿāʾ, sound and sync rows.
- Adhkār reading (`DhikrFlowModal`): full-screen reader with text controls, a round counter and Previous and Count buttons.
- Duʿāʾ library: TopBar with back, category chips, entries as divided articles, display options in a Sheet.
- Qur’an: TopBar, continue-reading card, text toolbar, plain numbers for sūrahs, juzʾ and verses.
- Settings: TopBar with Save, Light, Dark and System theme, no arrows on links, “sidebar follows the time” removed.
- Prayer log: one-line day summary, Day, Insights and Masjids tabs, each prayer as a row with its icon and On time, Jamāʿah, Late and Missed chips.
- Legacy `z-*` classes restyled to the Swiss primitives so screens not yet rebuilt match. Phase 6 removes them.
- Done early from phase 4: `StateIcon` in Today, Prayer times, Adhkār sets and the prayer log.

### Phase 4: custom icons — done
- `DhikrlyIcon` covers every tool (masjid, qaḍāʾ, fasts, tadabbur, library, 99 Names, duʿāʾ, Ramaḍān, Kaʿbah, zakāt, halal, insights, ambient, settings, log, qibla, bell and more). Sheet: `icons.png`. Rules: `components/icons/README.md`.
- `ToolIcon` and `TOOL_ICON` put the tool icons on the More page and in Search.
- `StatusDot` removed; `StateIcon` everywhere, `Mark` for small markers and numbers.
- AGENTS.md and design rules updated.
- Still to do in phase 7: Lucide icons inside older tool screens (about 40 files).

### Phase 5: website — done
- Landing page (`/`) as in `07-landing-desktop.png` and `08-landing-mobile.png`: hero with real app screens (`public/site/`), today’s times for the visitor’s city with “Use my location”, three feature spreads, privacy band, a Free and Support section that matches how Dhikrly is actually funded (no made-up Pro price), footer.
- `components/site/SiteShell.tsx` (header, footer, `PageHead`) replaces `PublicShell` and `HeroPanel` on about, pro, download, contact, careers, tech, pipeline, privacy and terms.
- Not-found, error and global-error pages rewritten. Global error repeats the token values because the stylesheet may not have loaded.
- Link preview and social banners regenerated in the Swiss look (`public/social/dhikrly-*.png`).
- Still Zellige inside: the bodies of the about, pro, download and contact pages and the install prompt. Phase 6 covers them.

### Phase 6: remaining tools and modals — done
- `components/zellige` and `app/zellige` deleted. The old class and variable names live on in `app/swiss/compat.css` and `compat-theme.css`, drawn in the Swiss look, until each screen is rebuilt on the primitives.
- `KhatamStar` replaced by `Mark` in all 39 files; the patterned blocks are grey cards.
- Tool screens share the TopBar title size and side margins.
- Every modal opens as a bottom sheet on phones (handle, slide up) and a centred card on wider screens.
- Settings rebuilt: a live preview of today’s times that rolls as you change the method or Asr, section headings with icons, theme picker with drawings of each theme, Arabic size with a live sample.
- Homepage rebuilt around the visitor’s own day: next prayer, the day as a line with now on it, then Fajr to the last third of the night.
- Motion: `app/swiss/motion.css` (press, sliding pill and tab underline, ticks drawing, numbers rolling, tasbīḥ ring and pulse, sheets, title and word reveals, scroll reveals on the website). All off under reduced motion.

### Phase 7: audit, tests and release — done (v2.6.0)
- Slop sweep across the repo: interpuncts, arrows, uppercase labels, emoji, glows and the words the copy rules ban. Lucide removed; `components/icons/glyphs.tsx` draws the few remaining utility glyphs in our style.
- `app/swiss/compat.css` and `compat-theme.css` deleted. Every `z-*` class now lives in `app/swiss/components.css`, written in Swiss tokens; legacy colour names were rewritten across about 100 files.
- About, Support, Download and the install prompt rebuilt. Accent colour follows the signed-in account.
- No sideways scrolling at 320, 360, 375 and 390px on any route.
- Lint at zero errors and zero warnings. Test files may use loose types; arguments starting with `_` may go unused.
- Playwright: new `e2e/swiss-shell.spec.ts` (pill bar, Today marking, accent colour). Older specs updated for the new copy and for grouped Muṣḥaf pages.
- Horizon wallpapers in `public/wallpapers`, drawn by `scripts/horizon-wallpapers.py`. The pictures in this folder are screenshots of the app (the Qur’an one stays a drawing, since the reader needs the network).

### Buttons and checkboxes — done (v2.7.0)
- Buttons are flat, as in the Android app (design rule 31): `Button`, `s-btn s-btn--primary|secondary|danger`, `s-quiet` for text buttons and TopBar actions. On/off buttons show tint on soft tint when on (`is-on` or `aria-pressed`).
- One checkbox, flat like the buttons: `Check` in `components/ui/Check.tsx`. `Mark` without a number now renders it, and native checkboxes get the same drawing from CSS. Decorative bullets are the Horizon mark in miniature (`Bullet`); "Copied" uses a plain `Tick`.
- One "chosen" look for every choice (`z-chip.is-on`, `s-opt.is-on`): soft tint with a tint ring.
- Favourites use `KeepIcon` (a bookmark with the half sun) instead of ★ and ☆.
- Offline Qur'an: a Juz download no longer leaves the queue stuck when no service worker is active (the Background Fetch check waited on `serviceWorker.ready`, which never settles without one).
- `03-quran.png` is a screenshot of the reader with Al-Fātiḥah from alquran.cloud (Uthmani text, Saheeh International).

## Known issues
- None open from the redesign.
