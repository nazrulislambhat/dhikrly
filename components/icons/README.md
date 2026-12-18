# Dhikrly icons

One set, drawn for Dhikrly. Sheet: `docs/design/swiss/icons.png`.

- 24px grid, 1.75 stroke (2 for the active pill item), round caps and joins, no fills.
- Prayers each have their own sky (`fajr` to `isha`), so a list of prayers reads as the day.
- Draw in `currentColor`. Colour comes from the parent: ink, ink-2 or tint.

## Where icons go

- **Navigation:** the pill bar (`AppShell`) and the More page.
- **Tool identity:** `ToolIcon` (quiet grey tile) at the start of a row that opens a tool. Look the name up in `TOOL_ICON` by route section.
- **State:** `StateIcon` for anything that can be done, next, not yet or missed (prayers, adhkār sets, readings). Done shows a tick badge; next has a tint ring that breathes; missed is red. Never use a plain radio circle for state.
- **Small markers:** `Mark` from `components/ui` for numbers (sūrah, step) and tiny state ticks inside dense lists.

Buttons and links are words. Don't put an icon in a button unless the button has no room for a word (the round counter, a close control).

## Adding one

1. Add the name to `DhikrlyIconName` and its paths to `PATHS` with a one-line comment saying what it shows.
2. If it is a tool, add it to `TOOL_ICON`.
3. Regenerate the sheet and check it at 22px and 36px in light and dark.
