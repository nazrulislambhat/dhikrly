Dhikrly design system: Parchinkari

All UI work in this repo follows the Parchinkari design system in design-system/.

Before building or changing any screen or component:

Read design-system/README.md (principles, colour rules, type, spacing, writing style).
Read the guidelines for each component you touch in design-system/components/<Name>/README.md.
Use only the tokens in design-system/tokens.json / design-system/tokens.css. Never hard-code a colour, size, radius or font. In Tailwind, use the theme in design-system/tailwind-theme.css (e.g. bg-lapis, text-ink, font-display).
Reuse the pk- classes in design-system/components/bundle.css where they fit.

Rules that are easy to get wrong:

Corners are square (radius-0) everywhere; round only for dots and the flower centre.
No shadows except shadow-overlay on menus, sheets and dialogs. Use frame rules and vein dividers instead.
No gradients. Colour has meaning: carnelian = a kept prayer / current tab, lapis = next prayer / primary action (one primary button per view), malachite = vines and success, jasper = flower centres only, never text.
State is always written in words too ("Prayed", "Next, in 33 min").
Arabic is always shown with its English meaning in the translation style.
Support both themes via data-theme="marble" and data-theme="onyx".
Open design-system/components/gallery.html to see every component in both themes.