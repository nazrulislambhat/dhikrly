// The prayer log beyond the five (salah_log_v1): the Sunnah rawātib, nafl and
// tahajjud of each day, past days included, and the insights the website's
// InsightsDashboard draws from them.

import 'prayer_day.dart';
import 'today.dart';

/// types/salah.ts SUNNAH_DEF.
const sunnahRawatib = <({String key, String label, PrayerName prayer, int rakats})>[
  (key: 'fajrPre', label: '2 before Fajr', prayer: PrayerName.fajr, rakats: 2),
  (key: 'dhuhrPre', label: '4 before Dhuhr', prayer: PrayerName.dhuhr, rakats: 4),
  (key: 'dhuhrPost', label: '2 after Dhuhr', prayer: PrayerName.dhuhr, rakats: 2),
  (key: 'asrPre', label: '4 before Asr', prayer: PrayerName.asr, rakats: 4),
  (key: 'maghribPost', label: '2 after Maghrib', prayer: PrayerName.maghrib, rakats: 2),
  (key: 'ishaPost', label: '2 after Isha', prayer: PrayerName.isha, rakats: 2),
];

/// components/salah/NaflPanel.tsx.
const naflPrayers = <({String key, String label, String when, String rakats})>[
  (key: 'ishraq', label: 'Ishrāq', when: '15 to 20 minutes after sunrise', rakats: '2 to 4'),
  (key: 'duha', label: 'Ḍuḥā', when: 'Mid-morning', rakats: '2 to 12'),
  (key: 'awwabin', label: 'Awwābīn', when: 'After Maghrib', rakats: '6'),
];

Map<String, Object?> _withDay(
    Object? stored, String date, Map<String, Object?> Function(Map<String, Object?> day) change) {
  final logs = Map<String, Object?>.of(allLogs(stored));
  logs[date] = {...change(normalizeDayLog(logs[date], date)), 'date': date};
  final keys = logs.keys.toList()..sort();
  if (keys.length > 400) {
    for (final k in keys.take(keys.length - 400)) {
      logs.remove(k);
    }
  }
  return logs;
}

Map<String, Object?> _section(Map<String, Object?> day, String name) => (day[name] as Map).cast<String, Object?>();

Map<String, Object?> withSunnah(Object? stored, String date, String key, bool on) => _withDay(
    stored,
    date,
    (d) => {
          ...d,
          'sunnah': {..._section(d, 'sunnah'), key: on}
        });

Map<String, Object?> withNafl(Object? stored, String date, String key, bool on) => _withDay(
    stored,
    date,
    (d) => {
          ...d,
          'nafl': {..._section(d, 'nafl'), key: on}
        });

Map<String, Object?> withTahajjud(Object? stored, String date, {bool? prayed, int? rakats}) => _withDay(
      stored,
      date,
      (d) {
        final t = _section(d, 'tahajjud');
        final r = rakats ?? (t['rakats'] as num? ?? 0).toInt();
        return {
          ...d,
          'tahajjud': {...t, 'prayed': prayed ?? (r > 0 ? true : t['prayed'] == true), 'rakats': r},
        };
      },
    );

/// One day as the log page reads it.
class LoggedDay {
  LoggedDay(this.raw);

  final Map<String, Object?> raw;

  PrayerStatus? status(PrayerName p) => statusOf(raw, p);
  int get kept => PrayerName.values.where((p) => isPrayed(status(p))).length;
  int get jamah => PrayerName.values.where((p) => status(p) == PrayerStatus.jamah).length;
  int get missed => PrayerName.values.where((p) => status(p) == PrayerStatus.missed).length;
  bool sunnah(String key) => (raw['sunnah'] as Map?)?[key] == true;
  int get sunnahKept => sunnahRawatib.where((s) => sunnah(s.key)).length;
  bool nafl(String key) => (raw['nafl'] as Map?)?[key] == true;
  bool get tahajjud => (raw['tahajjud'] as Map?)?['prayed'] == true;
  int get tahajjudRakats => ((raw['tahajjud'] as Map?)?['rakats'] as num? ?? 0).toInt();
}

LoggedDay dayOf(Object? stored, String date) => LoggedDay(normalizeDayLog(allLogs(stored)[date], date));

/// The UTC day keys of the [days] days ending on [last], oldest first.
List<String> dayKeysEnding(String last, int days) {
  final end = DateTime.parse('${last}T00:00:00Z');
  return [for (var i = days - 1; i >= 0; i--) end.subtract(Duration(days: i)).toIso8601String().substring(0, 10)];
}

/// The insights for [days] days ending on [last].
class SalahInsights {
  SalahInsights._({
    required this.days,
    required this.list,
    required this.keptPercent,
    required this.perfectDays,
    required this.jamah,
    required this.missed,
    required this.perPrayer,
    required this.sunnah,
    required this.tahajjudNights,
    required this.streak,
    required this.bestStreak,
  });

  final int days;

  /// Each day, oldest first.
  final List<(String, LoggedDay)> list;

  /// Fard prayers kept, out of five a day (computeDayScore averaged).
  final int keptPercent;
  final int perfectDays;
  final int jamah;
  final int missed;
  final Map<PrayerName, int> perPrayer;
  final int sunnah;
  final int tahajjudNights;

  /// Days in a row with all five kept, ending today (or yesterday while today
  /// isn't finished yet).
  final int streak;
  final int bestStreak;

  static SalahInsights of(Object? stored, String last, int days) {
    final list = [for (final k in dayKeysEnding(last, days)) (k, dayOf(stored, k))];
    final kept = list.fold(0, (n, d) => n + d.$2.kept);
    var best = 0, run = 0;
    for (final (_, d) in list) {
      run = d.kept == 5 ? run + 1 : 0;
      if (run > best) best = run;
    }
    // Current streak, counted back over up to a year.
    final back = [for (final k in dayKeysEnding(last, 366).reversed) dayOf(stored, k)];
    var streak = 0;
    for (var i = 0; i < back.length; i++) {
      if (back[i].kept == 5) {
        streak++;
      } else if (i == 0) {
        continue;
      } else {
        break;
      }
    }
    return SalahInsights._(
      days: days,
      list: list,
      keptPercent: days == 0 ? 0 : (kept * 100 / (days * 5)).round(),
      perfectDays: list.where((d) => d.$2.kept == 5).length,
      jamah: list.fold(0, (n, d) => n + d.$2.jamah),
      missed: list.fold(0, (n, d) => n + d.$2.missed),
      perPrayer: {for (final p in PrayerName.values) p: list.where((d) => isPrayed(d.$2.status(p))).length},
      sunnah: list.fold(0, (n, d) => n + d.$2.sunnahKept),
      tahajjudNights: list.where((d) => d.$2.tahajjud).length,
      streak: streak,
      bestStreak: best > streak ? best : streak,
    );
  }
}
