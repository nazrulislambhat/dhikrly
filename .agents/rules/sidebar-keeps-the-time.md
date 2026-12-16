# Sidebar: "The sidebar keeps the time"

Pictures: `docs/design/sidebar-keeps-the-time/` (01 to 05). Match them. Colours: `design-system/period-tokens.css`.

## What it is
The app's desktop sidebar (and the phone header) takes the colour of the part of the day the user is in. The big heading in the sidebar names that part of the day; a band at the foot shows the next part, in its own colour, with a countdown.

## Six periods (from the user's own location and calculation method)
| data-period | Heading | Starts | Ends | Under the heading |
|---|---|---|---|---|
| fajr | Fajr | Fajr time | sunrise | until sunrise at {time} |
| duha | Ḍuḥā | sunrise | Dhuhr | until Dhuhr at {time} |
| dhuhr | Dhuhr (Jumuʿah on Fridays) | Dhuhr | Asr | until Asr at {time} |
| asr | Asr | Asr | Maghrib | until Maghrib at {time} |
| maghrib | Maghrib | Maghrib | Isha | until Isha at {time} |
| isha | Isha | Isha | next Fajr | until Fajr at {time} |

Use the existing prayer-time code; do not add a new calculation. The period must update at each boundary without a reload (schedule the next change with a timer, and recheck on window focus and after sleep).

## Desktop sidebar (240px)
- Top: "Dhikrly" (Reem Kufi 20), then the period name (Reem Kufi 44, line-height 1), then the "until …" line (Rubik 14, `--period-muted`).
- List: the user's 8 pinned tools (Rubik 15). Current page: weight 600, `--period-text`, with a 9px khatam star in `--period-star` before it. Others: `--period-muted`. Then "All 19 tools" (600).
- "All 19 tools" swaps the list for all tools in five groups (Pray, Remember, Read, Seasons, Everyday), with "Show my 8 only" to go back. Heading drops to 30px in this state.
- Settings link above the band.
- Band: full width, `--next-bg` / `--next-text`, 14px star in `--next-star`, text like "Asr in 33 min" or "Fajr in 7 hr 13 min". The band is a button that opens Ṣalāh times.
- Collapsed (76px): star, period name (Reem Kufi 13), icons for the 8 tools, All tools, Settings; band shows next prayer name and time.

## Phone
The Today header takes `--period-bg` (period name 52px, "until …" line, five prayer stars). The band sits directly under the header. The tab bar does not change.

## Behaviour
- Colour change: 600 ms fade of background and text; none with `prefers-reduced-motion`. If a dialog is open or audio is playing, wait until it closes.
- Settings, Appearance: "Sidebar follows the time" (on by default). Off sets `data-period-sidebar="off"`.
- Same six colours in Glaze and Night themes; only the page changes.
- Colour is never the only signal: the period name is always written.
- All text pairs pass WCAG AA; do not change the colour values without rechecking contrast.

## Do not
- No gradients between periods, no glows, no pulsing dots, no emoji (see `.agents/rules/design-rules.md`).
- No invented countdowns: every time comes from the prayer-time engine.
