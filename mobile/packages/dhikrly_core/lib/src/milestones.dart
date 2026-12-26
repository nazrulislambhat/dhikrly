// The milestones on the website's Insights (components/insights/InsightsView.tsx),
// worked out from the same stored data.

import 'practice.dart';

typedef Milestone = ({String id, String title, String desc, bool unlocked});

/// Ayahs read: the larger of the logged ayahs and the ayahs of completed
/// surahs, as computeQuranStats.
int ayahsRead(Object? tracker) {
  final logs = tracker is Map && tracker['logs'] is List ? tracker['logs'] as List : const [];
  var fromLogs = 0;
  for (final l in logs) {
    if (l is Map && l['ayahsCount'] is num) fromLogs += (l['ayahsCount'] as num).toInt();
  }
  var fromSurahs = 0;
  for (final s in completedSurahs(tracker)) {
    fromSurahs += surahByNumber(s)?.numberOfAyahs ?? 0;
  }
  return fromLogs > fromSurahs ? fromLogs : fromSurahs;
}

List<Milestone> milestones({
  required Object? salahLog,
  required Object? quranTracker,
  required int istighfarCount,
  required int istighfarRounds,
}) {
  var prayed = 0, jamah = 0, tahajjud = 0, days = 0, fajr = 0;
  if (salahLog is Map) {
    for (final day in salahLog.values) {
      if (day is! Map) continue;
      days++;
      final p = day['prayers'];
      if (p is Map) {
        for (final s in p.values) {
          if (s is String && s != 'missed') prayed++;
          if (s == 'jamah') jamah++;
        }
        final f = p['fajr'];
        if (f is String && f != 'missed') fajr++;
      }
      final t = day['tahajjud'];
      if (t is Map && t['prayed'] == true) tahajjud++;
    }
  }
  final fajrRate = days == 0 ? 0 : (fajr * 100 / days).round();
  final tracker = quranTracker is Map ? quranTracker : const {};
  final logged = tracker['logs'] is List && (tracker['logs'] as List).isNotEmpty;
  final done = completedSurahs(tracker).length;
  final ayahs = ayahsRead(tracker);
  return [
    (id: 'm1', title: 'First Step in Remembrance', desc: 'Logged prayers and dhikr in Dhikrly', unlocked: prayed > 0),
    (id: 'm2', title: 'Fajr Steadfast', desc: 'Maintained over 50% Fajr on-time rate', unlocked: fajrRate >= 50),
    (id: 'm3', title: 'Congregation Seeker', desc: 'Prayed in Jamāʿah at least 5 times', unlocked: jamah >= 5),
    (id: 'm4', title: 'Qur’an Reciter', desc: 'Logged reading in the Qur’an Tracker', unlocked: logged),
    (id: 'm5', title: 'Offline Reciter (5 Surahs)', desc: 'Completed 5 or more Surahs', unlocked: done >= 5),
    (
      id: 'm6',
      title: 'Devoted Student (300+ Ayahs)',
      desc: 'Read over 300 Ayahs of the Qur’an',
      unlocked: ayahs >= 300
    ),
    (id: 'm7', title: 'Juz ʿAmma Explorer (30 Surahs)', desc: 'Completed 30 or more Surahs', unlocked: done >= 30),
    (id: 'm8', title: 'Night Vigil (Tahajjud)', desc: 'Awakened for Tahajjud prayer', unlocked: tahajjud >= 1),
    (id: 'm9', title: 'Centurion of Worship', desc: 'Over 50 total prayers logged', unlocked: prayed >= 50),
    (id: 'm10', title: 'Complete Qur’an Khatm', desc: 'Completed all 114 Surahs of the Qur’an', unlocked: done == 114),
    (
      id: 'm11',
      title: 'Dawn of Forgiveness (1k Istighfār)',
      desc: 'Reached 1,000 invocations of forgiveness',
      unlocked: istighfarCount >= 1000,
    ),
    (
      id: 'm12',
      title: 'Midpoint of Mercy (5k Istighfār)',
      desc: 'Completed 5,000 invocations, halfway through',
      unlocked: istighfarCount >= 5000,
    ),
    (
      id: 'm13',
      title: '10,000 Sanctuary Accomplished',
      desc: 'Completed the full 10,000 Istighfār',
      unlocked: istighfarCount >= 10000 || istighfarRounds > 0,
    ),
  ];
}
