'use client';

import Link from 'next/link';
import type { PrayerName } from '@/types/salah';
import { PRAYER_LABELS } from '@/types/salah';
import { KhatamStar, type StarStateVariant } from '@/components/zellige/KhatamStar';

interface ReadingItem {
  id: string;
  label: string;
  meta: string;
  star: StarStateVariant;
  href?: string;
}

interface AfterPrayerPanelProps {
  currentPrayer: PrayerName | null;
  nextPrayer: PrayerName;
  nextPrayerTimeStr?: string;
  ctaHref?: string;
  ctaLabel?: string;
  onStartReading?: () => void;
  items?: ReadingItem[];
}

const DEFAULT_READINGS: ReadingItem[] = [
  {
    id: 'session-adhkar',
    label: 'Daily Adhkār',
    meta: '8 min',
    star: 'qibla',
    href: '/adhkar',
  },
  {
    id: 'ayat-kursi',
    label: 'Āyat al-Kursī',
    meta: '1 min',
    star: 'next',
    href: '/adhkar?filter=athkar',
  },
  {
    id: 'kahf-recite',
    label: 'Qur’an daily reading',
    meta: '12 min',
    star: 'prayed',
    href: '/quran',
  },
  {
    id: 'salawat-100',
    label: 'Ṣalawāt on the Prophet ﷺ',
    meta: '100',
    star: 'qibla',
    href: '/tasbeeh',
  },
];

export function AfterPrayerPanel({
  currentPrayer,
  nextPrayer,
  nextPrayerTimeStr,
  ctaHref = '/adhkar',
  ctaLabel,
  onStartReading,
  items = DEFAULT_READINGS,
}: AfterPrayerPanelProps) {
  const anchorName = currentPrayer
    ? PRAYER_LABELS[currentPrayer].en
    : PRAYER_LABELS[nextPrayer].en;
  const heading = currentPrayer ? `After ${anchorName}` : `Before ${anchorName}`;
  const subline = nextPrayerTimeStr
    ? `Next: ${PRAYER_LABELS[nextPrayer].en} at ${nextPrayerTimeStr}`
    : 'Daily readings and adhkār';

  const buttonText =
    ctaLabel ??
    (nextPrayerTimeStr ? `Begin at ${nextPrayerTimeStr}` : 'Open Adhkār');

  return (
    <section className="z-tile flex flex-col justify-between" aria-label={heading}>
      <div>
        <div className="mb-3">
          <h3 className="font-display text-[22px] leading-[1.2] font-semibold text-ink m-0">
            {heading}
          </h3>
          <p suppressHydrationWarning className="z-sub mt-0.5 mb-0">
            {subline}
          </p>
        </div>

        <div>
          {items.map((item) => (
            <div key={item.id} className="z-row">
              <KhatamStar state={item.star} size={20} />
              {item.href ? (
                <Link
                  href={item.href}
                  className="flex-1 text-[16px] font-normal text-ink hover:text-cobalt no-underline truncate"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="flex-1 text-[16px] text-ink truncate">
                  {item.label}
                </span>
              )}
              <span className="text-[14px] text-ink-subtle z-num shrink-0">
                {item.meta}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4">
        {onStartReading ? (
          <button
            type="button"
            onClick={onStartReading}
            className="z-btn z-btn--primary w-full"
          >
            {buttonText}
          </button>
        ) : (
          <Link href={ctaHref} className="z-btn z-btn--primary w-full no-underline">
            {buttonText}
          </Link>
        )}
      </div>
    </section>
  );
}
