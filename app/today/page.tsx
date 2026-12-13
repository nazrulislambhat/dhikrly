'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import AppShell from '@/components/AppShell';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import { useDarkMode } from '@/hooks/useDarkMode';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { getActiveLocalMasjid, getDayLog, getSalahSettings, isPrayed } from '@/lib/salahStorage';
import { getCurrentAndNextPrayer, formatTime } from '@/lib/prayerTimes';
import { DIAL_PRAYERS, PRAYER_LABELS } from '@/lib/prayerDial';
import { calculateQiblaBearing, getCompassDirection } from '@/lib/qibla';
import { getHijriDate, getTodayKey } from '@/lib/dates';
import { load, STORAGE_KEY } from '@/lib/storage';
import { SUNNAH_ITEMS, SUNNAH_STORAGE_KEY } from '@/lib/sunnahData';
import { normalizeTasbihState } from '@/lib/tasbih';

const noopSubscribe = () => () => {};

function useMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function minutesLabel(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function Tile({
  href,
  glyph,
  title,
  meta,
  tone,
}: {
  href: string;
  glyph: SanctuaryGlyph;
  title: string;
  meta: string;
  tone: 'mint' | 'plain';
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[92px] flex-col justify-between rounded-[20px] p-4 no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transform-none ${
        tone === 'mint' ? 'bg-mint text-mint-ink' : 'border border-border bg-surface text-ink'
      }`}
    >
      <SanctuaryIcon glyph={glyph} size={22} className={tone === 'mint' ? '' : 'text-icon'} />
      <span>
        <span className="block text-[15px] font-bold leading-5">{title}</span>
        <span className={`text-xs ${tone === 'mint' ? '' : 'text-muted'}`}>{meta}</span>
      </span>
    </Link>
  );
}

export default function TodayPage() {
  const [dark, toggleDark] = useDarkMode();
  const mounted = useMounted();
  const now = useNow(1000);
  const todayKey = getTodayKey();

  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted]);
  const location = settings?.location ?? null;
  const { times } = usePrayerTimes(
    location,
    settings?.calcMethod ?? 'Karachi',
    settings?.asrMethod ?? 'Standard',
  );

  const local = useMemo(() => {
    if (!mounted) return null;
    const log = getDayLog(todayKey);
    const checked = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {})[todayKey] ?? {};
    const sunnah = load<Record<string, boolean>>(`${SUNNAH_STORAGE_KEY}${todayKey}`, {});
    const tasbih = normalizeTasbihState(load<unknown>('tasbih_counter_v1', null));
    return {
      logged: Object.fromEntries(DIAL_PRAYERS.map((p) => [p, isPrayed(log.prayers[p])])),
      adhkarDone: Object.values(checked).filter(Boolean).length,
      sunnahDone: SUNNAH_ITEMS.filter((item) => sunnah[item.id]).length,
      tasbih,
      masjid: getActiveLocalMasjid(),
    };
  }, [mounted, todayKey]);

  const next = times ? getCurrentAndNextPrayer(times, now) : null;
  const qibla = location ? calculateQiblaBearing(location.lat, location.lng) : null;
  const iqamah = next && local?.masjid?.timings?.[next.next]?.iqamahTime;
  // Time-of-day text is only rendered after mount: the page is prerendered at build time.
  const afterAsr = mounted && (times ? now >= times.asr : now.getHours() >= 15);
  const loggedCount = local ? Object.values(local.logged).filter(Boolean).length : 0;
  const hijri = mounted ? getHijriDate() : '';
  const weekday = mounted ? now.toLocaleDateString(undefined, { weekday: 'long' }) : '\u00a0';

  return (
    <AppShell active="today" dark={dark} onToggleDark={toggleDark}>
      <div className="mx-auto w-full max-w-5xl px-5 pb-8 pt-5 md:px-8 md:pt-8">
        <p className="text-sm text-muted">
          {weekday}
          {hijri ? ` · ${hijri}` : ''}
          {location ? ` · ${location.city}` : ''}
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold leading-[34px] tracking-tight text-ink md:text-[32px] md:leading-10">
          Assalamu Alaikum
        </h1>

        <div className="mt-4 grid grid-cols-2 gap-3 md:mt-6 md:grid-cols-4 md:gap-4">
          {/* Next prayer — tile launcher hero */}
          <Link
            href="/salah"
            className="col-span-2 flex min-h-[140px] flex-col justify-between rounded-3xl bg-deep p-5 text-deep-fg no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:min-h-[176px] md:p-6"
          >
            {times && next ? (
              <>
                <span className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.08em] text-deep-muted">Next prayer</span>
                  <span lang="ar" dir="rtl" className="font-arabic text-[22px] leading-none text-gold">
                    {PRAYER_LABELS[next.next].ar}
                  </span>
                </span>
                <span className="flex items-end justify-between gap-3">
                  <span>
                    <span className="block font-display text-[32px] font-bold leading-[38px] tracking-tight md:text-[40px] md:leading-[46px]">
                      {PRAYER_LABELS[next.next].en} in {minutesLabel(next.minutesUntilNext)}
                    </span>
                    <span className="text-[13px] text-deep-muted">
                      {formatTime(next.nextTime, location?.timezone)}
                      {iqamah ? ` · Iqāmah ${iqamah}` : ''}
                    </span>
                  </span>
                  <span role="img" aria-label={`${loggedCount} of 5 prayers logged today`} className="flex gap-1.5 pb-1.5">
                    {DIAL_PRAYERS.map((p) => (
                      <span
                        key={p}
                        className={`h-2.5 w-2.5 rounded-full ${
                          local?.logged[p] ? 'bg-gold' : p === next.next ? 'border-2 border-gold' : 'border-2 border-deep-line'
                        }`}
                      />
                    ))}
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-bold uppercase tracking-[0.08em] text-deep-muted">Prayer times</span>
                <span>
                  <span className="block font-display text-2xl font-bold leading-8">
                    {mounted && !location ? 'Set your location' : 'Calculating…'}
                  </span>
                  <span className="text-[13px] text-deep-muted">Open Ṣalāh to choose your city and method</span>
                </span>
              </>
            )}
          </Link>

          {/* Bento widgets */}
          <Link
            href="/tasbeeh"
            className="flex min-h-[136px] flex-col justify-between rounded-3xl bg-gold-soft p-4 text-gold-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-[176px] md:p-5"
          >
            <span className="flex items-center justify-between">
              <span className="text-[13px] font-bold">Tasbīḥ</span>
              <SanctuaryIcon glyph="tasbih" size={22} />
            </span>
            <span lang="ar" dir="rtl" className="font-arabic text-[22px] leading-[30px]">
              سُبْحَانَ اللَّهِ
            </span>
            <span className="font-display text-2xl font-bold leading-7 tabular-nums">
              {local?.tasbih.count ?? 0}
              {local?.tasbih.target ? (
                <span className="text-[13px] font-semibold"> of {local.tasbih.target}</span>
              ) : null}
            </span>
          </Link>
          <Link
            href="/qibla"
            className="flex min-h-[136px] flex-col justify-between rounded-3xl bg-deep p-4 text-deep-fg no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-[176px] md:p-5"
          >
            <span className="flex items-center justify-between">
              <span className="text-[13px] font-bold">Qibla</span>
              <SanctuaryIcon glyph="qibla" size={22} className="text-gold" />
            </span>
            <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" fill="none" stroke="var(--app-deep-line)" strokeWidth="2" />
              <path
                d="M26 6l5 20-5-3-5 3z"
                fill="var(--app-gold)"
                transform={`rotate(${qibla ?? 0} 26 26)`}
              />
              <circle cx="26" cy="26" r="3" fill="var(--app-deep-fg)" />
            </svg>
            <span className="text-[15px] font-bold">
              {qibla !== null ? (
                <>
                  {Math.round(qibla)}°{' '}
                  <span className="text-[13px] font-semibold text-deep-muted">{getCompassDirection(qibla).en}</span>
                </>
              ) : (
                'Set location'
              )}
            </span>
          </Link>
        </div>

        <h2 className="mb-3 mt-6 text-xs font-bold uppercase leading-4 tracking-[0.08em] text-muted">Tools</h2>
        <nav aria-label="Quick tools" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <Tile
            href="/adhkar"
            glyph={afterAsr ? 'moon' : 'sunrise'}
            title={afterAsr ? 'Evening adhkār' : 'Morning adhkār'}
            meta={local && local.adhkarDone > 0 ? `${local.adhkarDone} done today` : 'Not started today'}
            tone="mint"
          />
          <Tile href="/halal" glyph="halal" title="Halal scan" meta="Barcode · E-numbers" tone="plain" />
          <Tile
            href="/masjids"
            glyph="masjid"
            title="Masjids"
            meta={
              iqamah && next
                ? `Iqāmah ${PRAYER_LABELS[next.next].en} ${iqamah}`
                : local?.masjid
                  ? local.masjid.name
                  : 'Add your masjids'
            }
            tone="plain"
          />
          <Tile
            href="/sunnah"
            glyph="sunnah"
            title="Daily Sunnah"
            meta={`${local?.sunnahDone ?? 0} of ${SUNNAH_ITEMS.length} today`}
            tone="mint"
          />
        </nav>
      </div>
    </AppShell>
  );
}
