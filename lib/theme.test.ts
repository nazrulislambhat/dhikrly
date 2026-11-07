import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ACCENT_PALETTES,
  DEFAULT_ACCENT,
  ACCENT_STORAGE_KEY,
  getSavedAccent,
  applyAccentTheme,
  PROHIBITED_TIME_COLOR,
} from './theme';

describe('theme accent palette system', () => {
  let mockStore: Record<string, string> = {};
  let mockStyles: Record<string, string> = {};
  let listeners: Record<string, Function[]> = {};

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
      addEventListener: (type: string, fn: Function) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      removeEventListener: (type: string, fn: Function) => {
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
});
