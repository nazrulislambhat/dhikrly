import Link from 'next/link';
import type { ReactNode } from 'react';
import { DhikrlyIcon, type DhikrlyIconName } from '@/components/icons/DhikrlyIcon';
import { cx } from '@/components/ui/cx';

interface TileProps {
  href: string;
  icon: DhikrlyIconName;
  title: string;
  sub?: ReactNode;
  tint?: boolean;
  className?: string;
}

/** One flat tile: an icon, a name and one line. Tint only for the Qur'an tile. */
function Tile({ href, icon, title, sub, tint, className }: TileProps) {
  return (
    <Link
      href={href}
      className={cx(
        'tool-tile flex min-h-[112px] flex-col justify-between gap-4 rounded-[var(--radius-card)] p-4 no-underline md:p-5',
        tint ? 'tint-panel' : 'bg-alt text-ink',
        className,
      )}
    >
      <span className="block">
        <span
          aria-hidden="true"
          className={cx(
            'grid h-10 w-10 place-items-center rounded-[12px]',
            tint ? 'bg-[color-mix(in_srgb,var(--on-tint)_16%,transparent)]' : 'bg-bg text-tint',
          )}
        >
          <DhikrlyIcon name={icon} size={22} />
        </span>
      </span>
      <span className="block min-w-0">
        <span className="block text-[16px] font-bold tracking-[-0.01em]">{title}</span>
        {sub && (
          <span className={cx('mt-0.5 block truncate text-[13.5px]', tint ? 'opacity-85' : 'text-ink-2')}>{sub}</span>
        )}
      </span>
    </Link>
  );
}

export interface HomeGridProps {
  lastReadLabel: string | null;
  qibla: string;
  city: string;
  tasbihTotal: number;
  qadaRemaining: number;
  afternoon: boolean;
}

/** The tools as a bento grid, the same set and order as the Android app's home. */
export function HomeGrid({ lastReadLabel, qibla, city, tasbihTotal, qadaRemaining, afternoon }: HomeGridProps) {
  return (
    <section aria-label="Tools" className="mx-[var(--gutter)] mt-3 grid grid-cols-2 gap-2.5 md:mx-8 md:grid-cols-4 md:gap-3">
      <Tile
        href="/quran"
        icon="book"
        title="Qur’an"
        sub={lastReadLabel ?? 'Start reading'}
        tint
        className="col-span-2 min-h-[132px]"
      />
      <Tile href="/qibla" icon="qibla" title="Qibla" sub={qibla} />
      <Tile href="/masjids" icon="masjid" title="Masjids" sub={`Near ${city}`} />
      <Tile href="/halal" icon="halal" title="Halal check" sub="Scan or paste ingredients" />
      <Tile href="/adhkar" icon={afternoon ? 'sleep' : 'wake'} title={afternoon ? 'Evening adhkār' : 'Morning adhkār'} sub="Read with meanings" />
      <Tile
        href="/tasbeeh"
        icon="beads"
        title="Tasbīḥ"
        sub={tasbihTotal > 0 ? `${tasbihTotal.toLocaleString()} counted` : 'Keep count'}
      />
      <Tile href="/qada" icon="qada" title="Qaḍāʾ" sub={qadaRemaining > 0 ? `${qadaRemaining} left` : 'Make up prayers'} />
      <Tile href="/names" icon="names" title="99 Names" sub="With meanings" />
      <Tile href="/sunnah" icon="leaf" title="Sunnah" sub="Daily practices" />
      <Tile href="/insights" icon="insights" title="Insights" sub="7, 30 and 90 days" className="col-span-2" />
    </section>
  );
}
