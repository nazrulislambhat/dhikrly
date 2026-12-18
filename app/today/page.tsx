'use client';

import AppShell from '@/components/AppShell';
import PWAProvider from '@/components/PWAProvider';
import TodayScreen from '@/components/today/TodayScreen';
import { useTheme } from '@/hooks/useTheme';

export default function TodayPage() {
  const [dark, toggleDark] = useTheme();
  return (
    <AppShell active="today" dark={dark} onToggleDark={toggleDark}>
      <PWAProvider dark={dark} hasTabBar />
      <TodayScreen />
    </AppShell>
  );
}
