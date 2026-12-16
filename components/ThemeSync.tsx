'use client';

import { useEffect } from 'react';

/**
 * Keeps `data-theme="glaze" | "night"`, `.dark`, `color-scheme`, and
 * `<meta name="theme-color">` synchronized whenever any theme toggle mutates
 * `document.documentElement.classList` or `dataset.theme`.
 */
export default function ThemeSync() {
  useEffect(() => {
    const root = document.documentElement;
    let syncing = false;

    const applyThemeAttrs = (isDark: boolean) => {
      syncing = true;
      try {
        const targetTheme = isDark ? 'night' : 'glaze';
        if (root.dataset.theme !== targetTheme) {
          root.dataset.theme = targetTheme;
        }
        if (root.classList.contains('dark') !== isDark) {
          root.classList.toggle('dark', isDark);
        }
        root.style.colorScheme = isDark ? 'dark' : 'light';

        const themeColor = isDark ? '#0b1633' : '#eef2fb';
        document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
          el.setAttribute('content', themeColor);
        });
      } finally {
        syncing = false;
      }
    };

    const initialDark =
      root.dataset.theme === 'night' || root.classList.contains('dark');
    applyThemeAttrs(initialDark);

    const observer = new MutationObserver((mutations) => {
      if (syncing) return;
      for (const m of mutations) {
        if (m.attributeName === 'data-theme') {
          applyThemeAttrs(root.dataset.theme === 'night');
          break;
        }
        if (m.attributeName === 'class') {
          applyThemeAttrs(root.classList.contains('dark'));
          break;
        }
      }
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
