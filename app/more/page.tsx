'use client';

import AppShell from '@/components/AppShell';
import { Row, SectionHead, Toggle, TopBar } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { NAV_GROUPS } from '@/lib/navigation';
import Link from 'next/link';
import { DhikrlyIcon, TOOL_ICON, ToolIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';

const PRIMARY = new Set(['/today', '/salah', '/quran', '/adhkar']);

const APP_LINKS: { href: string; label: string; icon: DhikrlyIconName }[] = [
  { href: '/settings', label: 'Settings', icon: 'settings' },
  { href: '/download', label: 'Install the app', icon: 'archive' },
  { href: '/pro', label: 'Support Dhikrly', icon: 'hands' },
  { href: '/about', label: 'About', icon: 'leaf' },
];

export default function MorePage() {
  const [dark, toggleDark] = useTheme();
  const { user } = useAuth();

  return (
    <AppShell active="more" dark={dark} onToggleDark={toggleDark}>
      <TopBar title="More" />
      <Row title="Search" sub="Find any tool, sūrah or duʿāʾ" leading={<ToolIcon name="search" />} onClick={() => window.dispatchEvent(new Event('dhikrly:open-search'))} />
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((i) => !PRIMARY.has(i.href));
        if (!items.length) return null;
        return (
          <section key={group.title}>
            <SectionHead>{group.title}</SectionHead>
            {items.map((item) => (
              <Row
                key={item.href}
                title={item.label}
                href={item.href}
                leading={TOOL_ICON[item.section] ? <ToolIcon name={TOOL_ICON[item.section]} /> : undefined}
              />
            ))}
          </section>
        );
      })}
      {/* The app itself, set apart from the tools above: one grey panel. */}
      <section aria-labelledby="app-settings" className="mx-[var(--gutter)] mt-8 mb-6 rounded-[var(--radius-card)] bg-alt p-4 md:mx-8 md:p-5">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 id="app-settings" className="m-0 text-[17px] font-bold text-ink">Your app</h2>
            <p className="m-0 mt-0.5 text-[13px] text-ink-2">
              {user ? `Synced as ${user.email ?? 'your account'}` : 'Saved on this device'}
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('dhikrly:open-auth'))}
              className="s-btn s-btn--secondary shrink-0 px-4 text-[14px]"
            >
              Sign in to sync
            </button>
          )}
        </div>

        <div className="mt-4 flex min-h-[52px] items-center justify-between rounded-[14px] bg-bg px-4">
          <span className="flex items-center gap-3 text-[15px] font-medium text-ink">
            <DhikrlyIcon name="contrast" size={20} className="text-ink-2" />
            Dark mode
          </span>
          <Toggle checked={dark} onChange={toggleDark} label="Dark mode" />
        </div>

        <ul className="m-0 mt-2.5 grid list-none grid-cols-2 gap-2.5 p-0 md:grid-cols-4">
          {APP_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="row-press flex min-h-[76px] flex-col justify-between gap-2 rounded-[14px] bg-bg p-3.5 text-ink no-underline hover:bg-fill"
              >
                <DhikrlyIcon name={l.icon} size={20} className="text-tint" />
                <span className="text-[14.5px] font-semibold leading-tight">{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
