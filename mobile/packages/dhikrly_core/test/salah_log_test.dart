import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('prayer log', () {
    test('sunnah, nafl and tahajjud are kept on the day, the five untouched', () {
      var s = withPrayer(null, '2026-12-24', PrayerName.fajr, PrayerStatus.jamah);
      s = withSunnah(s, '2026-12-24', 'fajrPre', true);
      s = withNafl(s, '2026-12-24', 'duha', true);
      s = withTahajjud(s, '2026-12-24', rakats: 8);
      final d = dayOf(s, '2026-12-24');
      expect(d.status(PrayerName.fajr), PrayerStatus.jamah);
      expect(d.sunnah('fajrPre'), true);
      expect(d.nafl('duha'), true);
      expect(d.tahajjud, true);
      expect(d.tahajjudRakats, 8);
    });
    test('insights count kept prayers, perfect days and the streak', () {
      Object? s;
      for (final day in ['2026-12-22', '2026-12-23', '2026-12-24']) {
        for (final p in PrayerName.values) {
          s = withPrayer(
              s, day, p, p == PrayerName.isha && day == '2026-12-22' ? PrayerStatus.missed : PrayerStatus.prayed);
        }
      }
      final i = SalahInsights.of(s, '2026-12-25', 7);
      expect(i.perfectDays, 2);
      expect(i.missed, 1);
      expect(i.keptPercent, (14 * 100 / 35).round());
      expect(i.streak, 2);
      expect(i.perPrayer[PrayerName.isha], 2);
      expect(i.list.length, 7);
      expect(i.list.last.$1, '2026-12-25');
    });
  });
}
