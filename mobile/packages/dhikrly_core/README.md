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

## Tests

    dart run test/run_all.dart

`test/fixtures/web.json` holds the website's own answers, recorded by
`TZ=UTC node scripts/mobile/gen-core-fixtures.mjs`, which runs the real
TypeScript files. It covers 12 places from the equator to inside the Arctic
Circle, 10 dates including clock changes and a leap day, every calculation
method and both Asr rules: 1,400 days, plus qibla bearings and 5,374 Hijri
dates. Every answer must come out the same here.
