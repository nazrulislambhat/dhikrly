import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/app_storage.dart';
import 'phone.dart';

/// Haptics and the touch click, both off until the person turns them on in
/// More. Every tap the app answers goes through here, so the two settings
/// cover the whole app.
///
/// They live in the profile the website keeps (dhikrly_profile_settings_v1,
/// `hapticEnabled` and `touchSound`), which syncs with the account, so turning
/// haptics on here turns them on on the website and on other phones.
abstract final class AppFeedback {
  static const profileKey = 'dhikrly_profile_settings_v1';
  static const _hapticsKey = 'dhikrly_app_haptics_v1';
  static const _soundKey = 'dhikrly_app_touch_sound_v1';
  static SharedPreferences? _prefs;
  static AppStorage? _storage;

  static void attach(SharedPreferences prefs) => _prefs = prefs;

  /// Moves the settings into the synced profile. Before 1.7.4 they were kept
  /// on the phone only; those choices carry over unless the profile has its own.
  static void useStorage(AppStorage storage) {
    _storage = storage;
    final p = _profile();
    final fields = <String, Object?>{
      if (!p.containsKey('hapticEnabled') && _prefs?.getBool(_hapticsKey) != null)
        'hapticEnabled': _prefs!.getBool(_hapticsKey),
      if (!p.containsKey('touchSound') && _prefs?.getBool(_soundKey) != null) 'touchSound': _prefs!.getBool(_soundKey),
    };
    if (fields.isNotEmpty) storage.write(profileKey, {...p, ...fields});
  }

  static Map<String, Object?> _profile() {
    final v = _storage?.read(profileKey);
    return v is Map ? v.cast<String, Object?>() : <String, Object?>{};
  }

  static bool _flag(String field, String localKey) {
    if (_storage != null) {
      final v = _profile()[field];
      if (v is bool) return v;
    }
    return _prefs?.getBool(localKey) ?? false;
  }

  static bool get haptics => _flag('hapticEnabled', _hapticsKey);
  static bool get sound => _flag('touchSound', _soundKey);

  static Future<void> _set(String field, String localKey, bool on) async {
    await _prefs?.setBool(localKey, on);
    final s = _storage;
    if (s != null) s.write(profileKey, {..._profile(), field: on});
  }

  static Future<void> setHaptics(bool on) async {
    await _set('hapticEnabled', _hapticsKey, on);
    if (on) Phone.vibrate('click');
  }

  static Future<void> setSound(bool on) async {
    await _set('touchSound', _soundKey, on);
    if (on) await SystemSound.play(SystemSoundType.click);
  }

  /// A button, chip, row or tile was tapped.
  static void tap() {
    if (haptics) Phone.vibrate('tick');
    if (sound) SystemSound.play(SystemSoundType.click);
  }

  /// A count, a tick, a prayer marked.
  static void light() {
    if (haptics) Phone.vibrate('click');
    if (sound) SystemSound.play(SystemSoundType.click);
  }

  /// A goal reached, a round finished.
  static void medium() {
    if (haptics) Phone.vibrate('heavy');
  }

  static void heavy() {
    if (haptics) Phone.vibrate('heavy');
  }
}
