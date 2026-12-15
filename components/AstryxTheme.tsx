'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '@/astryx-themes';

// Dhikrly sets dark mode itself, as a `.dark` class on <html> (see the inline
// script in app/layout.tsx), so Astryx follows that class instead of the OS.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

const getMode = () =>
  document.documentElement.classList.contains('dark') ? ('dark' as const) : ('light' as const);
const getServerMode = () => 'light' as const;

/** Applies the Matcha theme to Astryx components inside it, in Dhikrly's light/dark mode. */
export default function AstryxTheme({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      {children}
    </Theme>
  );
}
