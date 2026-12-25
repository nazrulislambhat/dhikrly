// A line-for-line port of adhan-js 4.4.3 (MIT, Batoul Apps), the library the
// website uses, so the app's prayer times are the website's to the minute.
// Equations are from Jean Meeus, Astronomical Algorithms.

import 'dart:math' as math;

double degreesToRadians(double degrees) => degrees * math.pi / 180.0;
double radiansToDegrees(double radians) => radians * 180.0 / math.pi;

/// JavaScript's Math.round: halves round towards +infinity.
double jsRound(double x) => (x + 0.5).floorToDouble();

double normalizeToScale(double num, double max) => num - max * (num / max).floorToDouble();
double unwindAngle(double angle) => normalizeToScale(angle, 360.0);

double quadrantShiftAngle(double angle) {
  if (angle >= -180 && angle <= 180) return angle;
  return angle - 360 * jsRound(angle / 360);
}

double _pow(double x, int n) => math.pow(x, n).toDouble();

/// Truncation towards zero, as JavaScript's Math.trunc.
double _trunc(double x) => x < 0 ? x.ceilToDouble() : x.floorToDouble();

double meanSolarLongitude(double t) => unwindAngle(280.4664567 + 36000.76983 * t + 0.0003032 * _pow(t, 2));

double meanLunarLongitude(double t) => unwindAngle(218.3165 + 481267.8813 * t);

double ascendingLunarNodeLongitude(double t) =>
    unwindAngle(125.04452 - 1934.136261 * t + 0.0020708 * _pow(t, 2) + _pow(t, 3) / 450000);

double meanSolarAnomaly(double t) => unwindAngle(357.52911 + 35999.05029 * t - 0.0001537 * _pow(t, 2));

double solarEquationOfTheCenter(double t, double meanAnomaly) {
  final m = degreesToRadians(meanAnomaly);
  final term1 = (1.914602 - 0.004817 * t - 0.000014 * _pow(t, 2)) * math.sin(m);
  final term2 = (0.019993 - 0.000101 * t) * math.sin(2 * m);
  final term3 = 0.000289 * math.sin(3 * m);
  return term1 + term2 + term3;
}

double apparentSolarLongitude(double t, double meanLongitude) {
  final longitude = meanLongitude + solarEquationOfTheCenter(t, meanSolarAnomaly(t));
  final omega = 125.04 - 1934.136 * t;
  final lambda = longitude - 0.00569 - 0.00478 * math.sin(degreesToRadians(omega));
  return unwindAngle(lambda);
}

double meanObliquityOfTheEcliptic(double t) =>
    23.439291 - 0.013004167 * t - 0.0000001639 * _pow(t, 2) + 0.0000005036 * _pow(t, 3);

double apparentObliquityOfTheEcliptic(double t, double meanObliquity) {
  final o = 125.04 - 1934.136 * t;
  return meanObliquity + 0.00256 * math.cos(degreesToRadians(o));
}

double meanSiderealTime(double t) {
  final jd = t * 36525 + 2451545.0;
  final theta = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * _pow(t, 2) - _pow(t, 3) / 38710000;
  return unwindAngle(theta);
}

double nutationInLongitude(double t, double l0, double lp, double omega) {
  final term1 = -17.2 / 3600 * math.sin(degreesToRadians(omega));
  final term2 = 1.32 / 3600 * math.sin(2 * degreesToRadians(l0));
  final term3 = 0.23 / 3600 * math.sin(2 * degreesToRadians(lp));
  final term4 = 0.21 / 3600 * math.sin(2 * degreesToRadians(omega));
  return term1 - term2 - term3 + term4;
}

double nutationInObliquity(double t, double l0, double lp, double omega) {
  final term1 = 9.2 / 3600 * math.cos(degreesToRadians(omega));
  final term2 = 0.57 / 3600 * math.cos(2 * degreesToRadians(l0));
  final term3 = 0.1 / 3600 * math.cos(2 * degreesToRadians(lp));
  final term4 = 0.09 / 3600 * math.cos(2 * degreesToRadians(omega));
  return term1 + term2 + term3 - term4;
}

double altitudeOfCelestialBody(double phi, double delta, double h) {
  final term1 = math.sin(degreesToRadians(phi)) * math.sin(degreesToRadians(delta));
  final term2 = math.cos(degreesToRadians(phi)) * math.cos(degreesToRadians(delta)) * math.cos(degreesToRadians(h));
  return radiansToDegrees(math.asin(term1 + term2));
}

double approximateTransit(double longitude, double siderealTime, double rightAscension) {
  final lw = longitude * -1;
  return normalizeToScale((rightAscension + lw - siderealTime) / 360, 1);
}

double correctedTransit(double m0, double longitude, double theta0, double a2, double a1, double a3) {
  final lw = longitude * -1;
  final theta = unwindAngle(theta0 + 360.985647 * m0);
  final a = unwindAngle(interpolateAngles(a2, a1, a3, m0));
  final h = quadrantShiftAngle(theta - lw - a);
  final dm = h / -360;
  return (m0 + dm) * 24;
}

double correctedHourAngle(
  double m0,
  double h0,
  double latitude,
  double longitude,
  bool afterTransit,
  double theta0,
  double a2,
  double a1,
  double a3,
  double d2,
  double d1,
  double d3,
) {
  final lw = longitude * -1;
  final term1 = math.sin(degreesToRadians(h0)) - math.sin(degreesToRadians(latitude)) * math.sin(degreesToRadians(d2));
  final term2 = math.cos(degreesToRadians(latitude)) * math.cos(degreesToRadians(d2));
  // acos of a value outside [-1, 1] is NaN, as in JavaScript: the sun never
  // reaches that angle on this day (midnight sun or polar night).
  final hh0 = radiansToDegrees(math.acos(term1 / term2));
  final m = afterTransit ? m0 + hh0 / 360 : m0 - hh0 / 360;
  final theta = unwindAngle(theta0 + 360.985647 * m);
  final a = unwindAngle(interpolateAngles(a2, a1, a3, m));
  final delta = interpolate(d2, d1, d3, m);
  final h = theta - lw - a;
  final alt = altitudeOfCelestialBody(latitude, delta, h);
  final term3 = alt - h0;
  final term4 =
      360 * math.cos(degreesToRadians(delta)) * math.cos(degreesToRadians(latitude)) * math.sin(degreesToRadians(h));
  final dm = term3 / term4;
  return (m + dm) * 24;
}

double interpolate(double y2, double y1, double y3, double n) {
  final a = y2 - y1;
  final b = y3 - y2;
  final c = b - a;
  return y2 + n / 2 * (a + b + n * c);
}

double interpolateAngles(double y2, double y1, double y3, double n) {
  final a = unwindAngle(y2 - y1);
  final b = unwindAngle(y3 - y2);
  final c = b - a;
  return y2 + n / 2 * (a + b + n * c);
}

double julianDay(int year, int month, int day, [double hours = 0]) {
  final y = _trunc((month > 2 ? year : year - 1).toDouble());
  final m = _trunc((month > 2 ? month : month + 12).toDouble());
  final d = day + hours / 24;
  final a = _trunc(y / 100);
  final b = _trunc(2 - a + _trunc(a / 4));
  final i0 = _trunc(365.25 * (y + 4716));
  final i1 = _trunc(30.6001 * (m + 1));
  return i0 + i1 + d + b - 1524.5;
}

double julianCentury(double jd) => (jd - 2451545.0) / 36525;

bool isLeapYear(int year) {
  if (year % 4 != 0) return false;
  if (year % 100 == 0 && year % 400 != 0) return false;
  return true;
}
