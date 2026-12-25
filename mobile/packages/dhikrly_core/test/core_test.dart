// Behaviour of the core beyond the website's recorded answers.

import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('civil dates', () {
    test('step across months, years and leap days', () {
      expect(const CivilDate(2026, 12, 31).addDays(1), const CivilDate(2027, 1, 1));
      expect(const CivilDate(2028, 2, 28).addDays(1), const CivilDate(2028, 2, 29));
      expect(const CivilDate(2026, 3, 1).addDays(-1), const CivilDate(2026, 2, 28));
      expect(const CivilDate(2026, 12, 31).dayOfYear, 365);
      expect(const CivilDate(2028, 12, 31).dayOfYear, 366);
    });
    test('use the website’s day keys', () {
      expect(CivilDate.parse('2026-12-25').key, '2026-12-25');
      expect(const CivilDate(2026, 1, 5).key, '2026-01-05');
      expect(const CivilDate(2026, 12, 25).weekday, DateTime.friday);
    });
  });

  group('Hijri', () {
    test('25 December 2026 is 16 Rajab 1448', () {
      expect(toHijri(const CivilDate(2026, 12, 25)), const HijriDate(1448, 7, 16));
    });
    test('converts both ways across the whole table', () {
      for (var y = 1357; y < 1500; y += 7) {
        for (var m = 1; m <= 12; m++) {
          final len = hijriMonthLength(y, m)!;
          expectTrue(len == 29 || len == 30, reason: '$y-$m has $len days');
          for (final d in [1, len]) {
            final g = fromHijri(y, m, d)!;
            expect(toHijri(g), HijriDate(y, m, d));
          }
        }
      }
    });
    test('is null outside the table, as the website’s data ends', () {
      expect(toHijri(const CivilDate(1900, 1, 1)), null);
      expect(toHijri(const CivilDate(2090, 1, 1)), null);
      expect(fromHijri(1600, 1, 1), null);
      expect(fromHijri(1448, 7, 31), null);
    });
  });

  group('settings stored by the website', () {
    test('method names round-trip, unknown falls back to Karachi', () {
      for (final m in CalcMethod.values) {
        expect(CalcMethod.fromStored(m.stored), m);
      }
      expect(CalcMethod.fromStored('Tehran'), CalcMethod.karachi);
      expect(CalcMethod.fromStored(null), CalcMethod.karachi);
      expect(AsrMethod.fromStored('Hanafi'), AsrMethod.hanafi);
      expect(AsrMethod.fromStored('anything'), AsrMethod.standard);
    });
  });

  group('polar days', () {
    test('Tromsø at midsummer has Dhuhr and Asr but no sunrise or Isha', () {
      final t = calculatePrayerTimes(
        latitude: 69.6492,
        longitude: 18.9553,
        date: const CivilDate(2026, 6, 21),
        method: CalcMethod.muslimWorldLeague,
        asrMethod: AsrMethod.standard,
        localZone: false,
      );
      expectTrue(t.dhuhr != null && t.asr != null);
      expect(t.sunrise, null);
      expect(t.isha, null);
      expect(getMakroohIntervals(t).length, 0);
      final cn = getCurrentAndNextPrayer(t, DateTime.utc(2026, 6, 21, 12), localZone: false);
      expect(cn.current, PrayerName.dhuhr);
      expect(cn.next, PrayerName.asr);
    });
  });
}
