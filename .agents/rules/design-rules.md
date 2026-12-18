# Dhikrly design rules: 20 AI-slop indicators and our counter-rules

> Source: **"20 AI Design Slop Indicators (In under 25 seconds)"** by `@charles.unemployed`.
> Rulebook for engineering, UI design, typography and copy across **Dhikrly** (app, website, store listings, social).
> Applies to the **Swiss** design system: white, grey cards, ink, one ultramarine tint; Inter for interface text, Amiri for sacred text. See `docs/design/swiss/`.

---

## The 20 indicators

| # | Indicator | Slop pattern | Dhikrly counter-rule |
|---|---|---|---|
| **1** | **Arrows on every button** | `→`, `ChevronRight` or arrow icons on every CTA and link. | Buttons say the action: *"I've prayed Asr"*, *"Continue reading"*, *"Mark as made up"*. Chevrons only on list rows that open a page (Settings, a collapsed sidebar group) and in step flows (onboarding, ʿUmrah steps). |
| **2** | **Little dots between words** | `•`, `·` or `&middot;` between metadata, tags and features. | Write it as a sentence or a list: *"3:34 PM in Bengaluru"*, *"Tuesday 15 December 2026, 5 Rajab 1448"*. Use flex gaps or `<ul>`, never interpuncts. |
| **3** | **Overusing eyebrows** | Tiny tracked-out uppercase labels above every heading. | No uppercase labels anywhere. A small sentence-case label is allowed only when it names what the block is (*"Next prayer"*, *"Pray"* as a sidebar group). Never above a page title or a hero. |
| **4** | **Cream backgrounds** | Generic beige off-white (`#F4F1EA`, `#F7F4EB`) on every page. | Pages are white (`--bg`), cards a cool grey (`--alt`), dark mode near-black (`#0E1116`). Never warm the ground towards beige. |
| **5** | **One italic word in the headline** | One word set in italic serif for emphasis. | Headings use one weight and style throughout. No italic emphasis inside a heading. |
| **6** | **Sparkle icons** | ✨ / Lucide `Sparkles` on features, menus and badges. | **Prohibited.** Icons come only from the Dhikrly set (`components/icons/`): navigation, tool tiles and state tiles. No sparkles for Ambient, Pro or “new” features. |
| **7** | **Everything in a card** | Every text block, quote and stat in a rounded bordered box. | Lists are full-width rows with hairlines. A card is used for one thing per screen at most (the next prayer, continue reading, a total). Never a card inside a card. Long reading sits on the page. |
| **8** | **The word "quiet"** | *"quiet luxury"*, *"quiet power"*. | **Blacklisted:** quiet, calm, serene, peaceful, elevate, journey, seamless, effortless, unlock. Say what the thing does: *"Prayer times for your city, with your masjid's jamāʿah"*, *"Works without signal"*. |
| **9** | **Numbered sections** | `01.` `02.` `03.` on unrelated feature blocks. | Numbers only for real sequences: the five prayers in order, ʿUmrah and Ḥajj steps, onboarding steps, verse numbers, tasbīḥ counts. Never on feature grids, design options or marketing sections. |
| **10** | **Pulsing green dots** | Animated “live” dots on static things. | Nothing pulses. The next prayer is a ringed circle and a countdown in text. A live state (sync, audio playing) is a label or a progress bar. |
| **11** | **Blurry glows behind the hero** | Radial gradient blobs with no light source. | No glows, orbs, gradients or patterns. Surfaces are flat. |
| **12** | **Instrument Serif** | The default faux-editorial serif. | **Inter** for all interface text, **Amiri** for Qur’an, adhkār and duʿāʾ. No other families. |
| **13** | **Coloured left borders** | `border-l-4` accent strips on cards. | No accent strips. State is a `StateIcon` or `Mark`, a tint-soft row background, or a 2.5px tint underline on tabs. |
| **14** | **Three icon cards in a row** | 3-column grid of icon + title + two sentences. | The website must not use this . Show features as real app screens, a single full-width feature, or a list with one live example (today's prayer times for the visitor's city). |
| **15** | **Pills above the headline** | Badge pill (*"New"*, *"v2 live"*) above the `<h1>`. | Nothing above a headline. Version and "new" notices go in the roadmap page or a dismissible row in Today, not in the hero. |
| **16** | **The word "real"** | *"real results"*, *"for real people"*. | Banned in copy. Name the thing: *"Times calculated with the Muslim World League method"*, *"120 duʿāʾ with their sources"*. |
| **17** | **Made-up stats** | *"99% satisfaction"*, *"1M+ users"*. | No invented numbers, ever: no user counts, ratings, "trusted by", downloads or reviews until they exist and can be checked. Mockup figures (prayer counts, zakāt sums, prices) must be marked as examples and never shipped. Prayer times are always computed, never typed in. |
| **18** | **Two-word sentences** | *"One app. Every prayer. Zero ads."* | Write full sentences. Short facts in a list are fine (*"Free, no ads"*, *"Works offline"*), but not as staccato headline copy. |
| **19** | **Sections fading on scroll** | Scroll-triggered fade-ups and word reveals. | No scroll-triggered motion. Motion answers what the person did (press, state change, a number rolling) or happens once when a screen opens: a title reveal, or the homepage headline rising word by word. Nothing waits for scroll. All of it stops under reduced motion (`app/swiss/motion.css`). |
| **20** | **Dithering** | Grain, noise and dither filters. | No grain or noise. Patterns are crisp vectors: zellige tiles from `z-pattern-*`, marble veins as SVG. Photos, if used, are sharp and unfiltered. |

---

## Rules specific to Dhikrly

| # | Rule | Policy |
|---|---|---|
| **21** | **Sacred text is never generated** | Every āyah, ḥadīth, duʿāʾ and dhikr comes from a named, checked source: Qur'an from an Uthmani text (e.g. Tanzil), ḥadīth with collection, number and grading. Name the translation. Never write Arabic from memory, never machine-translate it, never cut an āyah mid-sentence. |
| **22** | **No placeholder Arabic** | No lorem ipsum in Arabic, no Qur'an text as filler, background texture or decoration behind UI. Mockups use the real text they will ship with. |
| **23** | **One transliteration style** | Macrons and dots everywhere: Ṣalāh, Adhkār, Duʿāʾ, Qaḍāʾ, Ramaḍān, Tasbīḥ. Same spelling in the app, the website and the store listing. |
| **24** | **No guilt, no gamification** | No streak flames, leaderboards, badges or "you broke your streak". Missed prayers are shown plainly (garnet outline) with the way to make them up. Notifications inform; they do not shame. |
| **25** | **No emoji** | No emoji in the UI, notifications, store listing or social posts. | Words, or an icon from the Dhikrly set where one is needed. |
| **26** | **Geometry and plants, not figures** | Illustrations and icons use geometric patterns, plants and objects (mat, lantern, compass, book stand). No people, faces or animals. |
| **27** | **Dates that depend on the moon are estimates** | Islamic dates that depend on moon sighting (Ramaḍān, ʿĪd, Ḥajj days) say *"about"* or *"expected"* and name the source. Never a confident countdown to an unconfirmed date. |
| **28** | **Times show their method** | Prayer times always show the city and the calculation method, and the method can be changed in one tap. |
| **29** | **Honest Pro** | Pro never locks prayer times, the Qur'an, adhkār, qibla or qaḍāʾ. No dark patterns: no fake timers, pre-ticked upsells or hidden cancel. Prices in mockups are placeholders until set. |
| **30** | **No AI co-author lines** | Commits and PR descriptions carry no "Co-Authored-By: Claude", Claude-Session lines or "Generated with Claude Code". |
| **31** | **Buttons: block shadow with a horizon** | Soft drop shadows, glows, gradient fills or plain hover-only buttons. | Use `Button` or the `s-btn` classes (`s-btn--primary`, `s-btn--secondary`, `s-btn--danger`) and `s-quiet` for text buttons. A solid block sits behind; hover lifts the button and stretches the line under the word; press lands it on the block and a half sun rises. The solid block is the only shadow in the app; cards stay flat. |

---

## Checks before merging any UI or copy

- Search the diff for `·`, `•`, `→`, `Sparkles`, `uppercase`, `tracking-widest`, `animate-pulse`, `blur-3xl`, `border-l-4` and the banned words in rule 8 and 16.
- Every Arabic string has a source comment next to it.
- Every number shown to users comes from data or a calculation, or is marked as an example in mockups.
- Both themes (Glaze/Night or Marble/Onyx) pass WCAG 2.1 AA, and the page reads correctly with `prefers-reduced-motion`.
