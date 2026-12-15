'use client';

import { useMemo, useState, useEffect } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import PrayerDots from '@/components/PrayerDots';
import { getRecentLogs, computeDayScore, isPrayed } from '@/lib/salahStorage';
import { formatSafeDate } from '@/lib/dates';
import { PRAYERS } from '@/types/salah';

interface InsightsDashboardProps {
  /** Kept for callers; colours come from the theme. */
  dark?: boolean;
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--color-text-secondary)' };

export default function InsightsDashboard(_props: InsightsDashboardProps) {
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const onUpdate = () => setDataVersion((v) => v + 1);
    window.addEventListener('dhikrly:salah-logs-updated', onUpdate);
    return () => window.removeEventListener('dhikrly:salah-logs-updated', onUpdate);
  }, []);

  const { week, monthTrend, notes, stats } = useMemo(() => {
    const logs30 = getRecentLogs(30);
    const logs7 = getRecentLogs(7);

    const week = logs7
      .map((log) => {
        const logged = Object.fromEntries(PRAYERS.map((p) => [p, isPrayed(log.prayers?.[p] ?? null)]));
        return {
          date: log.date,
          label: formatSafeDate(log.date, { weekday: 'long', day: 'numeric', month: 'short' }, log.date),
          logged,
          fard: Object.values(logged).filter(Boolean).length,
          jamah: PRAYERS.filter((p) => log.prayers?.[p] === 'jamah').length,
        };
      })
      .reverse();

    const monthTrend = logs30.map((log) => ({
      label: formatSafeDate(log.date, { month: 'short', day: 'numeric' }, log.date),
      score: Math.round(computeDayScore(log) * 100),
    }));

    const avg30 = logs30.reduce((s, l) => s + computeDayScore(l), 0) / 30;
    const avg7 = logs7.reduce((s, l) => s + computeDayScore(l), 0) / 7;
    const perfect30 = logs30.filter((l) => computeDayScore(l) === 1).length;
    const fajr30 = logs30.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const tahajjudDays = logs30.filter((l) => l.tahajjud?.prayed).length;
    const fajrThisWeek = logs7.filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;
    const fajrLastWeek = getRecentLogs(14)
      .slice(0, 7)
      .filter((l) => l.prayers && isPrayed(l.prayers.fajr)).length;

    const notes: { id: string; text: string }[] = [];
    if (fajr30 > 0) {
      notes.push({ id: 'fajr', text: `Fajr logged on ${fajr30} of the past 30 days` });
    }
    if (fajrThisWeek > fajrLastWeek) {
      notes.push({
        id: 'fajr-trend',
        text: `Fajr on ${fajrThisWeek} days this week, up from ${fajrLastWeek} last week`,
      });
    }
    notes.push(
      tahajjudDays > 0
        ? {
            id: 'tahajjud',
            text: `Tahajjud on ${tahajjudDays} night${tahajjudDays === 1 ? '' : 's'} in the past 30 days`,
          }
        : { id: 'tahajjud-tip', text: 'Tahajjud is best prayed in the last third of the night' },
    );
    if (perfect30 > 0) {
      notes.push({
        id: 'perfect',
        text: `All five prayers logged on ${perfect30} day${perfect30 === 1 ? '' : 's'} in the past 30`,
      });
    }

    return { week, monthTrend, notes, stats: { avg30, avg7, perfect30 } };
  }, [dataVersion]);

  const figures = [
    { label: 'Past 30 days', value: `${Math.round(stats.avg30 * 100)}%` },
    { label: 'Past 7 days', value: `${Math.round(stats.avg7 * 100)}%` },
    { label: 'Days with all five', value: String(stats.perfect30) },
  ];

  return (
    <VStack gap={4}>
      <Grid columns={3} gap={3}>
        {figures.map((f) => (
          <Card key={f.label}>
            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                {f.label}
              </Text>
              <Text type="display-3" hasTabularNumbers>
                {f.value}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Card>
        <VStack gap={4}>
          <VStack gap={0.5}>
            <Heading level={2} className="text-base">
              Prayer rhythm
            </Heading>
            <Text type="supporting" color="secondary">
              Share of the day&rsquo;s prayers logged, past 30 days
            </Text>
          </VStack>
          <figure className="h-56 w-full" aria-label="Line chart of the share of prayers logged each day for 30 days">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthTrend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={6} />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  tick={AXIS_TICK}
                  tickFormatter={(v) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Logged']}
                  contentStyle={{
                    background: 'var(--color-background-popover)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: 'var(--color-text-primary)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--color-accent)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </figure>
        </VStack>
      </Card>

      <Grid columns={1} gap={4} className="md:grid-cols-2">
        <Card>
          <VStack gap={2}>
            <Heading level={2} className="text-base">
              This week
            </Heading>
            <List hasDividers density="compact" edge="flush">
              {week.map((day) => (
                <ListItem
                  key={day.date}
                  label={day.label}
                  endContent={
                    <HStack gap={3} vAlign="center">
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {day.fard} of 5
                      </Text>
                      <PrayerDots logged={day.logged} label={`${day.fard} of 5 prayers logged`} />
                    </HStack>
                  }
                />
              ))}
            </List>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Heading level={2} className="text-base">
              Notes
            </Heading>
            <List listStyle="disc" density="compact">
              {notes.map((n) => (
                <ListItem key={n.id} label={<Text>{n.text}</Text>} />
              ))}
            </List>
          </VStack>
        </Card>
      </Grid>
    </VStack>
  );
}
