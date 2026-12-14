'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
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
import { loadTasbeehSession } from '@/lib/tasbeehSession';
import { useLiveRevision } from '@/hooks/useLiveRevision';
import { minutesLabel, useMounted, useNow } from '@/hooks/useClock';
import { useStoredJSON } from '@/hooks/useStoredJSON';
import { getQadaState } from '@/lib/qadaStorage';
import { QURAN_PROGRESS_KEY, type QuranReadingProgress } from '@/lib/quran';
import { getSurahByNumber } from '@/lib/quranTracker';
import { NAV_GROUPS, OPEN_LAUNCHER_EVENT } from '@/lib/navigation';
import {
  DEFAULT_TODAY_TOOLS,
  MAX_TODAY_TOOLS,
  TODAY_TOOLS_KEY,
  TOOL_CATALOGUE,
  moveTool,
  sanitizeTodayTools,
  toggleTool,
  toolByHref,
} from '@/lib/todayTools';

/** Short line under each tool when there's no live figure to show. */
const TOOL_HINTS: Record<string, string> = {
  '/halal': 'Barcode · E-numbers',
  '/tadabbur': 'Duʿās for how you feel',
  '/adhkar/library': 'Fortress of the Muslim',
  '/names': 'Learn the 99 Names',
  '/books': 'Ḥanafī · Shāfiʿī · more',
  '/ramadan': 'Fasts & khatmah',
  '/zakat': 'Nisāb calculator',
  '/umrah': 'Ṭawāf & saʿī counter',
  '/ambient': 'Calm soundscapes',
  '/insights': 'How steady you’ve been',
};

/** Practice tools get the soft mint; utilities stay plain. */
const MINT_GROUPS = new Set(['Worship', 'Daily practice']);
const toneOf = (href: string) =>
  NAV_GROUPS.some((g) => MINT_GROUPS.has(g.title) && g.items.some((i) => i.href === href)) ? 'mint' : 'plain';

function ToolTile({
  href,
  glyph,
  title,
  meta,
  editing,
  index,
  count,
  onMove,
  onRemove,
}: {
  href: string;
  glyph: SanctuaryGlyph;
  title: string;
  meta: string;
  editing: boolean;
  index: number;
  count: number;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const mint = toneOf(href) === 'mint';
  const tone = mint ? 'bg-mint text-mint-ink' : 'border border-border bg-surface text-ink';
  const body = (
    <>
      <SanctuaryIcon glyph={glyph} size={22} className={mint ? '' : 'text-icon'} />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold leading-5">{title}</span>
        <span suppressHydrationWarning className={`block truncate text-xs ${mint ? '' : 'text-muted'}`}>
          {meta}
        </span>
      </span>
    </>
  );
  if (!editing) {
    return (
      <Link
        href={href}
        className={`flex min-h-[92px] flex-col justify-between gap-2 rounded-[20px] p-4 no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transform-none ${tone}`}
      >
        {body}
      </Link>
    );
  }
  const small =
    'grid h-9 w-9 place-items-center rounded-xl border border-border bg-surface text-ink shadow-xs disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
  return (
    <div className={`relative flex min-h-[92px] flex-col justify-between gap-2 rounded-[20px] p-4 ${tone}`}>
      {body}
      <div className="absolute right-2 top-2 flex gap-1">
        <button type="button" className={small} onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${title} earlier`}>
          <SanctuaryIcon glyph="back" size={16} />
        </button>
        <button type="button" className={small} onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${title} later`}>
          <SanctuaryIcon glyph="chevron" size={16} />
        </button>
        <button type="button" className={small} onClick={onRemove} aria-label={`Remove ${title}`}>
          <SanctuaryIcon glyph="close" size={16} />
        </button>
      </div>
    </div>
  );
}

export default function TodayPage() {
  const [dark, toggleDark] = useDarkMode();
  const mounted = useMounted();
  const now = useNow(1000);
  const todayKey = mounted ? getTodayKey() : '';
  const revision = useLiveRevision();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const settings = useMemo(() => (mounted ? getSalahSettings() : null), [mounted, revision]);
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
    const tasbih = loadTasbeehSession(todayKey);
    return {
      logged: Object.fromEntries(DIAL_PRAYERS.map((p) => [p, isPrayed(log.prayers[p])])),
      adhkarDone: Object.values(checked).filter(Boolean).length,
      sunnahDone: SUNNAH_ITEMS.filter((item) => sunnah[item.id]).length,
      tasbih,
      masjid: getActiveLocalMasjid(),
      qadaOwed: (() => {
        const q = getQadaState();
        return q.fajr + q.dhuhr + q.asr + q.maghrib + q.isha + q.witr;
      })(),
      lastRead: load<QuranReadingProgress>(QURAN_PROGRESS_KEY, { lastRead: null, dailyVerses: {} }).lastRead,
    };
    // `revision` re-reads storage whenever adhkār, ṣalāh, tasbīḥ or sunnah data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, todayKey, revision]);

  const next = times ? getCurrentAndNextPrayer(times, now) : null;
  const qibla = location ? calculateQiblaBearing(location.lat, location.lng) : null;
  const iqamah = next && local?.masjid?.timings?.[next.next]?.iqamahTime;
  // Time-of-day text is only rendered after mount: the page is prerendered at build time.
  const afterAsr = mounted && (times ? now >= times.asr : now.getHours() >= 15);
  const loggedCount = local ? Object.values(local.logged).filter(Boolean).length : 0;
  const hijri = mounted ? getHijriDate() : '';
  const weekday = mounted ? now.toLocaleDateString(undefined, { weekday: 'long' }) : '\u00a0';

  const [editing, setEditing] = useState(false);
  const [tools, setTools] = useStoredJSON<string[]>(TODAY_TOOLS_KEY, [...DEFAULT_TODAY_TOOLS], sanitizeTodayTools);

  function toolMeta(href: string): string {
    if (!local) return '\u00a0';
    switch (href) {
      case '/adhkar':
        return local.adhkarDone > 0 ? `${local.adhkarDone} done today` : 'Not started today';
      case '/salah':
        return `${loggedCount} of 5 logged`;
      case '/quran': {
        const surah = local.lastRead ? getSurahByNumber(local.lastRead.surah) : undefined;
        return surah && local.lastRead ? `${surah.englishName} · v${local.lastRead.ayah}` : 'Start reading';
      }
      case '/tasbeeh':
        return local.tasbih ? `${local.tasbih.todayTotal} counted today` : 'Not started today';
      case '/qibla':
        return qibla !== null ? `${Math.round(qibla)}° ${getCompassDirection(qibla).en}` : 'Set your location';
      case '/masjids':
        return iqamah && next ? `Iqāmah ${PRAYER_LABELS[next.next].en} ${iqamah}` : local.masjid ? local.masjid.name : 'Add your masjids';
      case '/sunnah':
        return `${local.sunnahDone} of ${SUNNAH_ITEMS.length} today`;
      case '/qada':
        return local.qadaOwed > 0 ? `${local.qadaOwed} to make up` : 'Nothing owed';
      default:
        return TOOL_HINTS[href] ?? '';
    }
  }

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
            <span lang="ar" dir="rtl" className="truncate font-arabic text-lg leading-7">
              {local?.tasbih?.nameAr ?? 'سُبْحَانَ اللَّهِ'}
            </span>
            <span>
              <span className="block font-display text-2xl font-bold leading-7 tabular-nums">
                {local?.tasbih?.count ?? 0}
                {local?.tasbih?.target ? (
                  <span className="text-[13px] font-semibold"> of {local.tasbih.target}</span>
                ) : null}
              </span>
              <span className="text-xs font-medium">
                {local?.tasbih ? `${local.tasbih.todayTotal} counted today` : 'Not started today'}
              </span>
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

        <div className="mb-3 mt-6 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-muted">Your tools</h2>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            className="min-h-9 rounded-full px-3 text-sm font-bold text-icon hover:bg-surface-hover"
          >
            {editing ? 'Done' : 'Edit'}
          </button>
        </div>
        <nav aria-label="Quick tools" className="stagger grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {tools.map((href, index) => {
            const item = toolByHref(href);
            if (!item) return null;
            return (
              <ToolTile
                key={href}
                href={href}
                glyph={href === '/adhkar' ? (afterAsr ? 'moon' : 'sunrise') : item.glyph}
                title={href === '/adhkar' ? (afterAsr ? 'Evening adhkār' : 'Morning adhkār') : item.label}
                meta={toolMeta(href)}
                editing={editing}
                index={index}
                count={tools.length}
                onMove={(by) => setTools(moveTool(tools, href, by))}
                onRemove={() => setTools(toggleTool(tools, href))}
              />
            );
          })}
        </nav>

        {editing ? (
          <section aria-label="Add tools" className="mt-4 rounded-3xl border border-border bg-surface p-4">
            <p className="text-sm font-bold text-ink">
              Add tools <span className="font-medium text-muted">· {tools.length} of {MAX_TODAY_TOOLS}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TOOL_CATALOGUE.filter((t) => !tools.includes(t.href)).map((t) => (
                <button
                  key={t.href}
                  type="button"
                  disabled={tools.length >= MAX_TODAY_TOOLS}
                  onClick={() => setTools(toggleTool(tools, t.href))}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-canvas px-3.5 text-[13px] font-semibold text-ink hover:bg-surface-hover disabled:opacity-40"
                >
                  <SanctuaryIcon glyph={t.glyph} size={18} className="text-icon" />
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTools([...DEFAULT_TODAY_TOOLS])}
              className="mt-3 text-[13px] font-semibold text-muted underline-offset-2 hover:underline"
            >
              Reset to default
            </button>
          </section>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_LAUNCHER_EVENT))}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-sm font-bold text-icon transition-colors hover:bg-surface-hover"
          >
            <SanctuaryIcon glyph="menu" size={18} />
            All {TOOL_CATALOGUE.length + 1} tools
          </button>
        )}
      </div>
    </AppShell>
  );
}
