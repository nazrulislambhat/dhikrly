export interface NavTool {
  href: string;
  label: string;
  section: string;
}

export interface NavGroup {
  title: string;
  items: NavTool[];
}

/** Every tool in the app, grouped the way the sidebar and the More page list them. */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Pray',
    items: [
      { href: '/today', label: 'Today', section: 'today' },
      { href: '/salah', label: 'Prayer times', section: 'salah' },
      { href: '/qibla', label: 'Qibla', section: 'qibla' },
      { href: '/qada', label: 'Qaḍāʾ', section: 'qada' },
      { href: '/masjids', label: 'Masjids', section: 'masjids' },
      { href: '/sunnah', label: 'Sunnah fasts', section: 'sunnah' },
    ],
  },
  {
    title: 'Read',
    items: [
      { href: '/quran', label: 'Qur’an', section: 'quran' },
      { href: '/tadabbur', label: 'Tadabbur', section: 'tadabbur' },
      { href: '/books', label: 'Books', section: 'books' },
    ],
  },
  {
    title: 'Remember',
    items: [
      { href: '/adhkar', label: 'Adhkār', section: 'adhkar' },
      { href: '/adhkar/library', label: 'Duʿāʾ library', section: 'adhkar-library' },
      { href: '/tasbeeh', label: 'Tasbīḥ', section: 'tasbeeh' },
      { href: '/names', label: '99 Names', section: 'names' },
    ],
  },
  {
    title: 'Seasons',
    items: [
      { href: '/ramadan', label: 'Ramaḍān', section: 'ramadan' },
      { href: '/umrah', label: 'Ḥajj and ʿUmrah', section: 'umrah' },
      { href: '/zakat', label: 'Zakāt', section: 'zakat' },
    ],
  },
  {
    title: 'Everyday',
    items: [
      { href: '/halal', label: 'Halal scanner', section: 'halal' },
      { href: '/insights', label: 'Insights', section: 'insights' },
      { href: '/ambient', label: 'Ambient', section: 'ambient' },
    ],
  },
];

export type BottomTab = 'today' | 'prayer' | 'quran' | 'dhikr' | 'more';

export const BOTTOM_TABS: { id: BottomTab; href: string; label: string }[] = [
  { id: 'today', href: '/today', label: 'Today' },
  { id: 'prayer', href: '/salah', label: 'Prayer' },
  { id: 'quran', href: '/quran', label: 'Qur’an' },
  { id: 'dhikr', href: '/adhkar', label: 'Dhikr' },
  { id: 'more', href: '/more', label: 'More' },
];

const TAB_BY_SECTION: Record<string, BottomTab> = {
  home: 'today',
  today: 'today',
  salah: 'prayer',
  qibla: 'prayer',
  qada: 'prayer',
  masjids: 'prayer',
  quran: 'quran',
  tadabbur: 'quran',
  books: 'quran',
  adhkar: 'dhikr',
  adhkaar: 'dhikr',
  'adhkar-library': 'dhikr',
  tasbeeh: 'dhikr',
  names: 'dhikr',
};

/** Which bottom tab lights up for a page. Anything not listed belongs to More. */
export function bottomTabFor(section: string): BottomTab {
  return TAB_BY_SECTION[section] ?? 'more';
}
