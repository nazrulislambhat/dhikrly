'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import AppShell from '@/components/AppShell';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import { useDarkMode } from '@/hooks/useDarkMode';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { getActiveLocalMasjid, getDayLog, getSalahSettings, isPrayed, saveDayLog } from '@/lib/salahStorage';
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
import { QuickAddField, OPEN_QUICK_ADD_EVENT } from '@/components/QuickAdd';
import { CARD_NAMES, TODAY_CARDS_KEY, sanitizeCardLayout, type CardId, type CardLayout } from '@/lib/todayCards';
import type { ReminderCategory } from '@/lib/quickAdd';
import {
  REMINDERS_KEY,
  dateKey,
  nextDue,
  removeReminder,
  sanitizeReminders,
  toggleReminderDone,
  type Reminder,
} from '@/lib/reminders';

/** Size of each card in the grid (desktop: 4 columns of 150px rows). */
const CARD_SPAN: Record<CardId, string> = {
  next: 'col-span-2',
  salah: 'col-span-2 md:col-span-1 md:row-span-2',
  tasbih: '',
  adhkar: '',
  qibla: '',
  reminders: 'col-span-2 md:row-span-2',
  quran: '',
  sunnah: '',
  masjid: '',
  qada: '',
};

const tone = {
  deep: 'bg-deep text-deep-fg',
  gold: 'bg-gold-soft text-gold-ink',
  mint: 'bg-mint text-mint-ink',
  plain: 'border border-border bg-surface text-ink',
};

function CardFrame({
  id,
  href,
  look,
  editing,
  index,
  count,
  onMove,
  onHide,
  children,
}: {
  id: CardId;
  href?: string;
  look: keyof typeof tone;
  editing: boolean;
  index: number;
  count: number;
  onMove: (by: -1 | 1) => void;
  onHide: () => void;
  children: React.ReactNode;
}) {
  const base = `relative flex min-h-[132px] flex-col rounded-[22px] p-4 md:p-[18px] ${tone[look]} ${CARD_SPAN[id]}`;
  if (editing) {
    const small =
      'grid h-9 w-9 place-items-center rounded-xl border border-border bg-surface text-ink shadow-xs disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
    return (
      <section aria-label={CARD_NAMES[id]} className={`${base} outline-2 outline-offset-2 outline-dashed outline-border`}>
        <div className="pointer-events-none opacity-60">{children}</div>
        <div className="absolute right-2 top-2 flex gap-1">
          <button type="button" className={small} onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${CARD_NAMES[id]} earlier`}>
            <SanctuaryIcon glyph="back" size={16} />
          </button>
          <button type="button" className={small} onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${CARD_NAMES[id]} later`}>
            <SanctuaryIcon glyph="chevron" size={16} />
          </button>
          <button type="button" className={small} onClick={onHide} aria-label={`Hide ${CARD_NAMES[id]}`}>
            <SanctuaryIcon glyph="close" size={16} />
          </button>
        </div>
      </section>
    );
  }
  if (href) {
    return (
      <Link
        href={href}
        aria-label={CARD_NAMES[id]}
        className={`${base} no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transform-none`}
      >
        {children}
      </Link>
    );
  }
  return (
    <section aria-label={CARD_NAMES[id]} className={base}>
      {children}
    </section>
  );
}

function CardHead({ title, glyph, iconClass = '', aside }: { title: string; glyph: SanctuaryGlyph; iconClass?: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[15px] font-bold leading-5">{title}</span>
      {aside ?? <SanctuaryIcon glyph={glyph} size={20} className={iconClass} />}
    </div>
  );
}

const CATEGORY_GLYPH: Record<ReminderCategory, SanctuaryGlyph> = {
  quran: 'quran',
  tasbih: 'tasbih',
  fast: 'moon',
  dua: 'dua',
  adhkar: 'adhkar',
  salah: 'salah',
  sadaqah: 'zakat',
  other: 'check',
};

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
  const [layout, setLayout] = useStoredJSON<CardLayout>(TODAY_CARDS_KEY, sanitizeCardLayout(null), sanitizeCardLayout);
  const [reminders] = useStoredJSON<Reminder[]>(REMINDERS_KEY, [], sanitizeReminders);
  const [showAllReminders, setShowAllReminders] = useState(false);

  const visible = layout.order.filter((c) => !layout.hidden.includes(c));
  const move = (id: CardId, by: -1 | 1) => {
    const i = visible.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= visible.length) return;
    const nextVisible = [...visible];
    [nextVisible[i], nextVisible[j]] = [nextVisible[j], nextVisible[i]];
    setLayout({ order: [...nextVisible, ...layout.hidden], hidden: layout.hidden });
  };
  const hide = (id: CardId) => setLayout({ order: layout.order, hidden: [...layout.hidden, id] });
  const show = (id: CardId) =>
    setLayout({ order: [...visible, id, ...layout.hidden.filter((h) => h !== id)], hidden: layout.hidden.filter((h) => h !== id) });

  const fmt = (d: Date) => formatTime(d, location?.timezone);
  const due = mounted
    ? reminders
        .map((r) => ({ r, n: nextDue(r, now, times ?? {}, fmt) }))
        .filter((x) => x.n.day || x.n.doneToday)
        .sort((a, b) => Number(b.n.dueToday && !b.n.doneToday) - Number(a.n.dueToday && !a.n.doneToday) || (a.n.day?.getTime() ?? 0) - (b.n.day?.getTime() ?? 0) || (a.n.at?.getTime() ?? 0) - (b.n.at?.getTime() ?? 0))
    : [];
  const shownReminders = showAllReminders ? due : due.slice(0, 4);

  const togglePrayer = (p: (typeof DIAL_PRAYERS)[number]) => {
    const log = getDayLog(todayKey);
    log.prayers[p] = isPrayed(log.prayers[p]) ? null : 'prayed';
    saveDayLog(log);
  };

  const cardBody: Record<CardId, { href?: string; look: keyof typeof tone; body: React.ReactNode }> = {
    next: {
      href: '/salah',
      look: 'deep',
      body: (
        <>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-deep-muted">Next prayer</span>
            {next ? (
              <span lang="ar" dir="rtl" className="font-arabic text-2xl leading-none text-gold">
                {PRAYER_LABELS[next.next].ar}
              </span>
            ) : null}
          </div>
          <p className="mt-auto font-display text-[30px] font-bold leading-tight tracking-[-0.02em] md:text-[36px]" suppressHydrationWarning>
            {next ? `${PRAYER_LABELS[next.next].en} in ${minutesLabel(next.minutesUntilNext)}` : location ? 'Calculating…' : 'Set your location'}
          </p>
          <p className="text-[13px] text-deep-muted" suppressHydrationWarning>
            {next && location
              ? `${formatTime(next.nextTime, location.timezone)}${iqamah ? ` · Jamāʿah at ${local?.masjid?.name ?? 'your masjid'} ${iqamah}` : ''}`
              : 'Prayer times for your city'}
          </p>
        </>
      ),
    },
    salah: {
      look: 'plain',
      body: (
        <>
          <CardHead title="Ṣalāh today" glyph="salah" aside={<span className="text-xs text-muted">{loggedCount} of 5</span>} />
          <ul className="mt-2 flex flex-1 flex-col justify-between">
            {DIAL_PRAYERS.map((p) => {
              const done = Boolean(local?.logged[p]);
              const isNext = next?.next === p;
              return (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => togglePrayer(p)}
                    aria-pressed={done}
                    aria-label={`${PRAYER_LABELS[p].en}${done ? ', prayed' : ''}`}
                    className="flex min-h-10 w-full items-center gap-2.5 rounded-lg text-left text-sm hover:bg-surface-hover"
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${done ? 'border-primary bg-primary text-primary-fg' : 'border-muted/50'}`}
                      aria-hidden="true"
                    >
                      {done ? <SanctuaryIcon glyph="check" size={12} /> : null}
                    </span>
                    <span className={`flex-1 ${done ? 'text-muted line-through' : isNext ? 'font-bold' : 'font-semibold'}`}>{PRAYER_LABELS[p].en}</span>
                    <span className={`font-semibold tabular-nums ${isNext ? 'text-gold-ink' : ''}`} suppressHydrationWarning>
                      {times && location ? formatTime(times[p], location.timezone) : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ),
    },
    tasbih: {
      href: '/tasbeeh',
      look: 'gold',
      body: (
        <>
          <CardHead title="Tasbīḥ" glyph="tasbih" />
          <span lang="ar" dir="rtl" className="mt-auto truncate font-arabic text-xl leading-8">
            {local?.tasbih?.nameAr ?? 'سُبْحَانَ اللَّهِ'}
          </span>
          <span className="font-display text-2xl font-bold tabular-nums">
            {local?.tasbih?.count ?? 0}
            <span className="text-[13px] font-semibold">
              {local?.tasbih?.target ? ` of ${local.tasbih.target}` : ''} · {local?.tasbih ? `${local.tasbih.todayTotal} today` : 'start'}
            </span>
          </span>
        </>
      ),
    },
    adhkar: {
      href: '/adhkar',
      look: 'mint',
      body: (
        <>
          <CardHead title={afterAsr ? 'Evening adhkār' : 'Morning adhkār'} glyph={afterAsr ? 'moon' : 'sunrise'} />
          <span className="mt-auto font-display text-2xl font-bold tabular-nums">{local?.adhkarDone ?? 0}</span>
          <span className="text-[13px]">{local && local.adhkarDone > 0 ? 'done today · continue' : 'not started today'}</span>
        </>
      ),
    },
    qibla: {
      href: '/qibla',
      look: 'deep',
      body: (
        <>
          <CardHead title="Qibla" glyph="qibla" iconClass="text-gold" />
          <span className="mt-auto font-display text-[28px] font-bold" suppressHydrationWarning>
            {qibla !== null ? (
              <>
                {Math.round(qibla)}° <span className="text-sm font-semibold text-deep-muted">{getCompassDirection(qibla).en}</span>
              </>
            ) : (
              <span className="text-base">Set your location</span>
            )}
          </span>
        </>
      ),
    },
    reminders: {
      look: 'plain',
      body: (
        <>
          <CardHead
            title="Your reminders"
            glyph="check"
            aside={
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event(OPEN_QUICK_ADD_EVENT))}
                className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-bold text-icon hover:bg-surface-hover"
              >
                <SanctuaryIcon glyph="plus" size={14} /> Add
              </button>
            }
          />
          {due.length === 0 ? (
            <div className="mt-2 flex flex-1 flex-col justify-center gap-2 text-sm text-muted">
              <p>Type a reminder in plain words in the bar above, for example:</p>
              <p className="font-semibold text-ink">“Read al-Kahf every Friday after Jumuʿah”</p>
            </div>
          ) : (
            <ul className="mt-2 flex flex-col gap-1 overflow-y-auto">
              {shownReminders.map(({ r, n }) => {
                const canTick = n.dueToday;
                const done = n.doneToday;
                return (
                  <li key={r.id} className="group flex items-center gap-2.5 rounded-xl px-1 py-1.5 hover:bg-surface-hover">
                    {canTick ? (
                      <button
                        type="button"
                        onClick={() => toggleReminderDone(r.id, dateKey(now))}
                        aria-pressed={done}
                        aria-label={`${r.title}${done ? ', done today' : ''}`}
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${done ? 'border-primary bg-primary text-primary-fg' : 'border-muted/50'}`}
                      >
                        {done ? <SanctuaryIcon glyph="check" size={12} /> : null}
                      </button>
                    ) : (
                      <SanctuaryIcon glyph={CATEGORY_GLYPH[r.category]} size={18} className="shrink-0 text-icon" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[13.5px] font-bold ${done ? 'text-muted line-through' : ''}`}>{r.title || r.text}</span>
                      <span className="block truncate text-xs text-muted" suppressHydrationWarning>
                        {done ? `Done today · next ${n.label.replace(/^Tomorrow/, 'tomorrow')}` : n.label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeReminder(r.id)}
                      aria-label={`Delete reminder: ${r.title || r.text}`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted opacity-0 hover:bg-surface hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
                    >
                      <SanctuaryIcon glyph="close" size={15} />
                    </button>
                  </li>
                );
              })}
              {due.length > 4 ? (
                <li>
                  <button type="button" onClick={() => setShowAllReminders((v) => !v)} className="min-h-8 px-1 text-xs font-bold text-icon">
                    {showAllReminders ? 'Show fewer' : `Show all ${due.length}`}
                  </button>
                </li>
              ) : null}
            </ul>
          )}
        </>
      ),
    },
    quran: {
      href: '/quran',
      look: 'plain',
      body: (
        <>
          <CardHead title="Qur’an" glyph="quran" iconClass="text-icon" />
          {(() => {
            const surah = local?.lastRead ? getSurahByNumber(local.lastRead.surah) : undefined;
            return (
              <>
                <span lang="ar" dir="rtl" className="mt-auto font-arabic text-xl leading-8">
                  {surah?.name ?? 'القرآن الكريم'}
                </span>
                <span className="text-[13px] text-muted">
                  {surah && local?.lastRead ? `${surah.englishName} · verse ${local.lastRead.ayah}` : 'Start reading'}
                </span>
              </>
            );
          })()}
        </>
      ),
    },
    sunnah: {
      href: '/sunnah',
      look: 'plain',
      body: (
        <>
          <CardHead title="Daily Sunnah" glyph="sunnah" iconClass="text-icon" />
          <span className="mt-auto font-display text-[28px] font-bold tabular-nums">
            {local?.sunnahDone ?? 0} <span className="text-sm font-semibold text-muted">of {SUNNAH_ITEMS.length}</span>
          </span>
        </>
      ),
    },
    masjid: {
      href: '/masjids',
      look: 'plain',
      body: (
        <>
          <CardHead title={local?.masjid?.name ?? 'Your masjid'} glyph="masjid" iconClass="text-icon" />
          <span className="mt-auto text-[13px] text-muted" suppressHydrationWarning>
            {iqamah && next ? (
              <>
                Iqāmah {PRAYER_LABELS[next.next].en} <b className="text-ink">{iqamah}</b>
              </>
            ) : local?.masjid ? (
              'No iqāmah times yet'
            ) : (
              'Add your masjid for jamāʿah times'
            )}
          </span>
        </>
      ),
    },
    qada: {
      href: '/qada',
      look: 'plain',
      body: (
        <>
          <CardHead title="Qaḍāʾ" glyph="qada" iconClass="text-icon" />
          <span className="mt-auto font-display text-[28px] font-bold tabular-nums">{local?.qadaOwed ?? 0}</span>
          <span className="text-[13px] text-muted">{local && local.qadaOwed > 0 ? 'prayers to make up' : 'nothing owed'}</span>
        </>
      ),
    },
  };

  return (
    <AppShell active="today" dark={dark} onToggleDark={toggleDark}>
      <div className="mx-auto w-[min(100%-2rem,68rem)] pb-8 pt-5 md:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink md:text-[32px]">Assalāmu ʿalaikum</h1>
            <p className="mt-0.5 text-sm text-muted" suppressHydrationWarning>
              {weekday}
              {hijri ? ` · ${hijri}` : ''}
              {location ? ` · ${location.city}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
              editing ? 'bg-primary text-primary-fg' : 'border border-border bg-surface text-ink hover:bg-surface-hover'
            }`}
          >
            <SanctuaryIcon glyph={editing ? 'check' : 'settings'} size={17} />
            {editing ? 'Done' : 'Arrange cards'}
          </button>
        </div>

        <div className="relative z-20 mb-4 mt-4">
          <QuickAddField variant="inline" />
        </div>

        {editing && layout.hidden.length > 0 ? (
          <section aria-label="Hidden cards" className="mb-4 rounded-2xl border border-dashed border-border p-3">
            <p className="text-sm font-semibold text-ink">Hidden cards</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {layout.hidden.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => show(id)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-surface-hover"
                >
                  <SanctuaryIcon glyph="plus" size={15} className="text-icon" />
                  {CARD_NAMES[id]}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <div className="stagger grid grid-flow-row-dense grid-cols-2 gap-3 md:auto-rows-[150px] md:grid-cols-4 md:gap-3.5">
          {visible.map((id, index) => (
            <CardFrame
              key={id}
              id={id}
              href={cardBody[id].href}
              look={cardBody[id].look}
              editing={editing}
              index={index}
              count={visible.length}
              onMove={(by) => move(id, by)}
              onHide={() => hide(id)}
            >
              {cardBody[id].body}
            </CardFrame>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
