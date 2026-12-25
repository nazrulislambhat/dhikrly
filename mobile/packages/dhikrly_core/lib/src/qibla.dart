// The website's lib/qibla.ts: bearing and distance to the Kaaba.

import 'dart:math' as math;

const double kaabaLat = 21.422487;
const double kaabaLng = 39.826206;

double _rad(double d) => d * math.pi / 180;

double _jsRound(double x) => (x + 0.5).floorToDouble();

/// Great-circle initial bearing to the Kaaba, 0 to 360 degrees, to 0.1.
double calculateQiblaBearing(double lat, double lng) {
  final phi1 = _rad(lat);
  final phi2 = _rad(kaabaLat);
  final dLambda = _rad(kaabaLng - lng);
  final y = math.sin(dLambda);
  final x = math.cos(phi1) * math.tan(phi2) - math.sin(phi1) * math.cos(dLambda);
  var q = math.atan2(y, x) * 180 / math.pi;
  q = (q + 360) % 360;
  return _jsRound(q * 10) / 10;
}

/// Distance to the Kaaba, rounded to whole kilometres and miles.
({int km, int miles}) calculateDistanceToKaaba(double lat, double lng) {
  const r = 6371.0;
  final dLat = _rad(kaabaLat - lat);
  final dLng = _rad(kaabaLng - lng);
  final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
      math.cos(_rad(lat)) * math.cos(_rad(kaabaLat)) * math.sin(dLng / 2) * math.sin(dLng / 2);
  final c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
  final km = _jsRound(r * c).toInt();
  return (km: km, miles: _jsRound(km * 0.621371).toInt());
}

const _directions = [
  ('N', 'شمال'),
  ('NNE', 'شمال شرقي'),
  ('NE', 'شمال شرق'),
  ('ENE', 'شرق شمالي'),
  ('E', 'شرق'),
  ('ESE', 'شرق جنوبي'),
  ('SE', 'جنوب شرق'),
  ('SSE', 'جنوب شرقي'),
  ('S', 'جنوب'),
  ('SSW', 'جنوب غربي'),
  ('SW', 'جنوب غرب'),
  ('WSW', 'غرب جنوبي'),
  ('W', 'غرب'),
  ('WNW', 'غرب شمالي'),
  ('NW', 'شمال غرب'),
  ('NNW', 'شمال غربي'),
];

({String en, String ar}) getCompassDirection(double deg) {
  final d = _directions[_jsRound(deg / 22.5).toInt() % 16];
  return (en: d.$1, ar: d.$2);
}
