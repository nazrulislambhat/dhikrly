import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';

import '../data/app_storage.dart';

/// The profile the website keeps in its Settings (dhikrly_profile_settings_v1),
/// synced with the account: name, picture, niyyah, madhhab, Hijri adjustment,
/// daily goals and the clock format.
class Profile {
  const Profile(this.raw);

  static const key = 'dhikrly_profile_settings_v1';

  /// Told when the profile changes on this phone, so the account card and the
  /// clocks follow.
  static final changed = ValueNotifier<int>(0);

  final Map<String, Object?> raw;

  static Profile of(AppStorage storage) {
    final v = storage.read(key);
    return Profile(v is Map ? v.cast<String, Object?>() : const {});
  }

  static void save(AppStorage storage, Map<String, Object?> fields) {
    final p = of(storage).raw;
    final next = {...p, ...fields}..removeWhere((k, v) => v == null);
    storage.write(key, next);
    apply(storage);
  }

  /// Puts the clock format into effect.
  static void apply(AppStorage storage) {
    clock24h = of(storage).clockFormat == '24h';
    changed.value++;
  }

  String get displayName => (raw['displayName'] as String?)?.trim() ?? '';

  /// A photo as a data URL (uploaded) or an address (from Google).
  String? get avatarUrl =>
      raw['avatarUrl'] is String && (raw['avatarUrl'] as String).isNotEmpty ? raw['avatarUrl'] as String : null;

  /// One of the app's icons by name, used instead of a photo.
  String? get avatarIcon => raw['avatarIcon'] as String?;
  String get niyyah => (raw['niyyah'] as String?) ?? '';
  String get madhhab => (raw['madhhab'] as String?) ?? 'Standard';
  int get hijriOffset => (raw['hijriOffset'] as num?)?.toInt().clamp(-2, 2) ?? 0;
  int get dailyDhikrGoal => (raw['dailyDhikrGoal'] as num?)?.toInt() ?? 100;
  int get dailyQuranGoal => (raw['dailyQuranGoal'] as num?)?.toInt() ?? 20;
  String get clockFormat => raw['clockFormat'] == '24h' ? '24h' : '12h';
}
