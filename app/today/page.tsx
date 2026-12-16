'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Hero from '@/components/Hero';
import PWAProvider from '@/components/PWAProvider';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

export default function TodayPage() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const settings = load<{ dark?: boolean }>(SETTINGS_KEY, {});
    const isDark = Boolean(settings.dark);
    queueMicrotask(() => setDark(isDark));
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'night' : 'glaze');
  }, []);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      const settings = load<Record<string, unknown>>(SETTINGS_KEY, {});
      save(SETTINGS_KEY, { ...settings, dark: next });
      document.documentElement.classList.toggle('dark', next);
      document.documentElement.setAttribute('data-theme', next ? 'night' : 'glaze');
      window.dispatchEvent(new CustomEvent('dhikrly:theme-changed', { detail: { dark: next } }));
      return next;
    });
  };

  return (
    <AppShell active="today" dark={dark} onToggleDark={toggleDark}>
      <PWAProvider dark={dark} hasTabBar />
      <Hero />
    </AppShell>
  );
}
