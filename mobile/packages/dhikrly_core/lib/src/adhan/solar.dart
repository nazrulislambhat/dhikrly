// Port of adhan-js SolarCoordinates and SolarTime.

import 'dart:math' as math;

import '../civil_date.dart';
import 'astronomical.dart';

class SolarCoordinates {
  SolarCoordinates(double julianDay) {
    final t = julianCentury(julianDay);
    final l0 = meanSolarLongitude(t);
    final lp = meanLunarLongitude(t);
    final omega = ascendingLunarNodeLongitude(t);
    final lambda = degreesToRadians(apparentSolarLongitude(t, l0));
    final theta0 = meanSiderealTime(t);
    final dPsi = nutationInLongitude(t, l0, lp, omega);
    final dEpsilon = nutationInObliquity(t, l0, lp, omega);
    final epsilon0 = meanObliquityOfTheEcliptic(t);
    final epsilonApparent = degreesToRadians(apparentObliquityOfTheEcliptic(t, epsilon0));

    declination = radiansToDegrees(math.asin(math.sin(epsilonApparent) * math.sin(lambda)));
    rightAscension = unwindAngle(
      radiansToDegrees(math.atan2(math.cos(epsilonApparent) * math.sin(lambda), math.cos(lambda))),
    );
    apparentSiderealTime = theta0 + dPsi * 3600 * math.cos(degreesToRadians(epsilon0 + dEpsilon)) / 3600;
  }

  late final double declination;
  late final double rightAscension;
  late final double apparentSiderealTime;
}

class SolarTime {
  SolarTime(CivilDate date, this.latitude, this.longitude) {
    final jd = julianDay(date.year, date.month, date.day, 0);
    solar = SolarCoordinates(jd);
    prevSolar = SolarCoordinates(jd - 1);
    nextSolar = SolarCoordinates(jd + 1);
    final m0 = approximateTransit(longitude, solar.apparentSiderealTime, solar.rightAscension);
    const solarAltitude = -50.0 / 60.0;
    approxTransit = m0;
    transit = correctedTransit(
      m0,
      longitude,
      solar.apparentSiderealTime,
      solar.rightAscension,
      prevSolar.rightAscension,
      nextSolar.rightAscension,
    );
    sunrise = hourAngle(solarAltitude, false);
    sunset = hourAngle(solarAltitude, true);
  }

  final double latitude;
  final double longitude;
  late final SolarCoordinates solar;
  late final SolarCoordinates prevSolar;
  late final SolarCoordinates nextSolar;
  late final double approxTransit;

  /// Hours after midnight UT; may be NaN when the event doesn't happen.
  late final double transit;
  late final double sunrise;
  late final double sunset;

  double hourAngle(double angle, bool afterTransit) => correctedHourAngle(
        approxTransit,
        angle,
        latitude,
        longitude,
        afterTransit,
        solar.apparentSiderealTime,
        solar.rightAscension,
        prevSolar.rightAscension,
        nextSolar.rightAscension,
        solar.declination,
        prevSolar.declination,
        nextSolar.declination,
      );

  double afternoon(double shadowLength) {
    final tangent = (latitude - solar.declination).abs();
    final inverse = shadowLength + math.tan(degreesToRadians(tangent));
    final angle = radiansToDegrees(math.atan(1.0 / inverse));
    return hourAngle(angle, true);
  }
}
