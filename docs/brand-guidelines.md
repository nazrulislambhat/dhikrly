# Dhikrly Brand Guidelines & Color System

> **Identity:** *Coolors 5-Color Sacred Forest & Gilded Gold (`#073B3A` · `#0B6E4F` · `#08A045` · `#6BBF59` · `#DDB771`)*  
> **Source:** [coolors.co/073b3a-0b6e4f-08a045-6bbf59-ddb771](https://coolors.co/073b3a-0b6e4f-08a045-6bbf59-ddb771)  
> **Philosophy:** *Sacred presence of mind (Khushū‘), architectural precision, timeless Islamic calligraphy and illuminated manuscript heritage, zero decorative clutter.*

---

## 1. The 5-Color System

The entire Dhikrly interface is constructed strictly from these 5 colors:

| Color | Hex | Role | Light Mode Role | Dark Mode Role |
| :--- | :--- | :--- | :--- | :--- |
| **Deep Pine Teal** | `#073B3A` | Core Brand Anchor | Primary high-contrast body ink (`--app-ink`), button hover | Nocturnal surface cards (`--app-surface`), dark container framing |
| **Forest Sanctuary** | `#0B6E4F` | Primary Brand | Primary action buttons (`--app-primary`), brand headers | Subtle secondary badges, dark header accents |
| **Vivid Sunnah Green** | `#08A045` | Active / Success Indicator | Completed checks, active status dots, progress highlights | Completed checks, active prayer indicator, streak glows |
| **Apple Sage** | `#6BBF59` | Structural & Glow | Hairline structural borders (`--app-border`), light hover fills | Primary interactive button (`--app-primary`), high-contrast borders |
| **Antique Gilded Gold**| `#DDB771` | Warm Gilded Accent | Warm links (`--app-link`), Makrooh prayer alerts, star icons | Gilded links, Makrooh warning alerts, golden badges |

### Palette Architecture & Tokens

| Token | Light Mode Value | Dark Mode Value | Function |
| :--- | :--- | :--- | :--- |
| `--app-bg` | `#F8FAF6` (Ivory Sage) | `#041D1C` (Midnight Forest) | Outer canvas background |
| `--app-surface` | `#FFFFFF` | `#073B3A` (Deep Pine Sanctuary) | Elevated cards and containers |
| `--app-surface-hover` | `#F0F6EC` | `#0B4E4D` | Hover interaction fill |
| `--app-border` | `#D2E7C9` | `rgba(107, 191, 89, 0.22)` | 1px hairline framing |
| `--app-ink` | `#073B3A` | `#F2F8EE` | Primary high-contrast text |
| `--app-muted` | `#3D6B5E` | `#8DBEA9` | Metadata, timestamps, subtitles |
| `--app-primary` | `#0B6E4F` | `#0B6E4F` | Main action buttons |
| `--app-primary-fg` | `#FFFFFF` | `#FFFFFF` | Foreground text on primary actions |
| `--app-link` | `#A67E33` | `#DDB771` | Links, CTAs, Makrooh warning alerts |
| `--app-accent` | `#08A045` | `#08A045` | Completed and active status |

---

## 2. Tiny Border Radius Specifications

Large rounded pills and bubbly corners are strictly avoided. All interface elements use architectural micro-radii:

- **`--radius-xs` (2px):** Micro indicators, keyboard shortcuts (`Cmd+K`), tiny counter badges.
- **`--radius-sm` (4px):** Standard buttons, text inputs, icon containers, navigation links, segmented control tabs.
- **`--radius-md` (4px):** Dropdown menus, tooltips, popovers.
- **`--radius-lg` (6px):** Primary app cards, prayer time rows, bento cards.
- **`--radius-xl` (6px):** Floating banners, notification toasts.
- **`--radius-2xl` (8px):** Main modal dialogs, bottom floating navigation dock, mobile sheets.
- **`--radius-3xl` (8px):** Maximum outer envelope boundary.

---

## 3. Responsive Layout Discipline

- **Container Constraint:**  
  All app pages and navigation shells use a standardized maximum width:
  $$\text{Container Width} = \min(100\% - 2\text{rem},\, 72\text{rem} \ [1152\text{px}])$$
- **Button Wrap Protection:**  
  All action buttons and chips enforce `whitespace-nowrap shrink-0` to prevent awkward word wrapping across mobile and tablet viewports.
