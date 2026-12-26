import 'package:dhikrly_core/dhikrly_core.dart';

import 'support.dart';

void run() {
  group('Jumuʿah', () {
    test('Friday, and Thursday from 18:00, belong to the Friday', () {
      expect(jumuahFriday(DateTime(2026, 12, 25, 9)), DateTime(2026, 12, 25));
      expect(jumuahFriday(DateTime(2026, 12, 24, 19)), DateTime(2026, 12, 25));
      expect(jumuahFriday(DateTime(2026, 12, 24, 17)), null);
      expect(nextFriday(DateTime(2026, 12, 26)), DateTime(2027, 1, 1));
    });
    test('ticks and ṣalawāt round-trip in the website’s shape', () {
      final s = JumuahState.fromStored(null).toggled('ghusl').toggled('surah_kahf').withSalawat(5);
      final back = JumuahState.fromStored(s.toStored());
      expect(back.completed['ghusl'], true);
      expect(back.kahfRead, true);
      expect(back.salawat, 5);
      expect(back.toggled('ghusl').completed.containsKey('ghusl'), false);
      expect(jumuahItems.length, 8);
    });
  });
  group('Qur’an bookmarks', () {
    test('add newest first and remove', () {
      final now = DateTime.utc(2026, 12, 26);
      final a = toggleBookmark(null, 2, 255, now);
      final b = toggleBookmark(a, 18, 1, now);
      expect(bookmarksOf(b).first.surah, 18);
      expect(isBookmarked(b, 2, 255), true);
      expect(isBookmarked(toggleBookmark(b, 2, 255, now), 2, 255), false);
      expect(dailyGoalOf(null), 10);
      expect(dailyGoalOf(30), 30);
    });
  });
  group('Sunnah reminders', () {
    DayPrayerTimes accra(DateTime d) => calculatePrayerTimes(
        latitude: 5.6037,
        longitude: -0.187,
        date: CivilDate(d.year, d.month, d.day),
        method: CalcMethod.muslimWorldLeague,
        asrMethod: AsrMethod.standard);
    test('off until set, and the fast reminder only before Monday and Thursday', () {
      List<PlannedReminder> plan(SunnahReminders s, DateTime now) => planReminders(
            now: now,
            timesFor: accra,
            alerts: PrayerAlerts.fromStored(null),
            adhkar: AdhkarReminders.fromStored(null),
            sunnah: s,
            days: 0,
          );
      expect(plan(SunnahReminders.fromStored(null), DateTime(2026, 12, 27, 0, 1)).length, 0);
      final sun = plan(const SunnahReminders(fasting: true, sleep: true), DateTime(2026, 12, 27, 0, 1));
      expect(sun.length, 2, reason: 'Sunday: sleep and the Monday fast');
      final tue = plan(const SunnahReminders(fasting: true), DateTime(2026, 12, 29, 0, 1));
      expect(tue.length, 0);
      expect(plan(const SunnahReminders(duha: true), DateTime(2026, 12, 29, 0, 1)).single.kind, ReminderKind.sunnah);
    });
  });
  group('milestones', () {
    test('worked out from the log, the tracker and the Istighfār', () {
      final m = milestones(
        salahLog: {
          '2026-12-25': {
            'prayers': {'fajr': 'jamah', 'dhuhr': 'prayed'},
            'tahajjud': {'prayed': true},
          },
        },
        quranTracker: {
          'completedSurahs': [1, 112, 113, 114, 108],
          'logs': []
        },
        istighfarCount: 1200,
        istighfarRounds: 0,
      );
      bool on(String id) => m.firstWhere((x) => x.id == id).unlocked;
      expect(on('m1'), true);
      expect(on('m2'), true);
      expect(on('m3'), false);
      expect(on('m5'), true);
      expect(on('m8'), true);
      expect(on('m11'), true);
      expect(on('m12'), false);
    });
  });
}
