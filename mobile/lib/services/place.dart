import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import 'phone.dart';

/// Why "Use my location" didn't work, in words for the person.
class PlaceError implements Exception {
  const PlaceError(this.message);
  final String message;
  @override
  String toString() => message;
}

/// The phone's position, quickly: Android's last known fix when it is recent,
/// otherwise a fresh one within ten seconds, falling back to the last fix.
/// (Low-power accuracy can wait minutes for another app to ask, so it isn't
/// used.)
Future<Position> _position({required String whenOff, required String whenDenied}) async {
  LocationPermission permission;
  try {
    if (!await Geolocator.isLocationServiceEnabled()) throw PlaceError(whenOff);
    permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
  } on PlaceError {
    rethrow;
  } catch (_) {
    throw PlaceError(whenDenied);
  }
  if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
    throw PlaceError(whenDenied);
  }
  Position? last;
  try {
    last = await Geolocator.getLastKnownPosition();
  } catch (_) {}
  if (last != null && DateTime.now().difference(last.timestamp) < const Duration(minutes: 30)) return last;
  try {
    return await Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(accuracy: LocationAccuracy.high, timeLimit: const Duration(seconds: 10)),
    );
  } catch (_) {
    if (last != null) return last;
    throw const PlaceError('Finding your location took too long. Try again by a window, or search for your city.');
  }
}

/// "Use my location", as the website's LocationSetup: the phone's position,
/// named with BigDataCloud and then OpenStreetMap, in the phone's time zone.
Future<SalahLocation> locateMe() async {
  final pos = await _position(
    whenOff: 'Location is off on this phone. Turn it on, or search for your city.',
    whenDenied: 'Location permission was denied. Allow it in Android settings, or search for your city.',
  );
  final tz = await Phone.timeZone() ?? '';
  final (city, country) = await _name(pos.latitude, pos.longitude);
  return SalahLocation(lat: pos.latitude, lng: pos.longitude, city: city, country: country, timezone: tz);
}

/// The name of the place at [lat], [lng] ("Bengaluru, India"), or null when
/// neither naming service answers.
Future<String?> nameOf(double lat, double lng) async {
  final (city, country) = await _name(lat, lng);
  if (city == 'My Location') return null;
  return [city, country].where((s) => s.isNotEmpty).join(', ');
}

Future<(String, String)> _name(double lat, double lng) async {
  Future<Map<String, Object?>?> get(Uri url) async {
    try {
      final res = await http
          .get(url, headers: {'Accept': 'application/json', 'User-Agent': 'DhikrlyApp/${Config.version}'})
          .timeout(const Duration(seconds: 5));
      if (res.statusCode != 200) return null;
      final body = jsonDecode(res.body);
      return body is Map ? body.cast<String, Object?>() : null;
    } catch (_) {
      return null;
    }
  }

  String? first(List<Object?> v) => v.whereType<String>().where((s) => s.isNotEmpty).firstOrNull;

  final d = await get(
    Uri.parse(
      'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=$lat&longitude=$lng&localityLanguage=en',
    ),
  );
  final city = d == null ? null : first([d['city'], d['locality'], d['principalSubdivision']]);
  if (city != null) return (city, first([d!['countryName']]) ?? '');

  final o = await get(Uri.parse('https://nominatim.openstreetmap.org/reverse?lat=$lat&lon=$lng&format=json&zoom=12'));
  final a = o?['address'];
  if (a is Map) {
    final c = first([a['city'], a['town'], a['village'], a['suburb'], a['county'], a['state']]);
    if (c != null) return (c, first([a['country']]) ?? '');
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
    out.add(
      SalahLocation(
        lat: lat,
        lng: lng,
        city: str(a['city']) ?? str(a['town']) ?? str(a['suburb']) ?? str(display) ?? 'City',
        country: str(a['country']) ?? '',
        timezone: tz,
      ),
    );
  }
  return out;
}

/// The phone's position without naming it, for the masjid finder's exact
/// distances. Doesn't change the saved city.
Future<({double lat, double lng})> exactPosition() async {
  final p = await _position(
    whenOff: 'Location is off on this phone. Showing masjids near your city.',
    whenDenied: 'Location access not granted. Showing masjids near your city.',
  );
  return (lat: p.latitude, lng: p.longitude);
}
