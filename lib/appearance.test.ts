import { describe, expect, it, vi, afterEach } from 'vitest';
import { isThemeMode, resolveDark, themeModeOf } from './appearance';

describe('appearance', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the mode, falling back to the older dark flag', () => {
    expect(themeModeOf({ themeMode: 'system', dark: true })).toBe('system');
    expect(themeModeOf({ dark: true })).toBe('system');
    expect(themeModeOf({})).toBe('system');
    expect(isThemeMode('sepia')).toBe(false);
  });

  it('works out dark on each device, so system follows that device', () => {
    expect(resolveDark('night')).toBe(true);
    expect(resolveDark('glaze')).toBe(false);
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    expect(resolveDark('system')).toBe(true);
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(resolveDark('system')).toBe(false);
  });
});
