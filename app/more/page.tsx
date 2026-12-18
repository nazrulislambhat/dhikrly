'use client';

import AppShell from '@/components/AppShell';
import { Row, SectionHead, Toggle, TopBar } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { NAV_GROUPS } from '@/lib/navigation';

const PRIMARY = new Set(['/today', '/salah', '/quran', '/adhkar']);

export default function MorePage() {
  const [dark, toggleDark] = useTheme();
  const { user } = useAuth();

  return (
    <AppShell active="more" dark={dark} onToggleDark={toggleDark}>
      <TopBar title="More" />
      <Row title="Search" sub="Find any tool, sūrah or duʿāʾ" onClick={() => window.dispatchEvent(new Event('dhikrly:open-search'))} />
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((i) => !PRIMARY.has(i.href));
        if (!items.length) return null;
        return (
          <section key={group.title}>
            <SectionHead>{group.title}</SectionHead>
            {items.map((item) => (
              <Row key={item.href} title={item.label} href={item.href} />
            ))}
          </section>
        );
      })}
      <SectionHead>Dhikrly</SectionHead>
      <Row title="Dark mode" trailing={<Toggle checked={dark} onChange={toggleDark} label="Dark mode" />} />
      <Row title="Settings" href="/settings" />
      {!user && <Row title="Sign in to sync" sub="Keep your prayers and progress on every device" onClick={() => window.dispatchEvent(new Event('dhikrly:open-auth'))} />}
      <Row title="Dhikrly Pro" href="/pro" />
      <Row title="Install the app" href="/download" />
      <Row title="About" href="/about" />
    </AppShell>
  );
}
