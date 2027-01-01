'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { BigNumber, Card, Row, SectionHead, Tabs, Toggle, TopBar, cx } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { load, save } from '@/lib/storage';
import { getSalahSettings } from '@/lib/salahStorage';
import { getQadaState, saveQadaState } from '@/lib/qadaStorage';
import { QURAN_SETTINGS_KEY } from '@/lib/quran';
import {
  fastMarkOf,
  getKhatmahProgress,
  getRamadanTrackerData,
  khatmahPlan,
  markFast,
  markKhatmahRead,
  mushafPageOf,
  ODD_NIGHTS,
  QURAN_PAGES,
  RAMADAN_DUAS,
  ramadanDayOf,
  ramadanWhen,
  saveKhatmahProgress,
  saveRamadanTracker,
  setRamadanField,
  unmarkKhatmahRead,
  withKhatmahGoal,
  type FastMark,
  type KhatmahGoal,
  type KhatmahStored,
  type RamadanDua,
} from '@/lib/ramadan';
import { playCheck } from '@/lib/sounds';

type Tab = 'today' | 'month' | 'khatmah' | 'dua';

const subscribeNoop = () => () => {};
const DAY_MS = 86_400_000;

const clock = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

function inHours(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `in ${h} h ${m} min` : `in ${m} min`;
}

/** The calendar day of Ramadan's day n, as shown to people (local). */
function dateOfDay(start: Date, n: number): Date {
  const t = new Date(start.getTime() + (n - 1) * DAY_MS);
  return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
}

const localIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const GOALS: { value: KhatmahGoal; label: string }[] = [
  { value: 'day30', label: 'End of Ramadan' },
  { value: 'night27', label: 'Night 27' },
  { value: 'twice', label: 'Twice' },
];

function pagesLabel(from: number, to: number, total: number): string {
  if (total <= QURAN_PAGES) return `Pages ${from} to ${to}`;
  const a = mushafPageOf(from);
  const b = mushafPageOf(to);
  if (from > QURAN_PAGES) return `Pages ${a} to ${b}, second khatmah`;
  if (to > QURAN_PAGES) return `Pages ${a} to 604, then 1 to ${b}`;
  return `Pages ${a} to ${b}`;
}

export default function RamadanPage() {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [dark, toggleDark] = useTheme();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('today');
  const [now, setNow] = useState(() => new Date());
  const [tracker, setTracker] = useState<unknown>(() => getRamadanTrackerData());
  const [khatmah, setKhatmah] = useState<KhatmahStored>(() => getKhatmahProgress());
  const [qada, setQada] = useState(() => getQadaState());

  const salah = useMemo(() => getSalahSettings(), []);
  const { times } = usePrayerTimes(salah.location, salah.calcMethod, salah.asrMethod);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onQada = () => setQada(getQadaState());
    window.addEventListener('dhikrly:qada-updated', onQada);
    return () => window.removeEventListener('dhikrly:qada-updated', onQada);
  }, []);

  const when = useMemo(() => ramadanWhen(now), [now]);
  const today = when?.day ?? null;
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked ?? today ?? 1;

  if (!mounted) {
    return (
      <AppShell active="ramadan" dark={dark} onToggleDark={toggleDark}>
        <TopBar title="Ramadan" />
      </AppShell>
    );
  }

  if (!when) {
    return (
      <AppShell active="ramadan" dark={dark} onToggleDark={toggleDark}>
        <TopBar title="Ramadan" />
        <p className="px-[var(--gutter)] text-[15px] text-ink-2 md:px-8">Ramadan dates aren’t available for this year.</p>
      </AppShell>
    );
  }

  const year = when.year;
  const plan = khatmahPlan(khatmah, year, today ?? 1, when.length);

  const setFast = (day: number, mark: FastMark) => {
    const current = fastMarkOf(ramadanDayOf(tracker, day, year));
    const next = current === mark ? 'none' : mark;
    playCheck();
    const r = markFast(tracker, qada, day, year, next, day === today ? localIso(now) : undefined);
    saveRamadanTracker(r.tracker);
    setTracker(r.tracker);
    if (r.qada.fasts !== qada.fasts) {
      saveQadaState(r.qada);
      setQada(r.qada);
    }
  };

  const setField = (day: number, field: 'tarawih' | 'sadaqah', value: boolean) => {
    playCheck();
    const t = setRamadanField(tracker, day, year, field, value);
    saveRamadanTracker(t);
    setTracker(t);
  };

  const saveKhatmah = (next: KhatmahStored) => {
    saveKhatmahProgress(next);
    setKhatmah(next);
  };

  const readNow = () => {
    if (!plan.today) return;
    const s = load<Record<string, unknown>>(QURAN_SETTINGS_KEY, {});
    save(QURAN_SETTINGS_KEY, { ...s, viewMode: 'mushaf', mushafPage: mushafPageOf(plan.today.from) });
    router.push('/quran');
  };

  const fasted = Array.from({ length: when.length }, (_, i) => fastMarkOf(ramadanDayOf(tracker, i + 1, year)));
  const fastedCount = fasted.filter((m) => m === 'fasted').length;
  const missedCount = fasted.filter((m) => m === 'missed').length;

  const startLabel = when.start.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const daysUntil = Math.round((when.start.getTime() - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY_MS);

  // Ifṭār today, or the next one after Maghrib.
  const maghrib = times?.maghrib ?? null;
  const fajr = times?.fajr ?? null;
  const iftarPassed = maghrib ? now.getTime() >= maghrib.getTime() : false;

  return (
    <AppShell active="ramadan" dark={dark} onToggleDark={toggleDark}>
      <TopBar
        title="Ramadan"
        subtitle={
          today
            ? `Day ${today} of ${when.length}`
            : daysUntil === 1
              ? `Ramaḍān ${year} begins tomorrow, ${startLabel}`
              : `Ramaḍān ${year} begins ${startLabel}, in ${daysUntil} days`
        }
      />
      <Tabs<Tab>
        label="Ramadan"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'today', label: 'Today' },
          { value: 'month', label: 'Month' },
          { value: 'khatmah', label: 'Khatmah' },
          { value: 'dua', label: 'Duʿāʾ' },
        ]}
      />

      <main className="mx-auto w-full max-w-[720px] pb-28">
        {tab === 'today' && (
          <>
            {maghrib && fajr && (
              <Card className="mt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] text-ink-2">{iftarPassed ? 'Ifṭār was at' : 'Ifṭār'}</div>
                    <BigNumber size={44}>{clock(maghrib)}</BigNumber>
                  </div>
                  {!iftarPassed && (
                    <span className="text-[15px] font-semibold text-tint tabular-nums">
                      {inHours(maghrib.getTime() - now.getTime())}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]">
                  <span className="text-ink-2">{now < fajr ? 'Suḥūr ends' : 'Suḥūr ended'}</span>
                  <span className="font-semibold tabular-nums">{clock(fajr)}</span>
                </div>
              </Card>
            )}

            {today ? (
              <>
                <FastChoice mark={fasted[today - 1]} onMark={(m) => setFast(today, m)} question="Did you fast today?" />
                <DayToggles
                  record={ramadanDayOf(tracker, today, year)}
                  onChange={(f, v) => setField(today, f, v)}
                />
              </>
            ) : (
              <p className="px-[var(--gutter)] pt-5 text-[15px] leading-relaxed text-ink-2 md:px-8">
                Each day of Ramadan you can mark your fast, tarāwīḥ and ṣadaqah here. A missed fast goes into your
                qaḍāʾ, to make up after Ramadan.
              </p>
            )}

            <KhatmahToday plan={plan} onRead={readNow} compact onOpen={() => setTab('khatmah')} canMark={today !== null} />

            {today && (
              <>
                <SectionHead>Tonight</SectionHead>
                <p className="px-[var(--gutter)] text-[15px] leading-relaxed text-ink-2 md:px-8">
                  {ODD_NIGHTS.includes(today + 1)
                    ? `Tonight is night ${today + 1}, one of the odd nights of the last ten. Seek Laylat al-Qadr in it.`
                    : today >= 20
                      ? `Tonight is night ${today + 1} of the last ten.`
                      : 'The last ten nights begin on night 21. The odd nights, 21, 23, 25, 27 and 29, are marked in Month.'}
                </p>
              </>
            )}

            {qada.fasts > 0 && (
              <div className="mt-5 border-t border-line">
                <Row
                  title={qada.fasts === 1 ? '1 fast to make up' : `${qada.fasts} fasts to make up`}
                  sub="In your qaḍāʾ"
                  href="/qada"
                />
              </div>
            )}
          </>
        )}

        {tab === 'month' && (
          <>
            <div className="px-[var(--gutter)] pt-5 md:px-8">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="m-0 text-[17px] font-bold">Ramaḍān {year}</h2>
                <span className="text-[13.5px] text-ink-2">
                  {fastedCount} fasted{missedCount > 0 ? `, ${missedCount} missed` : ''}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-ink-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {Array.from({ length: (when.start.getUTCDay() + 6) % 7 }, (_, i) => (
                  <span key={`pad${i}`} aria-hidden="true" />
                ))}
                {fasted.map((mark, i) => {
                  const n = i + 1;
                  const date = dateOfDay(when.start, n);
                  const isToday = n === today;
                  const odd = ODD_NIGHTS.includes(n);
                  const isSelected = n === selected;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPicked(n)}
                      aria-pressed={isSelected}
                      aria-label={`Day ${n}, ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}${
                        mark === 'fasted' ? ', fasted' : mark === 'missed' ? ', missed' : ''
                      }${odd ? ', an odd night' : ''}`}
                      className={cx(
                        'flex h-[52px] flex-col items-center justify-center rounded-[10px] tabular-nums transition-colors',
                        mark === 'fasted'
                          ? 'bg-tint text-on-tint'
                          : mark === 'missed'
                            ? 'bg-bg text-danger shadow-[inset_0_0_0_2px_var(--danger)]'
                            : odd
                              ? 'bg-tint-soft text-tint font-semibold'
                              : 'bg-alt text-ink',
                        isSelected && mark !== 'missed' && 'shadow-[inset_0_0_0_2px_var(--ink)]',
                        isToday && 'font-bold',
                      )}
                    >
                      <span className="text-[15px]">{n}</span>
                      <span className="text-[10px] opacity-80">{date.getDate()}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
                Big number is the day of Ramaḍān, small is the date. Green is fasted, a red ring is missed, and pale
                green marks the odd nights of the last ten. Tap a day to change it.
              </p>
            </div>

            <SectionHead>
              {`Day ${selected}, ${dateOfDay(when.start, selected).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`}
            </SectionHead>
            {today !== null && selected <= today ? (
              <>
                <FastChoice
                  mark={fasted[selected - 1]}
                  onMark={(m) => setFast(selected, m)}
                  question={selected === today ? 'Did you fast today?' : `Did you fast on day ${selected}?`}
                />
                <DayToggles
                  record={ramadanDayOf(tracker, selected, year)}
                  onChange={(f, v) => setField(selected, f, v)}
                />
              </>
            ) : (
              <p className="px-[var(--gutter)] text-[15px] text-ink-2 md:px-8">
                {today === null ? 'Ramadan hasn’t begun yet.' : 'This day hasn’t come yet.'}
              </p>
            )}
          </>
        )}

        {tab === 'khatmah' && (
          <>
            <SectionHead>Finish by</SectionHead>
            <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-2 px-[var(--gutter)] md:px-8" role="radiogroup" aria-label="Finish by">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  role="radio"
                  aria-checked={plan.goal === g.value}
                  onClick={() => saveKhatmah(withKhatmahGoal(khatmah, g.value, year))}
                  className={cx('s-opt min-h-[48px] whitespace-nowrap rounded-[12px] px-2 text-[15px]', plan.goal === g.value && 'is-on')}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <KhatmahToday
              plan={plan}
              onRead={readNow}
              onMark={() => {
                playCheck();
                saveKhatmah(
                  plan.doneToday ? unmarkKhatmahRead(khatmah, plan) : markKhatmahRead(khatmah, plan, year, today ?? 1),
                );
              }}
              canMark={today !== null}
            />
            {plan.coming.length > 0 && (
              <>
                <SectionHead>Coming days</SectionHead>
                <div className="border-t border-line">
                  {plan.coming.map((d) => (
                    <Row key={d.day} title={`Day ${d.day}`} detail={pagesLabel(d.from, d.to, plan.total)} />
                  ))}
                </div>
              </>
            )}
            <Card className="mt-5">
              <div className="text-[15px] font-semibold">If you miss a day</div>
              <p className="m-0 mt-1 text-[14px] leading-relaxed text-ink-2">
                Nothing is lost. The pages left are shared over the days left, so the next days are a page or two
                longer, and you still finish on time.
              </p>
            </Card>
          </>
        )}

        {tab === 'dua' && (
          <div className="pt-2">
            {RAMADAN_DUAS.map((dua) => (
              <DuaBlock key={dua.id} dua={dua} />
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}

function FastChoice({ mark, onMark, question }: { mark: FastMark; onMark: (m: FastMark) => void; question: string }) {
  return (
    <section className="px-[var(--gutter)] pt-6 md:px-8">
      <h2 className="m-0 mb-2.5 text-[17px] font-bold">{question}</h2>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          aria-pressed={mark === 'fasted'}
          onClick={() => onMark('fasted')}
          className={cx('s-btn min-h-[52px] text-[16px]', mark === 'fasted' ? 's-btn--primary' : 's-btn--secondary')}
        >
          Fasted
        </button>
        <button
          type="button"
          aria-pressed={mark === 'missed'}
          onClick={() => onMark('missed')}
          className={cx('s-btn min-h-[52px] text-[16px]', mark === 'missed' ? 's-btn--danger' : 's-btn--secondary')}
        >
          Missed
        </button>
      </div>
      <p className="m-0 mt-2 text-[14px] text-ink-2">
        {mark === 'missed'
          ? 'Added to your qaḍāʾ, to make up after Ramadan.'
          : 'A missed fast goes into your qaḍāʾ, to make up after Ramadan.'}
      </p>
    </section>
  );
}

function DayToggles({
  record,
  onChange,
}: {
  record: { tarawih?: boolean; sadaqah?: boolean };
  onChange: (field: 'tarawih' | 'sadaqah', value: boolean) => void;
}) {
  return (
    <div className="mt-4 border-t border-line">
      <Row
        title="Tarāwīḥ"
        trailing={<Toggle checked={Boolean(record.tarawih)} onChange={(v) => onChange('tarawih', v)} label="Tarāwīḥ" />}
      />
      <Row
        title="Ṣadaqah"
        trailing={<Toggle checked={Boolean(record.sadaqah)} onChange={(v) => onChange('sadaqah', v)} label="Ṣadaqah" />}
      />
    </div>
  );
}

function KhatmahToday({
  plan,
  onRead,
  onMark,
  onOpen,
  canMark,
  compact,
}: {
  plan: ReturnType<typeof khatmahPlan>;
  onRead: () => void;
  onMark?: () => void;
  onOpen?: () => void;
  canMark?: boolean;
  compact?: boolean;
}) {
  const pct = Math.round((plan.read / plan.total) * 100);
  if (plan.finished && !plan.doneToday) {
    return (
      <Card className="mt-5">
        <div className="text-[17px] font-bold">Khatmah finished</div>
        <p className="m-0 mt-1 text-[14px] text-ink-2">
          {plan.total > QURAN_PAGES ? 'You read the Qurʾān twice this Ramadan.' : 'You read the whole Qurʾān this Ramadan.'}
        </p>
      </Card>
    );
  }
  const t = plan.today;
  if (!t) return null;
  return (
    <Card className="mt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-[17px] font-bold">{plan.doneToday ? 'Read today' : canMark === false ? 'Day 1’s reading' : 'Today’s reading'}</h2>
        <span className={cx('text-[14px]', plan.behind > 0 ? 'text-ink-2' : 'font-semibold text-tint')}>
          {plan.behind > 0 ? `${plan.behind} pages behind` : 'On track'}
        </span>
      </div>
      <p className="m-0 mt-2 text-[22px] font-bold tabular-nums">{pagesLabel(t.from, t.to, plan.total)}</p>
      <div className="z-bar mt-3">
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="m-0 mt-2 text-[14px] text-ink-2">
        {plan.read} of {plan.total} pages read
        {plan.behind > 0 ? '. The pages left are shared over the days left.' : ''}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        {!plan.doneToday && (
          <button type="button" onClick={onRead} className="s-quiet min-h-[44px] text-[15px]">
            Read now
          </button>
        )}
        {onMark && canMark && (
          <button type="button" onClick={onMark} className="s-quiet min-h-[44px] text-[15px]">
            {plan.doneToday ? 'Not read after all' : 'Mark as read'}
          </button>
        )}
        {compact && onOpen && (
          <button type="button" onClick={onOpen} className="s-quiet min-h-[44px] text-[15px]">
            Plan
          </button>
        )}
      </div>
    </Card>
  );
}

function DuaBlock({ dua }: { dua: RamadanDua }) {
  const [copied, setCopied] = useState(false);
  return (
    <article className="border-b border-line px-[var(--gutter)] py-5 md:px-8">
      <div className="flex items-start justify-between gap-3">
        <h3 className="m-0 text-[16px] font-semibold">{dua.title}</h3>
        <button
          type="button"
          className="s-quiet shrink-0 text-[14px]"
          onClick={() => {
            navigator.clipboard?.writeText(`${dua.ar}\n\n${dua.transliteration}\n\n${dua.en}\n${dua.reference}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p dir="rtl" lang="ar" className="m-0 mt-3 font-quran text-[24px] leading-loose">
        {dua.ar}
      </p>
      <p className="m-0 mt-1 text-[14px] italic text-ink-2">{dua.transliteration}</p>
      <p className="m-0 mt-2 text-[15px] leading-relaxed">{dua.en}</p>
      <p className="m-0 mt-2 text-[13px] text-ink-2">{dua.reference}</p>
    </article>
  );
}
