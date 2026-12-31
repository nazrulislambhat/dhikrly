// The website's 99 Names, Sunnah, books, masjid finder and qibla logic in
// plain Dart: app/names, app/sunnah, app/books, app/masjids and app/qibla.
// Values are the decoded JSON the website stores, so the phone and the
// website read each other's data.

import 'today.dart' show dayKey;

const namesMemorizedKey = 'dhikrly_names_memorized_v1';
const namesFavoritesKey = 'dhikrly_names_favorites_v1';
const sunnahCompletedPrefix = 'dhikrly_sunnah_completed_';
const savedBooksKey = 'dhikrly_bookmarked_books_v1';
const favoriteMasjidsKey = 'dhikrly_favorite_masjids_v1';

// ── Flags: {"7": true} maps (names, sunnah) ──────────────────────────────────

/// The keys set to true in a stored `{key: bool}` map.
Set<String> flagsOf(Object? stored) => {
      if (stored is Map)
        for (final e in stored.entries)
          if (e.value == true) '${e.key}',
    };

/// `{...m, [k]: !m[k]}`, as the website's toggles.
Map<String, Object?> toggleFlag(Object? stored, String key) {
  final m = stored is Map ? stored.map((k, v) => MapEntry('$k', v)) : <String, Object?>{};
  return {...m, key: m[key] != true};
}

/// The Sunnah ticks for a day are kept under one key per UTC day.
String sunnahKeyFor(DateTime now) => '$sunnahCompletedPrefix${dayKey(now)}';

// ── Lists of ids (books, masjids) ────────────────────────────────────────────

List<String> idsOf(Object? stored) => stored is List ? stored.whereType<String>().toList() : <String>[];

/// Removed if there, else added at the end, as the website's toggles.
List<String> toggleId(Object? stored, String id) {
  final ids = idsOf(stored);
  return ids.contains(id) ? ids.where((x) => x != id).toList() : [...ids, id];
}

// ── Masjids (the website's /api/masjids) ─────────────────────────────────────

class Masjid {
  const Masjid({
    required this.id,
    required this.name,
    required this.nameAr,
    required this.address,
    required this.lat,
    required this.lng,
    required this.distanceKm,
    this.routeDistanceKm,
    this.routeWalkMinutes,
    this.distanceSource,
    required this.bearing,
    required this.cardinal,
    required this.facilities,
  });

  final String id;
  final String name;
  final String? nameAr;
  final String address;
  final double lat;
  final double lng;
  final double distanceKm;
  final double? routeDistanceKm;
  final int? routeWalkMinutes;
  final String? distanceSource;
  final int bearing;
  final String cardinal;
  final List<String> facilities;

  /// True when the server enriched this masjid with an actual walking route distance.
  bool get isRouted => distanceSource == 'route' && routeDistanceKm != null;

  /// Best available distance in km: walking route when known, else straight-line.
  double get displayDistanceKm => isRouted ? routeDistanceKm! : distanceKm;

  /// Walking duration from the routing API, or at 4.5 km/h straight-line estimate.
  int get walkMinutes =>
      isRouted && routeWalkMinutes != null ? routeWalkMinutes! : (distanceKm / 4.5 * 60 + 0.5).floor();

  /// "1.2 km walk" when routed, else "1.2 km straight line".
  String get distanceText {
    final d = displayDistanceKm;
    final numText = d < 1 ? '${(d * 1000).round()} m' : d.toStringAsFixed(1);
    final unit = d < 1 ? '' : ' km';
    return '$numText$unit ${isRouted ? 'walk' : 'straight line'}';
  }

  /// Walking directions in Google Maps, from [fromLat],[fromLng] when known.
  Uri directions({double? fromLat, double? fromLng}) => Uri.parse(
        'https://www.google.com/maps/dir/?api=1'
        '${fromLat != null && fromLng != null ? '&origin=$fromLat,$fromLng' : ''}'
        '&destination=$lat,$lng&travelmode=walking',
      );
}

class PendingMasjid {
  const PendingMasjid({
    required this.id,
    required this.name,
    this.nameAr,
    required this.address,
    required this.lat,
    required this.lng,
    required this.distanceKm,
    required this.confirmations,
    required this.rejections,
    required this.neededConfirmations,
  });

  final String id;
  final String name;
  final String? nameAr;
  final String address;
  final double lat;
  final double lng;
  final double distanceKm;
  final int confirmations;
  final int rejections;
  final int neededConfirmations;

  String get distanceText =>
      distanceKm < 1 ? '${(distanceKm * 1000).round()} m' : '${distanceKm.toStringAsFixed(1)} km';
}

class MasjidSearch {
  const MasjidSearch({
    required this.masjids,
    required this.radiusKm,
    this.pendingMasjids = const [],
  });

  final List<Masjid> masjids;
  final num? radiusKm;
  final List<PendingMasjid> pendingMasjids;
}

/// The answer from `/api/masjids?lat=&lng=&min=30`, nearest first. Null when
/// it isn't the expected shape.
MasjidSearch? masjidsFromApi(Object? body) {
  if (body is! Map || body['masjids'] is! List) return null;
  double? n(Object? v) => v is num ? v.toDouble() : null;
  final out = <Masjid>[];
  for (final m in body['masjids'] as List) {
    if (m is! Map) continue;
    final lat = n(m['lat']), lng = n(m['lng']);
    if (m['id'] is! String || lat == null || lng == null) continue;
    out.add(Masjid(
      id: m['id'] as String,
      name: m['name'] is String ? m['name'] as String : 'Masjid',
      nameAr: m['nameAr'] is String && (m['nameAr'] as String).isNotEmpty ? m['nameAr'] as String : null,
      address: m['address'] is String ? m['address'] as String : '',
      lat: lat,
      lng: lng,
      distanceKm: n(m['distance']) ?? 0,
      routeDistanceKm: n(m['routeDistance']),
      routeWalkMinutes: n(m['walkMinutes'])?.round(),
      distanceSource: m['distanceSource'] is String ? m['distanceSource'] as String : null,
      bearing: (n(m['bearing']) ?? 0).round(),
      cardinal: m['cardinal'] is String ? m['cardinal'] as String : '',
      facilities: m['facilities'] is List ? (m['facilities'] as List).whereType<String>().toList() : const [],
    ));
  }
  final pending = <PendingMasjid>[];
  if (body['pendingMasjids'] is List) {
    for (final p in body['pendingMasjids'] as List) {
      if (p is! Map) continue;
      final lat = n(p['lat']), lng = n(p['lng']);
      if (p['id'] is! String || p['name'] is! String || lat == null || lng == null) continue;
      pending.add(PendingMasjid(
        id: p['id'] as String,
        name: p['name'] as String,
        nameAr: p['nameAr'] is String && (p['nameAr'] as String).isNotEmpty ? p['nameAr'] as String : null,
        address: p['address'] is String ? p['address'] as String : '',
        lat: lat,
        lng: lng,
        distanceKm: n(p['distance']) ?? 0,
        confirmations: (n(p['confirmations']) ?? 1).round(),
        rejections: (n(p['rejections']) ?? 0).round(),
        neededConfirmations: (n(p['neededConfirmations']) ?? 2).round(),
      ));
    }
  }
  return MasjidSearch(
    masjids: out,
    radiusKm: body['radiusKm'] is num ? body['radiusKm'] as num : null,
    pendingMasjids: pending,
  );
}

// ── Qibla (app/qibla) ────────────────────────────────────────────────────────

/// Which way to turn from the phone's [heading] to the qibla [bearing], or
/// null with no compass. Within 2 degrees counts as facing it.
String qiblaInstruction(double bearing, double? heading) {
  if (heading == null) return 'Face ${(bearing + 0.5).floor()}° from north.';
  final signed = ((bearing - heading + 540) % 360) - 180;
  final turn = (signed.abs() + 0.5).floor();
  if (turn <= 2) return 'You are facing the qibla.';
  return 'Turn $turn° ${signed < 0 ? 'left' : 'right'}.';
}
