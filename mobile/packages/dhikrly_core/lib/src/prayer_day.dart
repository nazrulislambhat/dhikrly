// The website's lib/prayerTimes.ts on top of the adhan port: the day's times,
// the middle and last third of the night, and the current and next prayer.

import 'adhan/prayer_times.dart';
import 'civil_date.dart';

enum PrayerName { fajr, dhuhr, asr, maghrib, isha }

enum AsrMethod {
  standard('Standard'),
  hanafi('Hanafi');

  const AsrMethod(this.stored);
  final String stored;

  static AsrMethod fromStored(String? v) => v == 'Hanafi' ? hanafi : standard;
}

/// A day's prayer times, as `PrayerTimesResult` on the website. A time is null
/// where the website would hold an invalid date (no such sun angle that day).
class DayPrayerTimes {
  const DayPrayerTimes({
    required this.fajr,
    required this.sunrise,
    required this.dhuhr,
    required this.asr,
    required this.maghrib,
    required this.isha,
    required this.lastThirdOfNight,
    required this.midnight,
  });

  final DateTime? fajr;
  final DateTime? sunrise;
  final DateTime? dhuhr;
  final DateTime? asr;
  final DateTime? maghrib;
  final DateTime? isha;
  final DateTime? lastThirdOfNight;
  final DateTime? midnight;

  DateTime? of(PrayerName p) => switch (p) {
        PrayerName.fajr => fajr,
        PrayerName.dhuhr => dhuhr,
        PrayerName.asr => asr,
        PrayerName.maghrib => maghrib,
        PrayerName.isha => isha,
      };
}

/// The same wall-clock time one calendar day later, in [t]'s own zone, as
/// `date.setDate(date.getDate() + 1)` in JavaScript (23 or 25 hours across a
/// clock change).
DateTime nextDaySameTime(DateTime t) {
  if (t.isUtc) return t.add(const Duration(days: 1));
  final l = t.toLocal();
  return DateTime(l.year, l.month, l.day + 1, l.hour, l.minute, l.second, l.millisecond);
}

/// Prayer times for [date] at a place, as `calculatePrayerTimes` on the website.
/// [localZone] chooses the zone used to step to the next day: the device's (the
/// default) or UTC.
DayPrayerTimes calculatePrayerTimes({
  required double latitude,
  required double longitude,
  required CivilDate date,
  required CalcMethod method,
  required AsrMethod asrMethod,
  bool localZone = true,
}) {
  final params = CalculationParameters.forMethod(method);
  if (asrMethod == AsrMethod.hanafi) params.madhab = Madhab.hanafi;
  final t = PrayerTimes(latitude, longitude, date, params);

  DateTime? lastThird;
  DateTime? midnight;
  final maghrib = t.maghrib;
  final fajr = t.fajr;
  if (maghrib != null && fajr != null) {
    final nightEnd = nextDaySameTime(localZone ? fajr.toLocal() : fajr.toUtc());
    final duration = nightEnd.millisecondsSinceEpoch - maghrib.millisecondsSinceEpoch;
    lastThird =
        DateTime.fromMillisecondsSinceEpoch(maghrib.millisecondsSinceEpoch + _jsTrunc(duration * 2 / 3), isUtc: true);
    midnight =
        DateTime.fromMillisecondsSinceEpoch(maghrib.millisecondsSinceEpoch + _jsTrunc(duration / 2), isUtc: true);
  }

  return DayPrayerTimes(
    fajr: t.fajr,
    sunrise: t.sunrise,
    dhuhr: t.dhuhr,
    asr: t.asr,
    maghrib: t.maghrib,
    isha: t.isha,
    lastThirdOfNight: lastThird,
    midnight: midnight,
  );
}

int _jsTrunc(double v) => v < 0 ? v.ceil() : v.floor();

class CurrentAndNext {
  const CurrentAndNext(
      {required this.current, required this.next, required this.nextTime, required this.minutesUntilNext});

  final PrayerName? current;
  final PrayerName next;
  final DateTime? nextTime;
  final int minutesUntilNext;
}

bool _atOrAfter(DateTime now, DateTime? t) => t != null && !now.isBefore(t);

/// When the time for [p] runs out: Fajr at sunrise, Dhuhr at Asr, Asr at
/// Maghrib, Maghrib at Isha, and Isha at midnight (halfway from sunset to
/// the next Fajr).
DateTime? prayerEndsAt(DayPrayerTimes t, PrayerName p) => switch (p) {
      PrayerName.fajr => t.sunrise,
      PrayerName.dhuhr => t.asr,
      PrayerName.asr => t.maghrib,
      PrayerName.maghrib => t.isha,
      PrayerName.isha => t.midnight,
    };

/// The prayer whose time it is at [now] and when that time ends, or null
/// when no prayer's time is running (between sunrise and Dhuhr, or after
/// midnight before Fajr).
({PrayerName prayer, DateTime ends, int minutesLeft})? prayerInTime(DayPrayerTimes t, DateTime now) {
  for (final p in PrayerName.values) {
    final start = t.of(p);
    final end = prayerEndsAt(t, p);
    if (start == null || end == null) continue;
    if (!now.isBefore(start) && now.isBefore(end)) {
      final left = ((end.millisecondsSinceEpoch - now.millisecondsSinceEpoch) / 60000).ceil();
      return (prayer: p, ends: end, minutesLeft: left < 1 ? 1 : left);
    }
  }
  return null;
}

/// Which prayer's time it is and which comes next, as `getCurrentAndNextPrayer`.
CurrentAndNext getCurrentAndNextPrayer(DayPrayerTimes times, DateTime now, {bool localZone = true}) {
  const order = PrayerName.values;
  PrayerName? current;
  var next = PrayerName.fajr;
  DateTime? nextTime = times.fajr;

  for (var i = 0; i < order.length; i++) {
    if (_atOrAfter(now, times.of(order[i]))) {
      current = order[i];
      if (i + 1 < order.length) {
        next = order[i + 1];
        nextTime = times.of(order[i + 1]);
      } else {
        next = PrayerName.fajr;
        final f = times.fajr;
        nextTime = f == null ? null : nextDaySameTime(localZone ? f.toLocal() : f.toUtc());
      }
    }
  }

  final f = times.fajr;
  if (f != null && now.isBefore(f)) {
    next = PrayerName.fajr;
    nextTime = f;
  }

  final ms = nextTime == null ? double.nan : (nextTime.millisecondsSinceEpoch - now.millisecondsSinceEpoch) / 60000;
  // Math.max(0, Math.round(NaN)) is NaN on the website; here it is 0.
  final minutes = ms.isNaN ? 0 : (ms + 0.5).floor();
  return CurrentAndNext(current: current, next: next, nextTime: nextTime, minutesUntilNext: minutes < 0 ? 0 : minutes);
}
