import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Today — Dhikrly',
  description: 'Your next prayer, tasbīḥ, Qibla and daily practice at a glance.',
};

export default function TodayLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
