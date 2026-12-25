#!/usr/bin/env node
/**
 * Records what the website's own code answers, so the Android app's Dart port
 * (mobile/packages/dhikrly_core) can be checked against it exactly.
 *
 *   TZ=UTC node scripts/mobile/gen-core-fixtures.mjs
 *
 * Runs in UTC so a JavaScript Date's local day is the civil day in the case.
 * Imports the real lib/prayerTimes.ts, lib/makroohTimes.ts, lib/qibla.ts and
 * lib/dates.ts through jiti.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';

if (process.env.TZ !== 'UTC') {
  console.error('Run with TZ=UTC');
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'mobile/packages/dhikrly_core/test/fixtures/web.json');
const jiti = createJiti(import.meta.url, { alias: { '@': ROOT } });

const { calculatePrayerTimes, getCurrentAndNextPrayer } = await jiti.import(path.join(ROOT, 'lib/prayerTimes.ts'));
const { getMakroohIntervals, checkMakroohStatus, getPrayerWindows } = await jiti.import(path.join(ROOT, 'lib/makroohTimes.ts'));
const { calculateQiblaBearing, calculateDistanceToKaaba, getCompassDirection } = await jiti.import(path.join(ROOT, 'lib/qibla.ts'));
const { getHijriDayMonthYear } = await jiti.import(path.join(ROOT, 'lib/dates.ts'));

const iso = (d) => (d instanceof Date && !isNaN(d.getTime()) ? d.toISOString() : null);

const PLACES = [
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Srinagar', lat: 34.0837, lng: 74.7973 },
  { name: 'Makkah', lat: 21.4225, lng: 39.8262 },
  { name: 'London', lat: 51.5074, lng: -0.1278 },
  { name: 'New York', lat: 40.7128, lng: -74.006 },
  { name: 'Sydney', lat: -33.8688, lng: 151.2093 },
  { name: 'Jakarta', lat: -6.2088, lng: 106.8456 },
  { name: 'Cape Town', lat: -33.9249, lng: 18.4241 },
  { name: 'Oslo', lat: 59.9139, lng: 10.7522 },
  { name: 'Reykjavik', lat: 64.1466, lng: -21.9426 },
  { name: 'Tromso', lat: 69.6492, lng: 18.9553 },
  { name: 'Auckland', lat: -36.8485, lng: 174.7633 },
];
const METHODS = ['MuslimWorldLeague', 'Egyptian', 'Karachi', 'UmmAlQura', 'Dubai', 'NorthAmerica', 'Kuwait', 'Qatar', 'Singapore', 'Turkey'];
const DATES = ['2026-01-01', '2026-03-20', '2026-03-29', '2026-06-21', '2026-09-23', '2026-10-25', '2026-12-21', '2026-12-25', '2027-02-28', '2028-02-29'];

const prayers = [];
for (const place of PLACES) {
  for (const key of DATES) {
    const [y, m, d] = key.split('-').map(Number);
    for (const method of METHODS) {
      for (const asr of ['Standard', 'Hanafi']) {
        // Every method for Bengaluru and London; the rest with a few methods.
        if (!['Bengaluru', 'London'].includes(place.name) && !['MuslimWorldLeague', 'Karachi', 'UmmAlQura', 'Singapore', 'Turkey'].includes(method)) continue;
        const t = await calculatePrayerTimes({ lat: place.lat, lng: place.lng, city: place.name }, new Date(Date.UTC(y, m - 1, d)), method, asr);
        const row = { place: place.name, lat: place.lat, lng: place.lng, date: key, method, asrMethod: asr };
        for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'lastThirdOfNight', 'midnight']) row[k] = iso(t[k]);

        // Current and next prayer at a few moments through the day.
        const valid = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].every((k) => iso(t[k]));
        if (valid && asr === 'Standard' && ['MuslimWorldLeague', 'Karachi'].includes(method)) {
          row.moments = [];
          const base = Date.UTC(y, m - 1, d);
          for (const h of [0, 3.5, 6, 9.25, 12, 14.75, 17, 19.5, 22, 23.99]) {
            const now = new Date(base + h * 3600_000);
            const r = getCurrentAndNextPrayer(t, now);
            const mk = checkMakroohStatus(t, now, asr);
            row.moments.push({
              now: now.toISOString(),
              current: r.current,
              next: r.next,
              nextTime: iso(r.nextTime),
              minutesUntilNext: r.minutesUntilNext,
              makrooh: mk.activeInterval ? mk.activeInterval.id : null,
              makroohMinutes: mk.minutesRemaining,
            });
          }
          row.makrooh = getMakroohIntervals(t, asr).map((i) => ({ id: i.id, start: iso(i.start), end: iso(i.end), name: i.name }));
          const w = getPrayerWindows(t);
          row.windows = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, { start: iso(v.start), end: iso(v.end), endLabel: v.endLabel }]));
        }
        prayers.push(row);
      }
    }
  }
}

const qibla = [...PLACES, { name: 'Antipode', lat: -21.4, lng: -140.2 }, { name: 'Kaaba', lat: 21.422487, lng: 39.826206 }].map((p) => {
  const bearing = calculateQiblaBearing(p.lat, p.lng);
  const dist = calculateDistanceToKaaba(p.lat, p.lng);
  return { name: p.name, lat: p.lat, lng: p.lng, bearing, km: dist.km, miles: dist.miles, compass: getCompassDirection(bearing) };
});

// Hijri: every 11th day from 1938 to 2077, plus month edges near today.
const hijri = [];
for (let ms = Date.UTC(1938, 0, 1); ms < Date.UTC(2077, 10, 1); ms += 11 * 86_400_000) {
  hijri.push({ date: new Date(ms).toISOString().slice(0, 10), text: getHijriDayMonthYear(new Date(ms), 'UTC') });
}
for (let ms = Date.UTC(2026, 0, 1); ms < Date.UTC(2028, 0, 1); ms += 86_400_000) {
  hijri.push({ date: new Date(ms).toISOString().slice(0, 10), text: getHijriDayMonthYear(new Date(ms), 'UTC') });
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generatedFrom: 'lib/prayerTimes.ts, lib/makroohTimes.ts, lib/qibla.ts, lib/dates.ts', prayers, qibla, hijri }));
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${prayers.length} days, ${qibla.length} bearings, ${hijri.length} Hijri dates`);
