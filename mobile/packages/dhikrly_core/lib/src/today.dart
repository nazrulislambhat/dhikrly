// The website's Today logic in plain Dart: the salah log (salah_log_v1), the
// row states and countdowns of components/today/TodayScreen.tsx and
// lib/todayView.ts, the part of the day (lib/dayPeriod.ts), qaḍāʾ
// (lib/qadaStorage.ts) and the saved or guessed location
// (lib/salahStorage.ts, lib/dailySanctuary.ts). Values are the decoded JSON the
// website stores, so the phone and the website read each other's data.

import 'adhan/prayer_times.dart' show CalcMethod;
import 'prayer_day.dart';
import 'zone_cities.dart';

// ── Salah log ────────────────────────────────────────────────────────────────

const salahLogKey = 'salah_log_v1';
const salahSettingsKey = 'salah_settings_v1';
const qadaKey = 'dhikrly_qada_tracker_v1';

/// `PrayerStatus` on the website; null means not marked.
enum PrayerStatus {
  prayed,
  jamah,
  delayed,
  missed;

  static PrayerStatus? parse(Object? v) => switch (v) {
        'prayed' => prayed,
        'jamah' => jamah,
        'delayed' => delayed,
        'missed' => missed,
        _ => null,
      };
}

/// Delayed counts as prayed: the prayer was performed, just not on time.
bool isPrayed(PrayerStatus? s) => s == PrayerStatus.prayed || s == PrayerStatus.jamah || s == PrayerStatus.delayed;

/// The website's `getTodayKey()`: the UTC date. The phone uses the same key so
/// a prayer ticked on one shows on the other.
/// The calendar day [now] falls on where the person is, as YYYY-MM-DD, as
/// getTodayKey on the website. Days start at local midnight, so a Fajr marked
/// at 5:20 in India belongs to that day, not the one before.
String dayKey(DateTime now) {
  final d = now.toLocal();
  return '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}

Map<String, Object?> emptyDay(String date) => {
      'date': date,
      'prayers': {'fajr': null, 'dhuhr': null, 'asr': null, 'maghrib': null, 'isha': null},
      'sunnah': {
        'fajrPre': false,
        'dhuhrPre': false,
        'dhuhrPost': false,
        'asrPre': false,
        'maghribPost': false,
        'ishaPost': false,
      },
      'tahajjud': {'prayed': false, 'rakats': 0, 'durationMinutes': 0},
      'nafl': {'ishraq': false, 'duha': false, 'awwabin': false},
    };

Map<String, Object?> _mergeSection(Object? base, Object? over) => {
      ...(base as Map<String, Object?>),
      if (over is Map) ...over.cast<String, Object?>(),
    };

/// `normalizeDayLog`: a stored day with every field filled in.
Map<String, Object?> normalizeDayLog(Object? log, String date) {
  final empty = emptyDay(date);
  if (log is! Map) return empty;
  final l = log.cast<String, Object?>();
  final d = l['date'];
  return {
    ...empty,
    ...l,
    'date': d is String && d.isNotEmpty ? d : date,
    'prayers': _mergeSection(empty['prayers'], l['prayers']),
    'sunnah': _mergeSection(empty['sunnah'], l['sunnah']),
    'tahajjud': _mergeSection(empty['tahajjud'], l['tahajjud']),
    'nafl': _mergeSection(empty['nafl'], l['nafl']),
  };
}

/// The stored logs, or none.
Map<String, Object?> allLogs(Object? stored) => stored is Map ? stored.cast<String, Object?>() : <String, Object?>{};

PrayerStatus? statusOf(Map<String, Object?> day, PrayerName p) => PrayerStatus.parse((day['prayers'] as Map?)?[p.name]);

/// `saveDayLog` with one prayer changed: every log, at most the newest 400 days.
Map<String, Object?> withPrayer(Object? stored, String date, PrayerName p, PrayerStatus? status) {
  final logs = Map<String, Object?>.of(allLogs(stored));
  final day = normalizeDayLog(logs[date], date);
  logs[date] = {
    ...day,
    'date': date,
    'prayers': {...(day['prayers'] as Map<String, Object?>), p.name: status?.name},
  };
  final keys = logs.keys.toList()..sort();
  if (keys.length > 400) {
    for (final k in keys.take(keys.length - 400)) {
      logs.remove(k);
    }
  }
  return logs;
}

// ── Rows and countdowns (lib/todayView.ts, lib/dayPeriod.ts) ─────────────────

enum RowState { done, next, later, missed }

/// Prayed, the next one, or not yet. Missed only shows when the person set it.
RowState prayerRowState(PrayerName name, PrayerStatus? status, PrayerName next) {
  if (status == PrayerStatus.missed) return RowState.missed;
  if (status != null) return RowState.done;
  if (name == next) return RowState.next;
  return RowState.later;
}

/// A prayer can be marked once its time has started.
bool canMark(DateTime? prayerTime, DateTime now) => prayerTime != null && !now.isBefore(prayerTime);

int _jsRound(num v) => (v + 0.5).floor();

/// "33 min", "1 hr 26 min", "7 hr".
String formatCountdown(num minutes) {
  final m = _jsRound(minutes < 0 ? 0 : minutes);
  if (m < 60) return '$m min';
  final h = m ~/ 60;
  final r = m % 60;
  return r != 0 ? '$h hr $r min' : '$h hr';
}

String formatPeriodCountdown(int diffMs) {
  if (diffMs <= 0) return 'now';
  final total = (diffMs / 60000).ceil().clamp(1, 1 << 31);
  if (total >= 60) {
    final hrs = total ~/ 60;
    final mins = total % 60;
    return mins > 0 ? '$hrs hr $mins min' : '$hrs hr';
  }
  return '$total min';
}

/// Set from the profile's clock format ('24h' on the website's Settings).
bool clock24h = false;

/// "5:12 AM", as `formatTime` on the website, in [t]'s own zone; "17:12"
/// when [clock24h] is on.
String formatClock(DateTime t) {
  if (clock24h) return '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
  return '$h:${t.minute.toString().padLeft(2, '0')} ${t.hour < 12 ? 'AM' : 'PM'}';
}

/// "5:12", as `formatShortClock`.
/// "13:30" as "1:30 PM".
String clock24to12(String hhmm) {
  final m = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(hhmm.trim());
  if (m == null) return hhmm;
  final h = int.parse(m[1]!);
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '$h12:${m[2]} ${h < 12 ? 'AM' : 'PM'}';
}

String formatShortClock(DateTime t) => formatClock(t).replaceFirst(RegExp(r'\s?(AM|PM)$'), '');

String prayerLabel(PrayerName p, {bool friday = false}) => switch (p) {
      PrayerName.fajr => 'Fajr',
      PrayerName.dhuhr => friday ? 'Jumuʿah' : 'Dhuhr',
      PrayerName.asr => 'Asr',
      PrayerName.maghrib => 'Maghrib',
      PrayerName.isha => 'Isha',
    };

// ── Part of the day (lib/dayPeriod.ts) ───────────────────────────────────────

enum DayPeriod {
  fajr('Fajr'),
  duha('Ḍuḥā'),
  dhuhr('Dhuhr'),
  asr('Asr'),
  maghrib('Maghrib'),
  isha('Isha');

  const DayPeriod(this.label);
  final String label;
}

/// The Dhikrly mark's sky for a part of the day: night, dawn, day or dusk.
enum Sky { night, dawn, day, dusk }

Sky skyFor(DayPeriod p) => switch (p) {
      DayPeriod.isha => Sky.night,
      DayPeriod.fajr => Sky.dawn,
      DayPeriod.duha || DayPeriod.dhuhr || DayPeriod.asr => Sky.day,
      DayPeriod.maghrib => Sky.dusk,
    };

class DayPeriodState {
  const DayPeriodState({
    required this.period,
    required this.nextPeriod,
    required this.heading,
    required this.untilText,
    required this.bandText,
    required this.nextLabel,
    required this.nextTimeFormatted,
    required this.nextTargetTime,
    required this.isFriday,
  });

  final DayPeriod period;
  final DayPeriod nextPeriod;
  final String heading;
  final String untilText;
  final String bandText;
  final String nextLabel;
  final String nextTimeFormatted;
  final DateTime nextTargetTime;
  final bool isFriday;
}

/// `parseTimeOnDate`: an "HH:mm" time on [now]'s day, in [now]'s zone. Like the
/// website, it moves [now] by the difference, so the seconds of [now] carry over.
DateTime? timeOnDate(String? hhmm, DateTime now) {
  final parts = hhmm?.trim().split(':');
  if (parts == null || parts.length < 2) return null;
  final h = int.tryParse(parts[0]), m = int.tryParse(parts[1]);
  if (h == null || m == null || h < 0 || h > 23 || m < 0 || m > 59) return null;
  final delta = (h * 3600 + m * 60) - (now.hour * 3600 + now.minute * 60 + now.second);
  return now.add(Duration(seconds: delta));
}

/// `resolveDayPeriod` in [now]'s zone. Null when a time is missing (polar days).
DayPeriodState? resolveDayPeriod({
  required DateTime now,
  required DayPrayerTimes today,
  DayPrayerTimes? tomorrow,
  DateTime? fridayKhutbah,
}) {
  final fajr = today.fajr, sunrise = today.sunrise, dhuhr = today.dhuhr;
  final asr = today.asr, maghrib = today.maghrib, isha = today.isha;
  if (fajr == null || sunrise == null || dhuhr == null || asr == null || maghrib == null || isha == null) {
    return null;
  }
  final isFriday = now.weekday == DateTime.friday;
  final DayPeriod period, nextPeriod;
  final String nextLabel;
  final DateTime next;

  if (now.isBefore(fajr)) {
    (period, nextPeriod, nextLabel, next) = (DayPeriod.isha, DayPeriod.fajr, 'Fajr', fajr);
  } else if (now.isBefore(sunrise)) {
    (period, nextPeriod, nextLabel, next) = (DayPeriod.fajr, DayPeriod.duha, 'Sunrise', sunrise);
  } else if (now.isBefore(dhuhr)) {
    final k = isFriday ? fridayKhutbah : null;
    (period, nextPeriod, nextLabel, next) =
        (DayPeriod.duha, DayPeriod.dhuhr, isFriday ? 'Jumuʿah' : 'Dhuhr', k != null && k.isAfter(now) ? k : dhuhr);
  } else if (now.isBefore(asr)) {
    (period, nextPeriod, nextLabel, next) = (DayPeriod.dhuhr, DayPeriod.asr, 'Asr', asr);
  } else if (now.isBefore(maghrib)) {
    (period, nextPeriod, nextLabel, next) = (DayPeriod.asr, DayPeriod.maghrib, 'Maghrib', maghrib);
  } else if (now.isBefore(isha)) {
    (period, nextPeriod, nextLabel, next) = (DayPeriod.maghrib, DayPeriod.isha, 'Isha', isha);
  } else {
    final nextFajr = tomorrow?.fajr ?? fajr.add(const Duration(days: 1));
    (period, nextPeriod, nextLabel, next) = (DayPeriod.isha, DayPeriod.fajr, 'Fajr', nextFajr);
  }

  final heading = period == DayPeriod.dhuhr && isFriday ? 'Jumuʿah' : period.label;
  final nextTimeFormatted = formatShortClock(next);
  final untilName = period == DayPeriod.fajr ? 'sunrise' : nextLabel;
  final countdown = formatPeriodCountdown(next.millisecondsSinceEpoch - now.millisecondsSinceEpoch);
  return DayPeriodState(
    period: period,
    nextPeriod: nextPeriod,
    heading: heading,
    untilText: 'until $untilName at $nextTimeFormatted',
    bandText: countdown == 'now' ? '$nextLabel now' : '$nextLabel in $countdown',
    nextLabel: nextLabel,
    nextTimeFormatted: nextTimeFormatted,
    nextTargetTime: next,
    isFriday: isFriday,
  );
}

// ── Location and settings ────────────────────────────────────────────────────

class SalahLocation {
  const SalahLocation({
    required this.lat,
    required this.lng,
    required this.city,
    required this.country,
    required this.timezone,
  });

  final double lat;
  final double lng;
  final String city;
  final String country;
  final String timezone;

  Map<String, Object?> toJson() => {'lat': lat, 'lng': lng, 'city': city, 'country': country, 'timezone': timezone};

  static SalahLocation? fromJson(Object? v) {
    if (v is! Map) return null;
    final lat = v['lat'], lng = v['lng'];
    // The website treats 0 as "not set" (`location.lat && location.lng`).
    if (lat is! num || lng is! num || lat == 0 || lng == 0) return null;
    return SalahLocation(
      lat: lat.toDouble(),
      lng: lng.toDouble(),
      city: v['city'] is String ? v['city'] as String : '',
      country: v['country'] is String ? v['country'] as String : '',
      timezone: v['timezone'] is String ? v['timezone'] as String : '',
    );
  }
}

const makkah =
    SalahLocation(lat: 21.4225, lng: 39.8262, city: 'Makkah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh');

/// `locationForTimeZone`: a main city for the device's zone, else Makkah.
SalahLocation locationForTimeZone(String? tz) {
  final hit = tz == null ? null : zoneCities[tz];
  if (hit == null) return makkah;
  return SalahLocation(lat: hit.lat, lng: hit.lng, city: hit.city, country: hit.country, timezone: tz!);
}

class SalahSettings {
  const SalahSettings({required this.raw, required this.method, required this.asrMethod, required this.location});

  /// Everything stored, so a save keeps the fields this app doesn't use.
  final Map<String, Object?> raw;
  final CalcMethod method;
  final AsrMethod asrMethod;

  /// Null until the person picks a place.
  final SalahLocation? location;

  static SalahSettings fromStored(Object? v) {
    final m = v is Map ? v.cast<String, Object?>() : <String, Object?>{};
    return SalahSettings(
      raw: m,
      method: CalcMethod.fromStored(m['calcMethod'] as String?),
      asrMethod: AsrMethod.fromStored(m['asrMethod'] as String?),
      location: SalahLocation.fromJson(m['location']),
    );
  }

  /// DEFAULT_SALAH_SETTINGS on the website, with these changes over what's stored.
  Map<String, Object?> copyWith({CalcMethod? method, AsrMethod? asrMethod, SalahLocation? location}) => {
        'calcMethod': 'Karachi',
        'asrMethod': 'Standard',
        'trackSunnah': true,
        'trackTahajjud': true,
        'trackNafl': true,
        'tahajjudNotif': false,
        'location': null,
        'localMasjid': null,
        'localMasjids': <Object?>[],
        'selectedMasjidId': null,
        ...raw,
        if (method != null) 'calcMethod': method.stored,
        if (asrMethod != null) 'asrMethod': asrMethod.stored,
        if (location != null) 'location': location.toJson(),
      };
}

// ── Qaḍāʾ (lib/qadaStorage.ts) ───────────────────────────────────────────────

enum QadaPrayer {
  fajr('Fajr'),
  dhuhr('Dhuhr'),
  asr('Asr'),
  maghrib('Maghrib'),
  isha('Isha'),
  witr('Witr');

  const QadaPrayer(this.label);
  final String label;
}

class QadaState {
  const QadaState({
    required this.owed,
    required this.totalInitial,
    required this.totalMadeUp,
    required this.dailyTarget,
    required this.updatedAt,
    this.fasts = 0,
  });

  final Map<QadaPrayer, int> owed;

  /// Fasts owed, from missed days of Ramadan or added by hand.
  final int fasts;
  final int totalInitial;
  final int totalMadeUp;
  final int dailyTarget;
  final String updatedAt;

  int get remaining => owed.values.fold(0, (a, b) => a + b);

  static int _n(Object? v, int min, int fallback) {
    final n = v is num ? v : (v is String ? num.tryParse(v) : null);
    if (n == null || n.isNaN || n == 0) return fallback;
    return n < min ? min : n.toInt();
  }

  /// `getQadaState`.
  static QadaState fromStored(Object? v, {required DateTime now}) {
    final m = v is Map ? v : const <String, Object?>{};
    return QadaState(
      owed: {for (final p in QadaPrayer.values) p: _n(m[p.name], 0, 0)},
      totalInitial: _n(m['totalInitial'], 0, 0),
      totalMadeUp: _n(m['totalMadeUp'], 0, 0),
      dailyTarget: _n(m['dailyTarget'], 1, 5),
      updatedAt: m['updatedAt'] is String ? m['updatedAt'] as String : now.toUtc().toIso8601String(),
      fasts: _n(m['fasts'], 0, 0),
    );
  }

  /// The page's `updateCount`: minus one when a prayer is made up.
  QadaState change(QadaPrayer p, int delta) {
    final current = owed[p] ?? 0;
    return _with(
      owed: {...owed, p: (current + delta) < 0 ? 0 : current + delta},
      totalMadeUp: totalMadeUp + (delta < 0 && current > 0 ? (-delta > current ? current : -delta) : 0),
    );
  }

  QadaState withPace(int perDay) => _with(dailyTarget: perDay);

  /// One more fast owed, or one made up: never below none.
  QadaState changeFasts(int delta) => _with(fasts: fasts + delta < 0 ? 0 : fasts + delta);

  /// Everything back to nothing owed and nothing made up; the pace stays.
  QadaState reset() => _with(owed: {for (final p in QadaPrayer.values) p: 0}, totalInitial: 0, totalMadeUp: 0);

  /// The estimate from the years and months missed: the same count of each.
  QadaState estimate({required int years, required int months}) {
    final days = years * 365 + months * 30;
    if (days <= 0) return this;
    return _with(owed: {for (final p in QadaPrayer.values) p: days}, totalInitial: days * 6, totalMadeUp: 0);
  }

  QadaState _with({Map<QadaPrayer, int>? owed, int? totalInitial, int? totalMadeUp, int? dailyTarget, int? fasts}) =>
      QadaState(
        owed: owed ?? this.owed,
        totalInitial: totalInitial ?? this.totalInitial,
        totalMadeUp: totalMadeUp ?? this.totalMadeUp,
        dailyTarget: dailyTarget ?? this.dailyTarget,
        updatedAt: updatedAt,
        fasts: fasts ?? this.fasts,
      );

  /// What `saveQadaState` stores, stamped now.
  Map<String, Object?> toStored(DateTime now) => {
        for (final p in QadaPrayer.values) p.name: owed[p] ?? 0,
        'totalInitial': totalInitial,
        'totalMadeUp': totalMadeUp,
        'dailyTarget': dailyTarget,
        'fasts': fasts,
        'updatedAt': now.toUtc().toIso8601String(),
      };
}
