#!/usr/bin/env node
/**
 * Records what the website's Today logic answers (lib/todayView.ts,
 * lib/dayPeriod.ts, lib/salahStorage.ts, lib/qadaStorage.ts,
 * lib/dailySanctuary.ts), so the Android app's Dart port can be checked
 * against it exactly.
 *
 *   TZ=UTC node scripts/mobile/gen-today-fixtures.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';

if (process.env.TZ !== 'UTC') {
  console.error('Run with TZ=UTC');
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'mobile/packages/dhikrly_core/test/fixtures/today.json');

// A small localStorage for the storage helpers.
const mem = new Map();
const localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
globalThis.window = { localStorage, dispatchEvent() {}, addEventListener() {} };
globalThis.localStorage = localStorage;

const jiti = createJiti(import.meta.url, { alias: { '@': ROOT } });
const { formatCountdown, prayerRowState } = await jiti.import(path.join(ROOT, 'lib/todayView.ts'));
const { formatPeriodCountdown, resolveDayPeriod } = await jiti.import(path.join(ROOT, 'lib/dayPeriod.ts'));
const { normalizeDayLog } = await jiti.import(path.join(ROOT, 'lib/salahStorage.ts'));
const { getQadaState } = await jiti.import(path.join(ROOT, 'lib/qadaStorage.ts'));
const { locationForTimeZone } = await jiti.import(path.join(ROOT, 'lib/dailySanctuary.ts'));
const { calculatePrayerTimes } = await jiti.import(path.join(ROOT, 'lib/prayerTimes.ts'));

let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

const countdowns = [];
for (const m of [-5, 0, 0.4, 0.5, 1, 33, 59.4, 59.5, 60, 61, 86, 119.6, 420, 1439]) {
  countdowns.push({ minutes: m, text: formatCountdown(m) });
}
const periodCountdowns = [];
for (const ms of [-1, 0, 1, 59_999, 60_000, 60_001, 3_599_999, 3_600_000, 5_160_000, 25_200_000, 86_400_000]) {
  periodCountdowns.push({ ms, text: formatPeriodCountdown(ms) });
}

const NAMES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const STATUSES = ['prayed', 'jamah', 'delayed', 'missed', null];
const rowStates = [];
for (const n of NAMES) for (const s of STATUSES) for (const next of NAMES) {
  rowStates.push({ name: n, status: s, next, state: prayerRowState(n, s, next) });
}

const logs = [
  null,
  'nonsense',
  {},
  { date: '' },
  { prayers: { fajr: 'prayed' } },
  { date: '2026-12-25', prayers: { fajr: 'jamah', isha: 'missed' }, sunnah: { fajrPre: true }, extra: 1 },
  { prayers: 'bad', tahajjud: { prayed: true, rakats: 8 }, nafl: { duha: true } },
];
const dayLogs = logs.map((input) => ({ input, date: '2026-12-25', out: normalizeDayLog(input, '2026-12-25') }));

const qadaInputs = [
  null,
  { fajr: 3, dhuhr: '2', asr: -4, maghrib: 'x', isha: 2, witr: 0, totalInitial: 30, totalMadeUp: 4, dailyTarget: 0, updatedAt: '2026-01-01T00:00:00.000Z' },
  { fajr: 10, dailyTarget: 2 },
];
const qada = qadaInputs.map((input) => {
  mem.clear();
  if (input != null) localStorage.setItem('dhikrly_qada_tracker_v1', JSON.stringify(input));
  const s = getQadaState();
  return { input, out: { ...s, updatedAt: input?.updatedAt ?? null } };
});

const zones = ['Asia/Kolkata', 'Europe/London', 'America/New_York', 'Asia/Riyadh', 'Pacific/Auckland', 'Mars/Olympus', null].map((tz) => ({
  tz,
  out: locationForTimeZone(tz),
}));

const PLACES = [
  { lat: 12.9716, lng: 77.5946 },
  { lat: 34.0837, lng: 74.7973 },
  { lat: 51.5074, lng: -0.1278 },
  { lat: -33.8688, lng: 151.2093 },
];
const iso = (d) => d.toISOString();
const periods = [];
for (const place of PLACES) {
  for (const key of ['2026-03-20', '2026-06-19', '2026-12-25', '2027-01-01']) {
    const [y, m, d] = key.split('-').map(Number);
    const today = await calculatePrayerTimes({ ...place, city: '' }, new Date(Date.UTC(y, m - 1, d)), 'Karachi', 'Standard');
    const tomorrow = await calculatePrayerTimes({ ...place, city: '' }, new Date(Date.UTC(y, m - 1, d + 1)), 'Karachi', 'Standard');
    for (let i = 0; i < 24; i++) {
      const now = new Date(Date.UTC(y, m - 1, d) + Math.floor(rand() * 86_400_000));
      const khutbah = i % 3 === 0 ? '12:30' : undefined;
      const r = resolveDayPeriod({ now, todayTimes: today, tomorrowTimes: tomorrow, timezone: 'UTC', fridayKhutbahTime: khutbah });
      periods.push({
        ...place,
        date: key,
        now: iso(now),
        khutbah: khutbah ?? null,
        period: r.period,
        nextPeriod: r.nextPeriod,
        heading: r.heading,
        untilText: r.untilText,
        bandText: r.bandText,
        nextLabel: r.nextLabel,
        next: iso(r.nextTargetTime),
        isFriday: r.isFriday,
      });
    }
  }
}

fs.writeFileSync(OUT, JSON.stringify({ countdowns, periodCountdowns, rowStates, dayLogs, qada, zones, periods }, null, 1) + '\n');
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${periods.length} moments`);
