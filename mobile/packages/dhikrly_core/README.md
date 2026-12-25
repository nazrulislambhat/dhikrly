# dhikrly_core

Dhikrly's calculations in plain Dart, with no dependencies, giving exactly the
website's answers.

- `src/adhan/`: a line-for-line port of adhan-js 4.4.3 (MIT, Batoul Apps), the
  library behind the website's prayer times. Instants are whole milliseconds, as
  JavaScript dates are, so results match to the millisecond.
- `src/prayer_day.dart`: `lib/prayerTimes.ts`: the day's times, the middle and
  last third of the night, the current and next prayer.
- `src/makrooh.dart`: `lib/makroohTimes.ts`.
- `src/qibla.dart`: `lib/qibla.ts`.
- `src/hijri.dart`: Umm al-Qura dates from `hijri_table.dart`, which
  `scripts/mobile/gen-hijri.mjs` makes from the same ICU data the website uses.

## Today

- `src/today.dart`: the salah log, row states, countdowns, the part of the day
  and its sky, qaḍāʾ, and the saved or guessed location, from
  `lib/todayView.ts`, `lib/dayPeriod.ts`, `lib/salahStorage.ts`,
  `lib/qadaStorage.ts` and `lib/dailySanctuary.ts`. Day keys are the UTC date,
  as the website's `getTodayKey()`, so both write to the same day.
- `src/zone_cities.dart`: the city guessed from the time zone, generated from
  the website by `scripts/mobile/gen-zone-cities.mjs`.
- `src/reminders.dart`: which prayer chimes and adhkār reminders to schedule.

## More

- `src/more_data.dart`: the 99 Names, Sunnah practices and fiqh books,
  generated from the website by `scripts/mobile/gen-more-data.mjs`; adhkār,
  tasbīḥ dhikr and surahs are in `src/practice_data.dart`
  (`gen-practice-data.mjs`).
- `src/more.dart`: learned and kept names, Sunnah ticks per day, saved books
  and masjids, the masjid finder's answer, and which way to turn for the qibla.

## Sync (`package:dhikrly_core/sync.dart`)

- `src/sync/ops.dart`: a port of `lib/sync/ops.ts`: diff, apply, coalesce,
  join-merge, applyBatch and stableId. `js_json.dart` keeps JavaScript's
  `undefined`, object-key order and `JSON.stringify` text, so the ops and ids
  are the website's.
- `src/sync/key_specs.dart`: generated from the website's `KEY_SPECS` by
  `scripts/mobile/gen-sync-specs.mjs`.
- `src/sync/engine.dart`: a port of `lib/sync/engine.ts` for one app: the
  queue, push, pull, join (with the old sync's data), snapshots and live
  nudges. Storage keys, server rows and ids match the website's, so the phone
  and the website are two devices on one account. The app supplies a
  `KeyValueStore` and a `SyncBackend` (Supabase).

## Tests

    dart run test/run_all.dart

`test/fixtures/web.json` holds the website's own answers, recorded by
`TZ=UTC node scripts/mobile/gen-core-fixtures.mjs`, which runs the real
TypeScript files. It covers 12 places from the equator to inside the Arctic
Circle, 10 dates including clock changes and a leap day, every calculation
method and both Asr rules: 1,400 days, plus qibla bearings and 5,374 Hijri
dates. Every answer must come out the same here.

`test/fixtures/sync.json` holds what `lib/sync/ops.ts` answers for 1,000 diffs,
1,000 join-merges, 120 queues and 120 batches of generated values, plus
stableId and JSON text (`node scripts/mobile/gen-sync-fixtures.mjs`).
`test/fixtures/today.json` holds the website's answers for countdowns, row
states, day logs, qaḍāʾ, guessed cities and 384 moments of the day
(`TZ=UTC node scripts/mobile/gen-today-fixtures.mjs`).
`test/engine_test.dart` runs two devices against an in-memory server shaped
like Supabase's tables and channel.
