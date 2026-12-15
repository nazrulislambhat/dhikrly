'use client';

import { useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import AppShell from '@/components/AppShell';
import PageHeader from '@/components/sanctuary/PageHeader';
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
import { OPEN_LAUNCHER_EVENT } from '@/lib/navigation';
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
  '/halal': 'Scan a barcode',
  '/tadabbur': 'Duʿās for how you feel',
  '/adhkar/library': 'Fortress of the Muslim',
  '/names': 'Learn the 99 Names',
  '/books': 'Books across the four madhhabs',
  '/ramadan': 'Fasts and khatmah',
  '/zakat': 'Nisāb calculator',
  '/umrah': 'Ṭawāf and saʿī counter',
  '/ambient': 'Calm soundscapes',
  '/insights': 'How steady you’ve been',
};

const ARABIC = 'font-[family-name:var(--dhikrly-font-arabic)]';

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
  const body = (
    <VStack gap={3} hAlign="start" className="h-full justify-between">
      <SanctuaryIcon glyph={glyph} size={20} className="text-[var(--color-icon-secondary)]" />
      <VStack gap={0} className="min-w-0 max-w-full">
        <Text weight="semibold" maxLines={1}>
          {title}
        </Text>
        <Text type="supporting" color="secondary" maxLines={1}>
          {meta}
        </Text>
      </VStack>
    </VStack>
  );

  if (!editing) {
    return (
      <ClickableCard href={href} label={title} padding={4} className="min-h-24">
        {body}
      </ClickableCard>
    );
  }

  return (
    <Card padding={4} className="relative min-h-24">
      {body}
      <HStack gap={1} className="absolute end-2 top-2">
        <IconButton
          label={`Move ${title} earlier`}
          variant="secondary"
          size="sm"
          icon={<SanctuaryIcon glyph="back" size={16} />}
          isDisabled={index === 0}
          onClick={() => onMove(-1)}
        />
        <IconButton
          label={`Move ${title} later`}
          variant="secondary"
          size="sm"
          icon={<SanctuaryIcon glyph="chevron" size={16} />}
          isDisabled={index === count - 1}
          onClick={() => onMove(1)}
        />
        <IconButton
          label={`Remove ${title}`}
          variant="secondary"
          size="sm"
          icon={<SanctuaryIcon glyph="close" size={16} />}
          onClick={onRemove}
        />
      </HStack>
    </Card>
  );
}

/** The signature: today's five prayers, filled once logged, the next one ringed in gold. */
function PrayerDots({ logged, next, count }: { logged: Record<string, boolean>; next: string; count: number }) {
  return (
    <span role="img" aria-label={`${count} of 5 prayers logged today`} className="flex gap-1.5 pb-1.5">
      {DIAL_PRAYERS.map((p) => (
        <span
          key={p}
          className={`h-2.5 w-2.5 rounded-full ${
            logged[p]
              ? 'bg-[var(--color-accent)]'
              : p === next
                ? 'border-2 border-[var(--dhikrly-color-prayer-now)]'
                : 'border-2 border-[var(--color-border-emphasized)]'
          }`}
        />
      ))}
    </span>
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
        return surah && local.lastRead ? `${surah.englishName}, verse ${local.lastRead.ayah}` : 'Start reading';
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

  const subtitle = [hijri, location?.city].filter(Boolean).join(', ');

  return (
    <AppShell active="today" dark={dark} onToggleDark={toggleDark}>
      <VStack gap={6} className="mx-auto w-full max-w-5xl px-5 pb-8 pt-5 md:px-8 md:pt-8">
        <PageHeader title={weekday} description={subtitle || '\u00a0'} className="mb-0" />

        <Grid columns={{ minWidth: 150, max: 4 }} gap={3}>
          {/* The next prayer: the one rich moment on this screen. */}
          <ClickableCard
            href="/salah"
            label={times && next ? `Ṣalāh, ${PRAYER_LABELS[next.next].en} is next` : 'Ṣalāh, set your location'}
            padding={5}
            className="col-span-2 min-h-44"
          >
            <VStack gap={6} className="h-full justify-between">
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  {times && next ? 'Next prayer' : 'Prayer times'}
                </Text>
                {times && next ? (
                  <span lang="ar" dir="rtl" className={`${ARABIC} text-2xl leading-none text-[var(--dhikrly-color-prayer-now)]`}>
                    {PRAYER_LABELS[next.next].ar}
                  </span>
                ) : null}
              </HStack>
              {times && next ? (
                <HStack gap={3} hAlign="between" vAlign="end">
                  <VStack gap={1}>
                    <Text type="display-3" as="p">
                      {PRAYER_LABELS[next.next].en} in {minutesLabel(next.minutesUntilNext)}
                    </Text>
                    <Text color="secondary" hasTabularNumbers>
                      {formatTime(next.nextTime, location?.timezone)}
                      {iqamah ? `, iqāmah ${iqamah}` : ''}
                    </Text>
                  </VStack>
                  <PrayerDots logged={local?.logged ?? {}} next={next.next} count={loggedCount} />
                </HStack>
              ) : (
                <VStack gap={1}>
                  <Text type="display-3" as="p">
                    {mounted && !location ? 'Set your location' : 'Calculating'}
                  </Text>
                  <Text color="secondary">Open Ṣalāh to choose your city and method</Text>
                </VStack>
              )}
            </VStack>
          </ClickableCard>

          <ClickableCard href="/tasbeeh" label="Tasbīḥ" padding={5} className="min-h-44">
            <VStack gap={3} className="h-full justify-between">
              <HStack hAlign="between" vAlign="center">
                <Text weight="semibold">Tasbīḥ</Text>
                <SanctuaryIcon glyph="tasbih" size={20} className="text-[var(--color-icon-secondary)]" />
              </HStack>
              <span lang="ar" dir="rtl" className={`${ARABIC} truncate text-lg leading-7`}>
                {local?.tasbih?.nameAr ?? 'سُبْحَانَ اللَّهِ'}
              </span>
              <VStack gap={0}>
                <Text type="display-3" as="p" hasTabularNumbers>
                  {local?.tasbih?.count ?? 0}
                  {local?.tasbih?.target ? (
                    <Text color="secondary" size="sm">
                      {` of ${local.tasbih.target}`}
                    </Text>
                  ) : null}
                </Text>
                <Text type="supporting" color="secondary">
                  {local?.tasbih ? `${local.tasbih.todayTotal} counted today` : 'Not started today'}
                </Text>
              </VStack>
            </VStack>
          </ClickableCard>

          <ClickableCard href="/qibla" label="Qibla" padding={5} className="min-h-44">
            <VStack gap={3} className="h-full justify-between">
              <HStack hAlign="between" vAlign="center">
                <Text weight="semibold">Qibla</Text>
                <SanctuaryIcon glyph="qibla" size={20} className="text-[var(--color-icon-secondary)]" />
              </HStack>
              <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
                <circle cx="26" cy="26" r="24" fill="none" stroke="var(--color-border-emphasized)" strokeWidth="1.5" />
                <path d="M26 6l5 20-5-3-5 3z" fill="var(--color-accent)" transform={`rotate(${qibla ?? 0} 26 26)`} />
                <circle cx="26" cy="26" r="2.5" fill="var(--color-text-primary)" />
              </svg>
              {qibla !== null ? (
                <Text weight="semibold" hasTabularNumbers>
                  {Math.round(qibla)}°{' '}
                  <Text color="secondary">{getCompassDirection(qibla).en}</Text>
                </Text>
              ) : (
                <Text weight="semibold">Set your location</Text>
              )}
            </VStack>
          </ClickableCard>
        </Grid>

        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center">
            <Heading level={2}>Your tools</Heading>
            <Button
              label={editing ? 'Done' : 'Edit'}
              variant={editing ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setEditing((v) => !v)}
            />
          </HStack>
          <nav aria-label="Your tools">
            <Grid columns={{ minWidth: 150, max: 4 }} gap={3}>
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
            </Grid>
          </nav>

          {editing ? (
            <Card padding={4}>
              <VStack gap={3}>
                <HStack gap={2} vAlign="center">
                  <Text weight="semibold">Add tools</Text>
                  <Text color="secondary" hasTabularNumbers>
                    {tools.length} of {MAX_TODAY_TOOLS}
                  </Text>
                </HStack>
                <HStack gap={2} wrap="wrap">
                  {TOOL_CATALOGUE.filter((t) => !tools.includes(t.href)).map((t) => (
                    <Button
                      key={t.href}
                      label={t.label}
                      variant="secondary"
                      size="sm"
                      icon={<SanctuaryIcon glyph={t.glyph} size={16} />}
                      isDisabled={tools.length >= MAX_TODAY_TOOLS}
                      onClick={() => setTools(toggleTool(tools, t.href))}
                    />
                  ))}
                </HStack>
                <HStack>
                  <Button label="Reset to default" variant="ghost" size="sm" onClick={() => setTools([...DEFAULT_TODAY_TOOLS])} />
                </HStack>
              </VStack>
            </Card>
          ) : (
            <Button
              label={`All ${TOOL_CATALOGUE.length + 1} tools`}
              variant="secondary"
              width="100%"
              icon={<SanctuaryIcon glyph="menu" size={16} />}
              onClick={() => window.dispatchEvent(new Event(OPEN_LAUNCHER_EVENT))}
            />
          )}
        </VStack>
      </VStack>
    </AppShell>
  );
}
