'use client';

import AppShell from '@/components/AppShell';
import { Row, Toggle, TopBar } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import SyncNowButton from '@/components/SyncNowButton';
import { useTheme } from '@/hooks/useTheme';
import { NAV_GROUPS } from '@/lib/navigation';
import Link from 'next/link';
import { DhikrlyIcon, TOOL_ICON, ToolIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';

const PRIMARY = new Set(['/today', '/salah', '/quran', '/adhkar']);

/** One line on what each tool does. */
const BLURB: Record<string, string> = {
  '/qibla': 'Which way to face, from where you are',
  '/qada': 'Prayers to make up, counted down',
  '/masjids': 'The nearest masjids, closest first',
  '/sunnah': 'Small acts of the Sunnah through the day',
  '/tadabbur': 'Duʿāʾ and verses for how you feel',
  '/books': 'Classical fiqh manuals to read',
  '/adhkar/library': 'Every duʿāʾ, each with its source',
  '/tasbeeh': 'Count your dhikr',
  '/names': 'Learn the Names of Allah, three a day',
  '/ramadan': 'Fasts, ifṭār and the last ten nights',
  '/umrah': 'Ṭawāf and saʿī, round by round',
  '/zakat': 'Work out what is due',
  '/halal': 'Check what is in a product',
  '/insights': 'Your prayers over weeks and months',
  '/ambient': 'Calm sound for reading and tahajjud',
};

const PRO_TOOLS = new Set(['/halal']);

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
        // Odd groups lead with one wide tile so the grid stays even.
        const lead = items.length % 2 === 1;
        return (
          <section key={group.title} aria-labelledby={`group-${group.title}`} className="px-[var(--gutter)] md:px-8">
            <h2 id={`group-${group.title}`} className="m-0 mt-7 mb-3 text-[13px] font-semibold text-ink-2">
              {group.title}
            </h2>
            <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 md:gap-3 lg:grid-cols-4">
              {items.map((item, i) => {
                const wide = lead && i === 0;
                const icon = TOOL_ICON[item.section];
                return (
                  <li key={item.href} className={wide ? 'col-span-2' : undefined}>
                    <Link
                      href={item.href}
                      className={`tool-tile group relative flex h-full min-h-[118px] overflow-hidden rounded-[18px] bg-alt p-4 text-ink no-underline ${
                        wide ? 'flex-row items-center gap-4' : 'flex-col justify-between gap-3'
                      }`}
                    >
                      {icon && (
                        <span className="tool-tile-icon grid h-11 w-11 shrink-0 place-items-center rounded-[13px] bg-bg text-ink">
                          <DhikrlyIcon name={icon} size={24} />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="tool-tile-label text-[16px] font-bold leading-tight tracking-[-0.01em]">{item.label}</span>
                          {PRO_TOOLS.has(item.href) && (
                            <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold text-on-tint">Pro</span>
                          )}
                        </span>
                        {BLURB[item.href] && (
                          <span className="mt-1 block text-[13px] leading-snug text-ink-2">{BLURB[item.href]}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {/* The app itself, set apart from the tools above: one grey panel. */}
      <section aria-labelledby="app-settings" className="mx-[var(--gutter)] mt-8 mb-6 rounded-[var(--radius-card)] bg-alt p-4 md:mx-8 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <h2 id="app-settings" className="m-0 text-[17px] font-bold text-ink">Your app</h2>
            <p className="m-0 mt-0.5 text-[13px] text-ink-2">
              {user ? `Synced as ${user.email ?? 'your account'}` : 'Saved on this device'}
            </p>
          </div>
          {user ? (
            <SyncNowButton userId={user.id} />
          ) : (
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
