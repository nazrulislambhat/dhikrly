// Port of adhan-js CalculationParameters, CalculationMethod and PrayerTimes,
// for the methods and options the website uses. Like the website, high
// latitudes use the middle of the night and the polar circle is unresolved.
//
// Instants are kept as whole milliseconds since 1970, as JavaScript dates are,
// so fractions of a second are dropped in the same places and every time
// matches the website exactly.

import '../civil_date.dart';
import 'solar.dart';

enum Madhab { shafi, hanafi }

enum Rounding { nearest, up, none }

enum HighLatitudeRule { middleOfTheNight, seventhOfTheNight, twilightAngle }

/// The calculation methods offered on the website (lib/calcMethods.ts). Each
/// name is the value the website stores in salah_settings_v1.calcMethod.
enum CalcMethod {
  muslimWorldLeague('MuslimWorldLeague', 'Muslim World League'),
  karachi('Karachi', 'University of Karachi'),
  ummAlQura('UmmAlQura', 'Umm al-Qura, Makkah'),
  northAmerica('NorthAmerica', 'ISNA, North America'),
  egyptian('Egyptian', 'Egyptian Authority'),
  dubai('Dubai', 'Dubai Awqaf'),
  kuwait('Kuwait', 'Kuwait Awqaf'),
  qatar('Qatar', 'Qatar Awqaf'),
  singapore('Singapore', 'MUIS Singapore'),
  turkey('Turkey', 'Diyanet Turkey');

  const CalcMethod(this.stored, this.label);
  final String stored;
  final String label;

  /// Unknown values fall back to Karachi, as on the website.
  static CalcMethod fromStored(String? v) => values.firstWhere((m) => m.stored == v, orElse: () => CalcMethod.karachi);
}

class PrayerAdjustments {
  PrayerAdjustments({this.fajr = 0, this.sunrise = 0, this.dhuhr = 0, this.asr = 0, this.maghrib = 0, this.isha = 0});
  double fajr, sunrise, dhuhr, asr, maghrib, isha;
}

class CalculationParameters {
  CalculationParameters(this.method,
      {this.fajrAngle = 0, this.ishaAngle = 0, this.ishaInterval = 0, this.maghribAngle = 0});

  final String method;
  final double fajrAngle;
  final double ishaAngle;
  final double ishaInterval;
  final double maghribAngle;
  Madhab madhab = Madhab.shafi;
  HighLatitudeRule highLatitudeRule = HighLatitudeRule.middleOfTheNight;
  Rounding rounding = Rounding.nearest;
  final PrayerAdjustments adjustments = PrayerAdjustments();
  PrayerAdjustments methodAdjustments = PrayerAdjustments();

  ({double fajr, double isha}) nightPortions() => switch (highLatitudeRule) {
        HighLatitudeRule.middleOfTheNight => (fajr: 1 / 2, isha: 1 / 2),
        HighLatitudeRule.seventhOfTheNight => (fajr: 1 / 7, isha: 1 / 7),
        HighLatitudeRule.twilightAngle => (fajr: fajrAngle / 60, isha: ishaAngle / 60),
      };

  factory CalculationParameters.forMethod(CalcMethod m) {
    switch (m) {
      case CalcMethod.muslimWorldLeague:
        return CalculationParameters('MuslimWorldLeague', fajrAngle: 18, ishaAngle: 17)..methodAdjustments.dhuhr = 1;
      case CalcMethod.egyptian:
        return CalculationParameters('Egyptian', fajrAngle: 19.5, ishaAngle: 17.5)..methodAdjustments.dhuhr = 1;
      case CalcMethod.karachi:
        return CalculationParameters('Karachi', fajrAngle: 18, ishaAngle: 18)..methodAdjustments.dhuhr = 1;
      case CalcMethod.ummAlQura:
        return CalculationParameters('UmmAlQura', fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90);
      case CalcMethod.dubai:
        return CalculationParameters('Dubai', fajrAngle: 18.2, ishaAngle: 18.2)
          ..methodAdjustments = PrayerAdjustments(sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3);
      case CalcMethod.northAmerica:
        return CalculationParameters('NorthAmerica', fajrAngle: 15, ishaAngle: 15)..methodAdjustments.dhuhr = 1;
      case CalcMethod.kuwait:
        return CalculationParameters('Kuwait', fajrAngle: 18, ishaAngle: 17.5);
      case CalcMethod.qatar:
        return CalculationParameters('Qatar', fajrAngle: 18, ishaAngle: 0, ishaInterval: 90);
      case CalcMethod.singapore:
        return CalculationParameters('Singapore', fajrAngle: 20, ishaAngle: 18)
          ..methodAdjustments.dhuhr = 1
          ..rounding = Rounding.up;
      case CalcMethod.turkey:
        return CalculationParameters('Turkey', fajrAngle: 18, ishaAngle: 17)
          ..methodAdjustments = PrayerAdjustments(sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7);
    }
  }
}

double _shadowLength(Madhab m) => m == Madhab.hanafi ? 2 : 1;

/// JavaScript's `new Date(Date.UTC(y, m, d, h, min, s))` from a number of hours,
/// as adhan-js TimeComponents. Null when the hours are NaN (an invalid date).
int? _utcMillis(double num, CivilDate date) {
  if (num.isNaN || num.isInfinite) return null;
  final hours = num.floor();
  final minutes = ((num - hours) * 60).floor();
  final seconds = ((num - (hours + minutes / 60)) * 60 * 60).floor();
  return DateTime.utc(date.year, date.month, date.day, hours, minutes, seconds).millisecondsSinceEpoch;
}

/// `new Date(ms + seconds * 1000)`: the time value is truncated towards zero.
int? _addSeconds(int? ms, double seconds) {
  if (ms == null || seconds.isNaN) return null;
  final v = ms + seconds * 1000;
  return v < 0 ? v.ceil() : v.floor();
}

int? _addMinutes(int? ms, double minutes) => _addSeconds(ms, minutes * 60);

int? _roundedMinute(int? ms, Rounding rounding) {
  if (ms == null) return null;
  final seconds = DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).second;
  var offset = seconds >= 30 ? 60 - seconds : -1 * seconds;
  if (rounding == Rounding.up) {
    offset = 60 - seconds;
  } else if (rounding == Rounding.none) {
    offset = 0;
  }
  return _addSeconds(ms, offset.toDouble());
}

DateTime? _toDate(int? ms) => ms == null ? null : DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true);

/// The day's prayer times as instants in UTC. A time is null where the sun
/// doesn't reach the angle that day, as an invalid Date on the website.
class PrayerTimes {
  PrayerTimes._(this.date, this.fajr, this.sunrise, this.dhuhr, this.asr, this.sunset, this.maghrib, this.isha);

  factory PrayerTimes(double latitude, double longitude, CivilDate date, CalculationParameters p) {
    final solarTime = SolarTime(date, latitude, longitude);
    final dhuhrTime = _utcMillis(solarTime.transit, date);
    final sunriseTime = _utcMillis(solarTime.sunrise, date);
    final sunsetTime = _utcMillis(solarTime.sunset, date);
    final tomorrow = date.addDays(1);
    final tomorrowSolarTime = SolarTime(tomorrow, latitude, longitude);

    final asrTime = _utcMillis(solarTime.afternoon(_shadowLength(p.madhab)), date);
    final tomorrowSunrise = _utcMillis(tomorrowSolarTime.sunrise, tomorrow);
    final night = (tomorrowSunrise == null || sunsetTime == null) ? double.nan : (tomorrowSunrise - sunsetTime) / 1000;

    var fajrTime = _utcMillis(solarTime.hourAngle(-1 * p.fajrAngle, false), date);
    final safeFajr = _addSeconds(sunriseTime, -(p.nightPortions().fajr * night));
    if (fajrTime == null || (safeFajr != null && safeFajr > fajrTime)) {
      // In JavaScript, comparing with an invalid date is false, so only a valid
      // safe time replaces a valid one; an invalid Fajr is always replaced.
      fajrTime = safeFajr;
    }

    int? ishaTime;
    if (p.ishaInterval > 0) {
      ishaTime = _addMinutes(sunsetTime, p.ishaInterval);
    } else {
      ishaTime = _utcMillis(solarTime.hourAngle(-1 * p.ishaAngle, true), date);
      final safeIsha = _addSeconds(sunsetTime, p.nightPortions().isha * night);
      if (ishaTime == null || (safeIsha != null && safeIsha < ishaTime)) {
        ishaTime = safeIsha;
      }
    }

    var maghribTime = sunsetTime;
    if (p.maghribAngle != 0) {
      final angleBased = _utcMillis(solarTime.hourAngle(-1 * p.maghribAngle, true), date);
      if (sunsetTime != null &&
          angleBased != null &&
          ishaTime != null &&
          sunsetTime < angleBased &&
          ishaTime > angleBased) {
        maghribTime = angleBased;
      }
    }

    final a = p.adjustments;
    final m = p.methodAdjustments;
    return PrayerTimes._(
      date,
      _toDate(_roundedMinute(_addMinutes(fajrTime, a.fajr + m.fajr), p.rounding)),
      _toDate(_roundedMinute(_addMinutes(sunriseTime, a.sunrise + m.sunrise), p.rounding)),
      _toDate(_roundedMinute(_addMinutes(dhuhrTime, a.dhuhr + m.dhuhr), p.rounding)),
      _toDate(_roundedMinute(_addMinutes(asrTime, a.asr + m.asr), p.rounding)),
      _toDate(_roundedMinute(sunsetTime, p.rounding)),
      _toDate(_roundedMinute(_addMinutes(maghribTime, a.maghrib + m.maghrib), p.rounding)),
      _toDate(_roundedMinute(_addMinutes(ishaTime, a.isha + m.isha), p.rounding)),
    );
  }

  final CivilDate date;
  final DateTime? fajr;
  final DateTime? sunrise;
  final DateTime? dhuhr;
  final DateTime? asr;
  final DateTime? sunset;
  final DateTime? maghrib;
  final DateTime? isha;
}
