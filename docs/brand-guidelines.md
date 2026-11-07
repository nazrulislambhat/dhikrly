# Dhikrly Brand Guidelines & Color System

> **Identity:** *Sanctuary Cypress & Alabaster Linen*  
> **Philosophy:** *Sacred presence of mind (Khushū‘), architectural precision, zero decorative clutter.*

---

## 1. Brand Color System

Dhikrly moves away from both the generic slate/zinc defaults and chaotic multi-colored palettes. The visual language is inspired by sacred Islamic illuminated manuscripts, ancient Mediterranean cypress trees, and timeless architectural discipline.

### Palette Architecture

| Role | Light Mode Token | Hex | Dark Mode Token | Hex | Intended Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Canvas** | `--app-bg` | `#FBF9F5` | `--app-bg` | `#060B09` | Warm alabaster linen (Light) / Midnight cypress pitch (Dark) |
| **Surface** | `--app-surface` | `#FFFFFF` | `--app-surface` | `#0D1513` | Crisp elevated cards and containers |
| **Hover Surface**| `--app-surface-hover` | `#F5F2EB` | `--app-surface-hover` | `#13201D` | Interactive states and tab buttons |
| **Hairline Border**| `--app-border` | `#E8E2D5` | `--app-border` | `rgba(226,238,233,0.09)` | Subtle 1px structural framing |
| **Primary Ink** | `--app-ink` | `#121816` | `--app-ink` | `#F5F8F7` | High-contrast body text with subtle pine undertone |
| **Muted Ink** | `--app-muted` | `#586561` | `--app-muted` | `#8B9E98` | Secondary labels, timestamps, metadata |
| **Brand Cypress**| `--app-primary` | `#0A382C` | `--app-primary` | `#14B8A6` | Noble sanctuary pine (Light) / Illuminated jade jewel (Dark) |
| **Primary Light**| `--app-primary-light`| `#EBF5F1` | `--app-primary-light`| `rgba(20,184,166,0.14)`| Active navigation badges and selected state fills |
| **Antique Brass** | `--app-link` | `#99732E` | `--app-link` | `#D4AF37` | Warm gilded champagne brass for subtle warm accents |
| **Proscription** | `--danger` | `#E11D48` | `--danger` | `#FB7185` | Dedicated crimson strictly for Makrooh prayer alerts |

---

## 2. Tiny Border Radius Specifications

Large rounded pills and bubbly corners are strictly avoided. All interface elements use architectural, micro-radii to ensure a sharp, tactile software aesthetic.

- **`--radius-xs` (2px):** Micro indicators, keyboard shortcuts (`Cmd+K`), tiny counter badges.
- **`--radius-sm` (4px):** Standard buttons, text inputs, icon containers, navigation links, segmented control tabs.
- **`--radius-md` (4px):** Dropdown menus, tooltips, popovers.
- **`--radius-lg` (6px):** Primary app cards, prayer time rows, bento cards.
- **`--radius-xl` (6px):** Floating banners, notification toasts.
- **`--radius-2xl` (8px):** Main modal dialogs, bottom floating navigation dock, mobile sheets.
- **`--radius-3xl` (8px):** Maximum outer envelope boundary.

---

## 3. Layout & Container Rules (Take Control Architecture)

- **Max-Width Discipline:**  
  The core app shell does not stretch infinitely across wide or high-density displays. It is anchored inside a centered container:
  $$\text{Container Width} = \min(100\% - 1.5\text{rem},\, 54\text{rem} \ [864\text{px}])$$
- **Hairline Framing:**  
  Surfaces are defined by clean 1px hairline borders (`#E8E2D5` / `rgba(226,238,233,0.09)`) rather than heavy dropshadows or gradient outlines.
- **Elevation:**  
  Ambient, diffuse 1px shadows (`rgba(10, 24, 20, 0.04)`) replace heavy colored glows.

---

## 4. Motion & Image Zoom Curves (Origin Brand System)

Media previews, cards, and interactive showcase containers use the signature smooth cubic-bezier scale animation:

```css
.origin-zoom-card {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-lg, 6px);
}

.origin-zoom-target {
  transition: transform 0.75s cubic-bezier(0.16, 1, 0.3, 1), filter 0.75s ease;
  will-change: transform;
}

.origin-zoom-card:hover .origin-zoom-target,
.group:hover .origin-zoom-target {
  transform: scale(1.045);
}
```

---

## 5. Typography System

- **UI & Display:** *Plus Jakarta Sans*  
  Geometric, neutral sans-serif with tight letter-spacing (`tracking-tight`) for interface navigation, headers, and status cards.
- **Refined Editorial:** *Cormorant Garamond*  
  Understated classical serif reserved for prayer time headings and quotes.
- **Sacred Scripture:** *Scheherazade New* & *Amiri*  
  Authentic Naskh calligraphy calibrated for high legibility, proper Tashkeel vowel marks, and dignified sacred reading.
