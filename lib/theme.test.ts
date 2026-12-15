import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ACCENT_PALETTES,
  DEFAULT_ACCENT,
  ACCENT_STORAGE_KEY,
  getSavedAccent,
  applyAccentTheme,
  PROHIBITED_TIME_COLOR,
  normalizeHex,
  isValidHex,
  hexToRgb,
  rgbToHex,
  getContrastColor,
  adjustBrightness,
  generateCustomPalette,
  getAccentPalette,
  getAccentHex,
  getAccentName,
} from './theme';

type Listener = (event: Event) => void;

describe('theme accent palette system', () => {
  let mockStore: Record<string, string> = {};
  let mockStyles: Record<string, string> = {};
  let listeners: Record<string, Listener[]> = {};

  beforeEach(() => {
    mockStore = {};
    mockStyles = {};
    listeners = {};

    (global as any).localStorage = {
      getItem: (key: string) => mockStore[key] ?? null,
      setItem: (key: string, val: string) => {
        mockStore[key] = String(val);
      },
      clear: () => {
        mockStore = {};
      },
    };

    (global as any).document = {
      documentElement: {
        classList: {
          contains: () => false,
        },
        style: {
          setProperty: (prop: string, val: string) => {
            mockStyles[prop] = val;
          },
          getPropertyValue: (prop: string) => mockStyles[prop] || '',
        },
      },
    };

    (global as any).window = {
      dispatchEvent: (event: any) => {
        (listeners[event.type] || []).forEach((fn) => fn(event));
      },
      addEventListener: (type: string, fn: Listener) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      removeEventListener: (type: string, fn: Listener) => {
        if (!listeners[type]) return;
        listeners[type] = listeners[type].filter((f) => f !== fn);
      },
    };

    (global as any).CustomEvent = class {
      type: string;
      detail: any;
      constructor(type: string, opts: any) {
        this.type = type;
        this.detail = opts?.detail;
      }
    };
  });

  afterEach(() => {
    delete (global as any).localStorage;
    delete (global as any).document;
    delete (global as any).window;
    delete (global as any).CustomEvent;
  });

  it('includes vermilion with #FF3A20 in ACCENT_PALETTES', () => {
    expect(ACCENT_PALETTES.vermilion).toBeDefined();
    expect(ACCENT_PALETTES.vermilion.dot).toBe('#FF3A20');
    expect(ACCENT_PALETTES.vermilion.light.primary).toBe('#FF3A20');
    expect(ACCENT_PALETTES.vermilion.dark.primary).toBe('#FF3A20');
    expect(PROHIBITED_TIME_COLOR).toBe('#FF3A20');
  });

  it('defaults to forest when no accent is stored', () => {
    expect(DEFAULT_ACCENT).toBe('forest');
    expect(getSavedAccent()).toBe('forest');
    expect(ACCENT_PALETTES.forest.light.primary).toBe('#0B6E4F');
    expect(ACCENT_PALETTES.forest.dark.primary).toBe('#0B6E4F');
    expect(ACCENT_PALETTES.forest.dark.primaryFg).toBe('#ffffff');
  });

  it('resolves ff3a20, #ff3a20 and #FF3A20 to vermilion', () => {
    (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, 'ff3a20');
    expect(getSavedAccent()).toBe('vermilion');

    (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, '#ff3a20');
    expect(getSavedAccent()).toBe('vermilion');

    (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, '#FF3A20');
    expect(getSavedAccent()).toBe('vermilion');

    (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, 'vermilion');
    expect(getSavedAccent()).toBe('vermilion');
  });

  it('applies vermilion CSS variables to documentElement', () => {
    let firedDetail: any = null;
    const listener = (e: any) => {
      firedDetail = e.detail;
    };
    (global as any).window.addEventListener('dhikrly:accent-changed', listener);

    applyAccentTheme('vermilion', false);
    expect((global as any).document.documentElement.style.getPropertyValue('--app-primary')).toBe(
      '#FF3A20'
    );
    expect((global as any).document.documentElement.style.getPropertyValue('--app-accent')).toBe(
      '#FF3A20'
    );
    expect((global as any).localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('vermilion');
    expect(firedDetail).toEqual({ accent: 'vermilion' });
  });

  it('handles ff3a20 string directly in applyAccentTheme', () => {
    applyAccentTheme('ff3a20', false);
    expect((global as any).document.documentElement.style.getPropertyValue('--app-primary')).toBe(
      '#FF3A20'
    );
    expect((global as any).localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('vermilion');
  });

  describe('hex utilities and custom hex color support', () => {
    it('normalizes 3-digit and 6-digit hex codes correctly', () => {
      expect(normalizeHex('#3b82f6')).toBe('#3B82F6');
      expect(normalizeHex('3B82F6')).toBe('#3B82F6');
      expect(normalizeHex('#fff')).toBe('#FFFFFF');
      expect(normalizeHex('abc')).toBe('#AABBCC');
      expect(normalizeHex('   #10b981   ')).toBe('#10B981');
      expect(normalizeHex('invalid')).toBeNull();
      expect(normalizeHex('#12345')).toBeNull();
      expect(normalizeHex('')).toBeNull();
      expect(normalizeHex(null)).toBeNull();
    });

    it('validates hex codes correctly with isValidHex', () => {
      expect(isValidHex('#10B981')).toBe(true);
      expect(isValidHex('10B981')).toBe(true);
      expect(isValidHex('#FFF')).toBe(true);
      expect(isValidHex('not-a-hex')).toBe(false);
    });

    it('converts between hex and rgb', () => {
      expect(hexToRgb('#10B981')).toEqual({ r: 16, g: 185, b: 129 });
      expect(rgbToHex(16, 185, 129)).toBe('#10B981');
    });

    it('computes contrast color based on luminance', () => {
      // Light yellow should have dark text (#073B3A)
      expect(getContrastColor('#FFFF00')).toBe('#073B3A');
      // Dark blue should have white text (#ffffff)
      expect(getContrastColor('#000080')).toBe('#ffffff');
      // Deep Pine (#073B3A) should have white text
      expect(getContrastColor('#073B3A')).toBe('#ffffff');
    });

    it('adjusts brightness up and down', () => {
      const darker = adjustBrightness('#10B981', -20);
      const brighter = adjustBrightness('#10B981', 20);
      expect(darker).not.toBe('#10B981');
      expect(brighter).not.toBe('#10B981');
    });

    it('generates a full custom palette from a hex code', () => {
      const palette = generateCustomPalette('#3B82F6');
      expect(palette.key).toBe('#3B82F6');
      expect(palette.dot).toBe('#3B82F6');
      expect(palette.name).toBe('Custom (#3B82F6)');
      expect(palette.light.primary).toBe('#3B82F6');
      expect(palette.dark.primary).toBe('#3B82F6');
      expect(palette.light.primaryLight).toContain('rgba(59, 130, 246');
    });

    it('resolves custom hex in getAccentPalette, getAccentHex, getAccentName', () => {
      expect(getAccentHex('#3B82F6')).toBe('#3B82F6');
      expect(getAccentHex('3B82F6')).toBe('#3B82F6');
      expect(getAccentName('#3B82F6')).toBe('Custom (#3B82F6)');

      // Presets still work
      expect(getAccentHex('gold')).toBe('#DDB771');
      expect(getAccentName('gold')).toBe('Antique Gold');
    });

    it('retrieves saved custom hex from localStorage', () => {
      (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, '#3B82F6');
      expect(getSavedAccent()).toBe('#3B82F6');

      (global as any).localStorage.setItem(ACCENT_STORAGE_KEY, '10b981');
      expect(getSavedAccent()).toBe('#10B981');
    });

    it('applies custom hex theme variables and dispatches event', () => {
      let eventPayload: any = null;
      (global as any).window.addEventListener('dhikrly:accent-changed', (e: any) => {
        eventPayload = e.detail;
      });

      applyAccentTheme('#3B82F6', false);

      expect((global as any).document.documentElement.style.getPropertyValue('--app-primary')).toBe(
        '#3B82F6'
      );
      expect((global as any).document.documentElement.style.getPropertyValue('--app-accent')).toBe(
        '#3B82F6'
      );
      expect((global as any).localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('#3B82F6');
      expect(eventPayload).toEqual({ accent: '#3B82F6' });
    });
  });
});
