import type { SanctuaryGlyph } from '@/components/SanctuaryIcon';

/** Every place in the app, shared by the sidebar, the phone menu, search and Today. */
export interface NavItem {
  href: string;
  label: string;
  section: string;
  glyph: SanctuaryGlyph;
  /** Other section ids that should highlight this item. */
  aliases?: string[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Bottom tab bar on phones (the fifth slot, "More", opens the drawer). */
export const TAB_ITEMS: NavItem[] = [
  { href: '/today', label: 'Today', section: 'today', glyph: 'today' },
  { href: '/salah', label: 'Ṣalāh', section: 'salah', glyph: 'salah' },
  { href: '/adhkar', label: 'Adhkār', section: 'adhkar', glyph: 'adhkar', aliases: ['adhkaar'] },
  { href: '/quran', label: 'Qur’an', section: 'quran', glyph: 'quran' },
];

/** Drawer (phone) and sidebar (tablet/desktop) navigation. */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Worship',
    items: [
      ...TAB_ITEMS,
      { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh', glyph: 'tasbih' },
    ],
  },
  {
    title: 'Daily practice',
    items: [
      { href: '/sunnah', label: 'Daily Sunnah', section: 'sunnah', glyph: 'sunnah' },
      { href: '/tadabbur', label: 'Duʿā for life', section: 'tadabbur', glyph: 'dua' },
      { href: '/adhkar/library', label: 'Ḥiṣn al-Muslim', section: 'adhkar-library', glyph: 'library' },
      { href: '/names', label: '99 Names', section: 'names', glyph: 'names' },
      { href: '/books', label: 'Fiqh library', section: 'books', glyph: 'library' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { href: '/qibla', label: 'Qibla', section: 'qibla', glyph: 'qibla' },
      { href: '/halal', label: 'Halal scanner', section: 'halal', glyph: 'halal' },
      { href: '/masjids', label: 'Local masjids', section: 'masjids', glyph: 'masjid' },
      { href: '/qada', label: 'Qaḍāʾ tracker', section: 'qada', glyph: 'qada' },
    ],
  },
  {
    title: 'Seasons & pillars',
    items: [
      { href: '/ramadan', label: 'Ramaḍān', section: 'ramadan', glyph: 'ramadan', aliases: ['ramadhan'] },
      { href: '/zakat', label: 'Zakāt', section: 'zakat', glyph: 'zakat' },
      { href: '/umrah', label: 'Ḥajj & ʿUmrah', section: 'umrah', glyph: 'umrah' },
    ],
  },
  {
    title: 'Heart & growth',
    items: [
      { href: '/ambient', label: 'Ambient focus', section: 'ambient', glyph: 'lamp' },
      { href: '/insights', label: 'Insights', section: 'insights', glyph: 'insights' },
    ],
  },
];

export const FOOTER_ITEMS: NavItem[] = [
  { href: '/download', label: 'Apps & offline', section: 'download', glyph: 'download' },
  { href: '/settings', label: 'Settings & themes', section: 'settings', glyph: 'settings' },
];

export const ALL_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...FOOTER_ITEMS];

export function isActiveItem(item: NavItem, active: string): boolean {
  return item.section === active || Boolean(item.aliases?.includes(active));
}

export function sectionLabel(active: string): string {
  return ALL_ITEMS.find((item) => isActiveItem(item, active))?.label ?? 'Dhikrly';
}


/** The group that holds the current page, so it can start open. */
export function groupOf(active: string): string | null {
  return NAV_GROUPS.find((g) => g.items.some((item) => isActiveItem(item, active)))?.title ?? null;
}

/** Fired to open the full menu (the launcher sheet) from anywhere, e.g. Today's "All tools". */
export const OPEN_LAUNCHER_EVENT = 'dhikrly:open-launcher';
