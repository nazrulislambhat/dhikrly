'use client';

export type SidebarIconName =
  | 'today'
  | 'salah'
  | 'qada'
  | 'qibla'
  | 'masjids'
  | 'sunnah'
  | 'adhkar'
  | 'adhkar-library'
  | 'tasbeeh'
  | 'names'
  | 'quran'
  | 'tadabbur'
  | 'books'
  | 'ramadan'
  | 'umrah'
  | 'zakat'
  | 'halal'
  | 'insights'
  | 'ambient'
  | 'settings'
  | 'all-tools';

interface SidebarToolIconProps {
  name: SidebarIconName;
  size?: number;
  className?: string;
}

/**
 * Hand-crafted Zellige geometric line icons for the 19 tools, Settings, and All-Tools switcher.
 * Follows Dhikrly Rule 26 (geometry, prayer mat/mihrab, lantern, compass, book stand — no people or sparkles).
 */
export function SidebarToolIcon({
  name,
  size = 18,
  className = 'shrink-0',
}: SidebarToolIconProps) {
  const baseProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'today':
      return (
        <svg {...baseProps}>
          <path d="M3 17h18" />
          <path d="M5 20h14" />
          <path d="M7.5 17a4.5 4.5 0 0 1 9 0" />
          <path d="M12 5v2.5" />
          <path d="M6.2 8.2l1.8 1.8" />
          <path d="M17.8 8.2L16 10" />
        </svg>
      );

    case 'salah':
      // Pointed miḥrāb arch + inner niche
      return (
        <svg {...baseProps}>
          <path d="M5 20V11.5C5 7.4 8.2 4.6 12 3c3.8 1.6 7 4.4 7 8.5V20" />
          <path d="M8.5 20v-7.5C8.5 9.8 10 8.2 12 7.2c2 1 3.5 2.6 3.5 5.3V20" />
          <path d="M3.5 20h17" />
        </svg>
      );

    case 'qada':
      return (
        <svg {...baseProps}>
          <rect x="4" y="5" width="16" height="15" rx="3" />
          <path d="M8 3v4" />
          <path d="M16 3v4" />
          <path d="M4 9.5h16" />
          <path d="M9 14.5l2 2 4-4" />
        </svg>
      );

    case 'qibla':
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="15.2 8.8 13.4 13.4 8.8 15.2 10.6 10.6 15.2 8.8" />
        </svg>
      );

    case 'masjids':
      return (
        <svg {...baseProps}>
          <path d="M12 3.5v2" />
          <path d="M7.5 12C7.5 8.8 9.6 6.8 12 5.5c2.4 1.3 4.5 3.3 4.5 6.5" />
          <path d="M5 20v-6.5h14V20" />
          <path d="M3.5 20h17" />
          <path d="M10.5 20v-3.5a1.5 1.5 0 0 1 3 0V20" />
        </svg>
      );

    case 'sunnah':
      return (
        <svg {...baseProps}>
          <path d="M14.5 4.2A7.5 7.5 0 1 0 19.8 15a6 6 0 0 1-5.3-10.8z" />
          <path d="M17.5 6.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z" />
        </svg>
      );

    case 'adhkar':
      return (
        <svg {...baseProps}>
          <rect x="5" y="4" width="14" height="16" rx="2.5" />
          <path d="M9 9h6" />
          <path d="M9 12.5h6" />
          <path d="M9 16h4" />
        </svg>
      );

    case 'adhkar-library':
      return (
        <svg {...baseProps}>
          <path d="M5 5.5h5v14H5z" />
          <path d="M10 5.5h5v14h-5z" />
          <path d="M15 7l4-.8 1 13.3-5 .5" />
        </svg>
      );

    case 'tasbeeh':
      // Beaded tasbīḥ loop with imām bead
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="5" r="1.4" />
          <circle cx="16.5" cy="7" r="1.4" />
          <circle cx="18" cy="11.8" r="1.4" />
          <circle cx="16.2" cy="16.5" r="1.4" />
          <circle cx="12" cy="18.2" r="1.6" />
          <circle cx="7.8" cy="16.5" r="1.4" />
          <circle cx="6" cy="11.8" r="1.4" />
          <circle cx="7.5" cy="7" r="1.4" />
          <path d="M12 19.8v2" />
        </svg>
      );

    case 'names':
      // Rubʿ al-Ḥizb layered square + rotated square octagram
      return (
        <svg {...baseProps}>
          <rect x="6" y="6" width="12" height="12" />
          <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
        </svg>
      );

    case 'quran':
      // Open Qur’ān on a wooden reḥāl stand
      return (
        <svg {...baseProps}>
          <path d="M4.5 7l7.5 3.2L19.5 7" />
          <path d="M4.5 7v5.5L12 15.5l7.5-3V7" />
          <path d="M12 10.2v5.3" />
          <path d="M9 14.5L6.5 20" />
          <path d="M15 14.5l2.5 5.5" />
        </svg>
      );

    case 'tadabbur':
      return (
        <svg {...baseProps}>
          <path d="M6 4.5h12v15l-6-3-6 3z" />
          <path d="M9.5 9.5h5" />
        </svg>
      );

    case 'books':
      return (
        <svg {...baseProps}>
          <rect x="5" y="4.5" width="14" height="4.5" rx="1" />
          <rect x="6" y="10" width="13" height="4.5" rx="1" />
          <rect x="4.5" y="15.5" width="14.5" height="4.5" rx="1" />
        </svg>
      );

    case 'ramadan':
      return (
        <svg {...baseProps}>
          <path d="M15.5 4.8A7.5 7.5 0 1 0 19.5 16a6.2 6.2 0 0 1-4-11.2z" />
          <circle cx="17" cy="8" r="1" />
        </svg>
      );

    case 'umrah':
      // Kaʿbah cube glyph
      return (
        <svg {...baseProps}>
          <path d="M5 8.5L12 4.5l7 4v7.5L12 20l-7-4z" />
          <path d="M5 10.5l7 4 7-4" />
          <path d="M12 14.5V20" />
        </svg>
      );

    case 'zakat':
      return (
        <svg {...baseProps}>
          <path d="M12 4.5v15" />
          <path d="M8.5 19.5h7" />
          <path d="M5.5 8h13" />
          <path d="M5.5 8L4 13.5h3L5.5 8z" />
          <path d="M18.5 8L17 13.5h3L18.5 8z" />
        </svg>
      );

    case 'halal':
      // Octagonal verified badge
      return (
        <svg {...baseProps}>
          <polygon points="8.5 4 15.5 4 20 8.5 20 15.5 15.5 20 8.5 20 4 15.5 4 8.5" />
          <path d="M9 12.2l2.1 2.1L15.3 10" />
        </svg>
      );

    case 'insights':
      return (
        <svg {...baseProps}>
          <path d="M4.5 19.5h15" />
          <rect x="6" y="12.5" width="3" height="7" rx="0.8" />
          <rect x="10.5" y="9" width="3" height="10.5" rx="0.8" />
          <rect x="15" y="5.5" width="3" height="14" rx="0.8" />
        </svg>
      );

    case 'ambient':
      // Hanging Moroccan fānūs lantern (per Design Rule 6)
      return (
        <svg {...baseProps}>
          <path d="M12 2.8v2.2" />
          <path d="M9.5 7.5L12 5l2.5 2.5" />
          <polygon points="8 7.5 16 7.5 17 14 14.5 18 9.5 18 7 14" />
          <path d="M9.5 18l1 2.5h3l1-2.5" />
          <path d="M12 10.5v4" />
        </svg>
      );

    case 'settings':
      // Octagonal rosette gear
      return (
        <svg {...baseProps}>
          <polygon points="9 3.8 15 3.8 17.5 6.5 20.2 9 20.2 15 17.5 17.5 15 20.2 9 20.2 6.5 17.5 3.8 15 3.8 9 6.5 6.5" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );

    case 'all-tools':
    default:
      return (
        <svg {...baseProps}>
          <rect x="4.5" y="4.5" width="6" height="6" rx="1.4" />
          <rect x="13.5" y="4.5" width="6" height="6" rx="1.4" />
          <rect x="4.5" y="13.5" width="6" height="6" rx="1.4" />
          <rect x="13.5" y="13.5" width="6" height="6" rx="1.4" />
        </svg>
      );
  }
}
