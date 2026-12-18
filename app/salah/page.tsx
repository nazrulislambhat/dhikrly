'use client';

import AppShell from '@/components/AppShell';
import PrayerTimesScreen from '@/components/prayer/PrayerTimesScreen';
import { useTheme } from '@/hooks/useTheme';

export default function SalahPage() {
  const [dark, toggleDark] = useTheme();
  return (
    <AppShell active="salah" dark={dark} onToggleDark={toggleDark}>
      <PrayerTimesScreen />
    </AppShell>
  );
}
