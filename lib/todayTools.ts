/**
 * Today's "Your tools": up to eight shortcuts the user picks and orders.
 * Every page in the menu (except Today itself) can be a tool.
 */
import { NAV_GROUPS, type NavItem } from '@/lib/navigation';

export const TODAY_TOOLS_KEY = 'dhikrly_today_tools_v1';
export const MAX_TODAY_TOOLS = 8;

/** Everything that can be pinned, in menu order. */
export const TOOL_CATALOGUE: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items).filter(
  (item) => item.href !== '/today',
);

export const DEFAULT_TODAY_TOOLS: readonly string[] = [
  '/adhkar',
  '/qibla',
  '/masjids',
  '/sunnah',
  '/quran',
  '/tasbeeh',
  '/halal',
  '/qada',
];

const KNOWN = new Set(TOOL_CATALOGUE.map((t) => t.href));

/** Known, unique hrefs, at most eight. Anything else falls back to the defaults. */
export function sanitizeTodayTools(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_TODAY_TOOLS];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && KNOWN.has(v) && !out.includes(v)) out.push(v);
    if (out.length === MAX_TODAY_TOOLS) break;
  }
  return out;
}

export function toggleTool(tools: readonly string[], href: string): string[] {
  if (tools.includes(href)) return tools.filter((t) => t !== href);
  if (tools.length >= MAX_TODAY_TOOLS || !KNOWN.has(href)) return [...tools];
  return [...tools, href];
}

/** Move one place earlier (-1) or later (+1); ends stay put. */
export function moveTool(tools: readonly string[], href: string, by: -1 | 1): string[] {
  const i = tools.indexOf(href);
  const j = i + by;
  if (i < 0 || j < 0 || j >= tools.length) return [...tools];
  const next = [...tools];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function toolByHref(href: string): NavItem | undefined {
  return TOOL_CATALOGUE.find((t) => t.href === href);
}
