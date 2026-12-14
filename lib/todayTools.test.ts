import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TODAY_TOOLS,
  MAX_TODAY_TOOLS,
  TOOL_CATALOGUE,
  moveTool,
  sanitizeTodayTools,
  toggleTool,
} from './todayTools';

describe('today tools', () => {
  it('offers every menu page except Today, with no duplicates', () => {
    const hrefs = TOOL_CATALOGUE.map((t) => t.href);
    expect(hrefs).not.toContain('/today');
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.length).toBeGreaterThanOrEqual(18);
  });

  it('defaults to eight known tools', () => {
    expect(DEFAULT_TODAY_TOOLS).toHaveLength(MAX_TODAY_TOOLS);
    expect(sanitizeTodayTools(DEFAULT_TODAY_TOOLS)).toEqual([...DEFAULT_TODAY_TOOLS]);
  });

  it('cleans stored values', () => {
    expect(sanitizeTodayTools('nope')).toEqual([...DEFAULT_TODAY_TOOLS]);
    expect(sanitizeTodayTools(['/qibla', '/qibla', '/nowhere', 3, '/zakat'])).toEqual(['/qibla', '/zakat']);
    expect(sanitizeTodayTools([])).toEqual([]);
  });

  it('adds up to eight and removes', () => {
    const full = [...DEFAULT_TODAY_TOOLS];
    expect(toggleTool(full, '/zakat')).toEqual(full);
    expect(toggleTool(full, '/qibla')).not.toContain('/qibla');
    expect(toggleTool(['/qibla'], '/zakat')).toEqual(['/qibla', '/zakat']);
  });

  it('reorders within bounds', () => {
    expect(moveTool(['/a', '/b', '/c'], '/b', -1)).toEqual(['/b', '/a', '/c']);
    expect(moveTool(['/a', '/b', '/c'], '/c', 1)).toEqual(['/a', '/b', '/c']);
  });
});
