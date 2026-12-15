'use client';

import Link from 'next/link';
import duasData from '@/data/duas.json';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { formatTime } from '@/lib/prayerTimes';
import type { Dua } from '@/types';

interface AdhkarListPanelProps {
  now: Date;
  asrTime?: Date | null;
  fajrTime?: Date | null;
  timezone?: string;
}

function formatPlainCount(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('100')) return '100';
  if (lower.startsWith('7×') || lower.includes('7×')) return '7 times';
  if (lower.startsWith('3×') || lower.includes('3×')) return '3 times';
  if (lower.startsWith('1×') || lower.includes('after every') || lower.includes('before sleep')) {
    return 'once';
  }
  return raw.split('·')[0].trim();
}

export function AdhkarListPanel({
  now,
  asrTime,
  fajrTime,
  timezone,
}: AdhkarListPanelProps) {
  const allDuas = duasData as Dua[];

  const hour = now.getHours();
  // Evening adhkār opens from Asr (or afternoon >= 14:00) until night; Morning from Fajr before Dhuhr/Asr
  const isEvening = asrTime ? now.getTime() >= asrTime.getTime() - 2 * 3600_000 : hour >= 13;
  const sessionName = isEvening ? 'Evening' : 'Morning';

  const filtered = allDuas.filter(
    (d) => d.session.includes(sessionName) || d.session.includes('After Ṣalāh'),
  );
  const eveningOrMorning = filtered.filter((d) => d.session.includes(sessionName));
  const readings = (eveningOrMorning.length >= 4 ? eveningOrMorning : filtered).slice(0, 6);
  const totalCount = eveningOrMorning.length || filtered.length;

  let statusLine = '';
  let buttonLabel = isEvening ? 'Read evening adhkār' : 'Read morning adhkār';

  if (isEvening && asrTime) {
    const openedYet = now.getTime() >= asrTime.getTime();
    const asrClock = formatTime(asrTime, timezone);
    statusLine = openedYet
      ? `Open now, ${totalCount} readings`
      : `Opens with Asr, ${totalCount} readings`;
    if (!openedYet) {
      buttonLabel = `Opens at ${asrClock}`;
    }
  } else if (!isEvening && fajrTime) {
    const openedYet = now.getTime() >= fajrTime.getTime();
    statusLine = openedYet
      ? `Open after Fajr, ${totalCount} readings`
      : `Opens at Fajr, ${totalCount} readings`;
  } else {
    statusLine = `${totalCount} readings`;
  }

  return (
    <aside className="pk-panel !border-l-0 border-t-2 border-frame lg:border-t-0 lg:!border-l-2 lg:!border-frame flex flex-col justify-between">
      <div>
        <h2 className="pk-heading text-ink">
          {isEvening ? 'Evening adhkār' : 'Morning adhkār'}
        </h2>
        <p suppressHydrationWarning className="pk-sub">
          {statusLine}
        </p>

        <div className="mt-[var(--space-6)]">
          {readings.map((dua, idx) => (
            <div key={dua.id} className="pk-row">
              <InlayFlower tone={idx % 2 === 0 ? 'lapis' : 'carnelian'} />
              <span className="pk-row__main truncate pr-2">{dua.title}</span>
              <span className="pk-row__meta shrink-0">
                {formatPlainCount(dua.count)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-[var(--space-6)] space-y-3">
        <Link
          href="/adhkar"
          className="pk-btn pk-btn--primary pk-btn--block no-underline"
        >
          {buttonLabel}
        </Link>
        <div className="text-center">
          <Link
            href="/adhkar"
            className="pk-btn pk-btn--quiet !min-h-[var(--tap-min)]"
          >
            {`Show all ${totalCount} readings`}
          </Link>
        </div>
      </div>
    </aside>
  );
}
