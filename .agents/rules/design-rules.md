# Dhikrly design rules: 20 AI-slop indicators and our counter-rules

> Source: **"20 AI Design Slop Indicators (In under 25 seconds)"** by `@charles.unemployed`.
> Rulebook for engineering, UI design, typography and copy across **Dhikrly** (app, website, store listings, social).
> Applies to both design systems: **Zellige** (cobalt, saffron, mint; Reem Kufi, Rubik, Amiri) and **Parchinkari** (marble, carnelian, malachite, lapis; Cormorant Garamond, Mulish, Amiri).

---

## The 20 indicators

| # | Indicator | Slop pattern | Dhikrly counter-rule |
|---|---|---|---|
| **1** | **Arrows on every button** | `→`, `ChevronRight` or arrow icons on every CTA and link. | Buttons say the action: *"I've prayed Asr"*, *"Continue reading"*, *"Mark as made up"*. Chevrons only on list rows that open a page (Settings, a collapsed sidebar group) and in step flows (onboarding, ʿUmrah steps). |
| **2** | **Little dots between words** | `•`, `·` or `&middot;` between metadata, tags and features. | Write it as a sentence or a list: *"3:34 PM in Bengaluru"*, *"Tuesday 15 December 2026, 5 Rajab 1448"*. Use flex gaps or `<ul>`, never interpuncts. |
| **3** | **Overusing eyebrows** | Tiny tracked-out uppercase labels above every heading. | No uppercase labels anywhere. A small sentence-case label is allowed only when it names what the block is (*"Next prayer"*, *"Pray"* as a sidebar group). Never above a page title or a hero. |
| **4** | **Cream backgrounds** | Generic beige off-white (`#F4F1EA`, `#F7F4EB`) on every page. | Each system has its own ground. Zellige: glaze `#EEF2FB` (cool blue-white) and white tiles. Parchinkari: marble `#F4F4F1`, a cool grey-white with veins. Never warm it towards beige, never mix the two grounds, and keep ink text crisp (`#0E1F4D` / `#2B2A28`). |
| **5** | **One italic word in the headline** | One word set in italic serif for emphasis. | Headings use one style throughout. Italic Cormorant is allowed only for a whole line of translated meaning under Arabic text (Parchinkari), never for a single word. |
| **6** | **Sparkle icons** | ✨ / Lucide `Sparkles` on features, menus and badges. | **Prohibited.** The 8-point khatam star (Zellige) and the inlay flower (Parchinkari) are our only ornaments, and they carry meaning (prayer state). No 4-point sparkles, including for Ambient, Pro or "new" features. Ambient uses a lantern. |
| **7** | **Everything in a card** | Every text block, quote and stat in a rounded bordered box. | Zellige is built from tiles, so tiles are allowed, but one level only: never a card inside a tile. Inside a tile, use rows, rules and type size. Long reading (Qur'an, adhkār, books, legal) sits on the page, not in cards. Parchinkari uses open marble with inlay rules instead of boxes. |
| **8** | **The word "quiet"** | *"quiet luxury"*, *"quiet power"*. | **Blacklisted:** quiet, calm, serene, peaceful, elevate, journey, seamless, effortless, unlock. Say what the thing does: *"Prayer times for your city, with your masjid's jamāʿah"*, *"Works without signal"*. |
| **9** | **Numbered sections** | `01.` `02.` `03.` on unrelated feature blocks. | Numbers only for real sequences: the five prayers in order, ʿUmrah and Ḥajj steps, onboarding steps, verse numbers, tasbīḥ counts. Never on feature grids, design options or marketing sections. |
| **10** | **Pulsing green dots** | Animated "live" dots on static things. | Nothing pulses. The next prayer is shown by a static saffron star and a countdown in text. A live indicator is allowed only for a real live state (sync in progress, Qur'an audio playing) and it is a label or a progress bar, not a dot. |
| **11** | **Blurry glows behind the hero** | Radial gradient blobs with no light source. | No glows, orbs or gradient washes. Depth comes from the tile pattern (Zellige) or marble veins (Parchinkari). Night theme stays flat navy; Ramaḍān pages get no "moonlight" glow. |
| **12** | **Instrument Serif** | The default faux-editorial serif. | Zellige: **Reem Kufi** (display, Arabic UI), **Rubik** (text), **Amiri** (Qur'an, adhkār, duʿāʾ). Parchinkari: **Cormorant Garamond** (display), **Mulish** (text), **Amiri** (sacred text). No other families, no system serif fallbacks in screenshots. |
| **13** | **Coloured left borders** | `border-l-4` accent strips on cards. | No accent strips. State is shown with the star (filled cobalt = prayed, saffron = next, outline = later, garnet outline = missed) or with tile colour. Callouts use a sunken background. |
| **14** | **Three icon cards in a row** | 3-column grid of icon + title + two sentences. | The website must not use this (the current Zellige landing "Everything for the day" grid breaks this rule and needs reworking). Show features as real app screens, a single full-width feature, or a list with one live example (today's prayer times for the visitor's city). |
| **15** | **Pills above the headline** | Badge pill (*"New"*, *"v2 live"*) above the `<h1>`. | Nothing above a headline. Version and "new" notices go in the roadmap page or a dismissible row in Today, not in the hero. |
| **16** | **The word "real"** | *"real results"*, *"for real people"*. | Banned in copy. Name the thing: *"Times calculated with the Muslim World League method"*, *"120 duʿāʾ with their sources"*. |
| **17** | **Made-up stats** | *"99% satisfaction"*, *"1M+ users"*. | No invented numbers, ever: no user counts, ratings, "trusted by", downloads or reviews until they exist and can be checked. Mockup figures (prayer counts, zakāt sums, prices) must be marked as examples and never shipped. Prayer times are always computed, never typed in. |
| **18** | **Two-word sentences** | *"One app. Every prayer. Zero ads."* | Write full sentences. Short facts in a list are fine (*"Free, no ads"*, *"Works offline"*), but not as staccato headline copy. |
| **19** | **Sections fading on scroll** | Scroll-triggered fade-ups and word reveals. | No scroll reveals. Page transitions in the app stay short (under 200 ms) and functional, and are off when `prefers-reduced-motion` is set. Counters (tasbīḥ) may animate the number; text never waits for an animation. |
| **20** | **Dithering** | Grain, noise and dither filters. | No grain or noise. Patterns are crisp vectors: zellige tiles from `z-pattern-*`, marble veins as SVG. Photos, if used, are sharp and unfiltered. |

---

## Rules specific to Dhikrly

| # | Rule | Policy |
|---|---|---|
| **21** | **Sacred text is never generated** | Every āyah, ḥadīth, duʿāʾ and dhikr comes from a named, checked source: Qur'an from an Uthmani text (e.g. Tanzil), ḥadīth with collection, number and grading. Name the translation. Never write Arabic from memory, never machine-translate it, never cut an āyah mid-sentence. |
| **22** | **No placeholder Arabic** | No lorem ipsum in Arabic, no Qur'an text as filler, background texture or decoration behind UI. Mockups use the real text they will ship with. |
| **23** | **One transliteration style** | Macrons and dots everywhere: Ṣalāh, Adhkār, Duʿāʾ, Qaḍāʾ, Ramaḍān, Tasbīḥ. Same spelling in the app, the website and the store listing. |
| **24** | **No guilt, no gamification** | No streak flames, leaderboards, badges or "you broke your streak". Missed prayers are shown plainly (garnet outline) with the way to make them up. Notifications inform; they do not shame. |
| **25** | **No emoji** | No emoji in the UI, notifications, store listing or social posts. Use the star, the flower or a line icon. |
| **26** | **Geometry and plants, not figures** | Illustrations and icons use geometric patterns, plants and objects (mat, lantern, compass, book stand). No people, faces or animals. |
| **27** | **Dates that depend on the moon are estimates** | Islamic dates that depend on moon sighting (Ramaḍān, ʿĪd, Ḥajj days) say *"about"* or *"expected"* and name the source. Never a confident countdown to an unconfirmed date. |
| **28** | **Times show their method** | Prayer times always show the city and the calculation method, and the method can be changed in one tap. |
| **29** | **Honest Pro** | Pro never locks prayer times, the Qur'an, adhkār, qibla or qaḍāʾ. No dark patterns: no fake timers, pre-ticked upsells or hidden cancel. Prices in mockups are placeholders until set. |
| **30** | **No AI co-author lines** | Commits and PR descriptions carry no "Co-Authored-By: Claude", Claude-Session lines or "Generated with Claude Code". |

---

## Checks before merging any UI or copy

- Search the diff for `·`, `•`, `→`, `Sparkles`, `uppercase`, `tracking-widest`, `animate-pulse`, `blur-3xl`, `border-l-4` and the banned words in rule 8 and 16.
- Every Arabic string has a source comment next to it.
- Every number shown to users comes from data or a calculation, or is marked as an example in mockups.
- Both themes (Glaze/Night or Marble/Onyx) pass WCAG 2.1 AA, and the page reads correctly with `prefers-reduced-motion`.
