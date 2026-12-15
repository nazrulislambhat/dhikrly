'use client';

import { useEffect } from 'react';

const MARBLE_COLOR = '#f4f4f1';
const ONYX_COLOR = '#1d1c1a';

function syncThemeColorMeta(isOnyx: boolean) {
  const color = isOnyx ? ONYX_COLOR : MARBLE_COLOR;
  document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
    el.setAttribute('content', color);
  });
}

function stripLegacyInlineAccentOverrides(root: HTMLElement) {
  // Parchinkari binds action & state colours to semantic stone tokens (--lapis, --carnelian, --malachite).
  const props = [
    '--app-primary',
    '--app-primary-hover',
    '--app-primary-light',
    '--app-primary-subtle',
    '--app-primary-fg',
    '--app-accent',
  ];
  for (const prop of props) {
    if (root.style.getPropertyValue(prop)) {
      root.style.removeProperty(prop);
    }
  }
}

export default function ThemeSync() {
  useEffect(() => {
    const root = document.documentElement;

    const applyInitial = () => {
      const hasDarkClass = root.classList.contains('dark');
      const hasOnyxAttr = root.dataset.theme === 'onyx';
      const isOnyx = hasDarkClass || hasOnyxAttr;
      const targetTheme = isOnyx ? 'onyx' : 'marble';
      if (root.dataset.theme !== targetTheme) {
        root.dataset.theme = targetTheme;
      }
      if (root.classList.contains('dark') !== isOnyx) {
        root.classList.toggle('dark', isOnyx);
      }
      root.style.colorScheme = isOnyx ? 'dark' : 'light';
      stripLegacyInlineAccentOverrides(root);
      syncThemeColorMeta(isOnyx);
    };

    applyInitial();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'class') {
          const isOnyx = root.classList.contains('dark');
          const targetTheme = isOnyx ? 'onyx' : 'marble';
          if (root.dataset.theme !== targetTheme) {
            root.dataset.theme = targetTheme;
          }
          root.style.colorScheme = isOnyx ? 'dark' : 'light';
          syncThemeColorMeta(isOnyx);
        } else if (m.attributeName === 'data-theme') {
          const isOnyx = root.dataset.theme === 'onyx';
          if (root.classList.contains('dark') !== isOnyx) {
            root.classList.toggle('dark', isOnyx);
          }
          root.style.colorScheme = isOnyx ? 'dark' : 'light';
          syncThemeColorMeta(isOnyx);
        } else if (m.attributeName === 'style') {
          stripLegacyInlineAccentOverrides(root);
        }
      }
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
