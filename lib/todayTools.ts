/** Customisable tool grid on the Today page. */

import type { SanctuaryGlyph } from '@/components/SanctuaryIcon';

export interface TodayTool {
  href: string;
  label: string;
  glyph: SanctuaryGlyph;
}

/** Every tool that can appear in the Today grid. */
export const TOOL_CATALOGUE: TodayTool[] = [
  { href: '/adhkar',         label: 'Adhkār',          glyph: 'adhkar'   },
  { href: '/salah',          label: 'Ṣalāh',           glyph: 'salah'    },
  { href: '/quran',          label: 'Qurʾān',          glyph: 'quran'    },
  { href: '/tasbeeh',        label: 'Tasbīḥ',          glyph: 'tasbih'   },
  { href: '/sunnah',         label: 'Daily Sunnah',    glyph: 'sunnah'   },
  { href: '/qibla',          label: 'Qibla',           glyph: 'qibla'    },
  { href: '/masjids',        label: 'Local masjids',   glyph: 'masjid'   },
  { href: '/qada',           label: 'Qaḍāʾ tracker',  glyph: 'qada'     },
  { href: '/tadabbur',       label: 'Duʿā for life',   glyph: 'dua'      },
  { href: '/adhkar/library', label: 'Ḥiṣn al-Muslim', glyph: 'library'  },
  { href: '/names',          label: '99 Names',        glyph: 'names'    },
  { href: '/books',          label: 'Fiqh library',    glyph: 'library'  },
  { href: '/halal',          label: 'Halal scanner',   glyph: 'halal'    },
  { href: '/ramadan',        label: 'Ramaḍān',         glyph: 'ramadan'  },
  { href: '/zakat',          label: 'Zakāt',           glyph: 'zakat'    },
  { href: '/umrah',          label: 'Ḥajj & ʿUmrah',  glyph: 'umrah'    },
  { href: '/ambient',        label: 'Ambient focus',   glyph: 'lamp'     },
  { href: '/insights',       label: 'Insights',        glyph: 'insights' },
];

export const DEFAULT_TODAY_TOOLS: string[] = [
  '/adhkar',
  '/salah',
  '/quran',
  '/sunnah',
  '/masjids',
  '/qada',
];

export const MAX_TODAY_TOOLS = 12;
export const TODAY_TOOLS_KEY = 'dhikrly_today_tools_v1';

const KNOWN_HREFS = new Set(TOOL_CATALOGUE.map((t) => t.href));

/** Look up a tool entry by its href. */
export function toolByHref(href: string): TodayTool | undefined {
  return TOOL_CATALOGUE.find((t) => t.href === href);
}

/** Known hrefs only, deduped; unknown entries are dropped. */
export function sanitizeTodayTools(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : [];
  return [...new Set(list.filter((x): x is string => typeof x === 'string' && KNOWN_HREFS.has(x)))];
}

/** Move a tool earlier (-1) or later (+1) in the list. Returns a new array. */
export function moveTool(tools: string[], href: string, by: -1 | 1): string[] {
  const next = [...tools];
  const i = next.indexOf(href);
  if (i === -1) return next;
  const j = i + by;
  if (j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Add a tool if absent, remove it if present. Returns a new array. */
export function toggleTool(tools: string[], href: string): string[] {
  if (tools.includes(href)) return tools.filter((h) => h !== href);
  if (!KNOWN_HREFS.has(href)) return tools;
  return [...tools, href];
}
