import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;

import 'phone.dart';

/// Why "Use my location" didn't work, in words for the person.
class PlaceError implements Exception {
  const PlaceError(this.message);
  final String message;
  @override
  String toString() => message;
}

/// "Use my location", as the website's LocationSetup: the phone's position,
/// named with BigDataCloud and then OpenStreetMap, in the phone's time zone.
Future<SalahLocation> locateMe() async {
  if (!await Geolocator.isLocationServiceEnabled()) {
    throw const PlaceError('Location is off on this phone. Turn it on, or pick your city.');
  }
  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
  if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
    throw const PlaceError('Location permission was denied. Allow it in Android settings, or pick your city.');
  }
  final Position pos;
  try {
    pos = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.low, timeLimit: Duration(seconds: 20)),
    );
  } on Exception {
    throw const PlaceError('Finding your location took too long. Try again, or pick your city.');
  }
  final tz = await Phone.timeZone() ?? '';
  final (city, country) = await _name(pos.latitude, pos.longitude);
  return SalahLocation(lat: pos.latitude, lng: pos.longitude, city: city, country: country, timezone: tz);
}

Future<(String, String)> _name(double lat, double lng) async {
  Future<Map<String, Object?>?> get(Uri url) async {
    final res = await http.get(url, headers: {'Accept': 'application/json'}).timeout(const Duration(seconds: 8));
    return res.statusCode == 200 ? jsonDecode(res.body) as Map<String, Object?> : null;
  }

  String? first(List<Object?> v) => v.whereType<String>().where((s) => s.isNotEmpty).firstOrNull;

  try {
    final d = await get(
      Uri.parse(
        'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=$lat&longitude=$lng&localityLanguage=en',
      ),
    );
    if (d != null) {
      return (
        first([d['city'], d['locality'], d['principalSubdivision']]) ?? 'My Location',
        first([d['countryName']]) ?? '',
      );
    }
  } catch (_) {
    try {
      final d = await get(Uri.parse('https://nominatim.openstreetmap.org/reverse?lat=$lat&lon=$lng&format=json'));
      final a = d?['address'];
      if (a is Map) {
        return (first([a['city'], a['town'], a['village'], a['suburb']]) ?? 'My Location', first([a['country']]) ?? '');
      }
    } catch (_) {}
  }
  return ('My Location', '');
}

/// Places matching [query], as the website's city search: OpenStreetMap's
/// Nominatim, five results, in the phone's time zone.
Future<List<SalahLocation>> searchPlaces(String query) async {
  final q = query.trim();
  if (q.isEmpty) return const [];
  final url = Uri.parse(
    'https://nominatim.openstreetmap.org/search?format=json&q=${Uri.encodeQueryComponent(q)}&limit=5&addressdetails=1',
  );
  final res = await http
      .get(url, headers: {'Accept': 'application/json', 'User-Agent': 'DhikrlyApp/2.3'})
      .timeout(const Duration(seconds: 10));
  if (res.statusCode != 200) throw const PlaceError('Couldn’t search places just now. Try again.');
  final tz = await Phone.timeZone() ?? '';
  final out = <SalahLocation>[];
  for (final item in jsonDecode(res.body) as List) {
    if (item is! Map) continue;
    final lat = double.tryParse('${item['lat']}'), lng = double.tryParse('${item['lon']}');
    if (lat == null || lng == null) continue;
    final a = item['address'] is Map ? item['address'] as Map : const {};
    final display = item['display_name'] is String ? (item['display_name'] as String).split(',').first : null;
    String? str(Object? v) => v is String && v.isNotEmpty ? v : null;
    out.add(SalahLocation(
      lat: lat,
      lng: lng,
      city: str(a['city']) ?? str(a['town']) ?? str(a['suburb']) ?? str(display) ?? 'City',
      country: str(a['country']) ?? '',
      timezone: tz,
    ));
  }
  return out;
}

/// The phone's position without naming it, for the masjid finder's exact
/// distances. Doesn't change the saved city.
Future<({double lat, double lng})> exactPosition() async {
  if (!await Geolocator.isLocationServiceEnabled()) {
    throw const PlaceError('Location is off on this phone. Showing masjids near your city.');
  }
  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
  if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
    throw const PlaceError('Location access not granted. Showing masjids near your city.');
  }
  try {
    final p = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 12)),
    );
    return (lat: p.latitude, lng: p.longitude);
  } on Exception {
    throw const PlaceError('Location request timed out. Showing masjids near your city.');
  }
}
