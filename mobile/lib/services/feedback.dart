import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Haptics and the touch click, both off until the person turns them on in
/// More. Kept on this phone only. Every tap the app answers goes through here,
/// so the two settings cover the whole app.
abstract final class AppFeedback {
  static const _hapticsKey = 'dhikrly_app_haptics_v1';
  static const _soundKey = 'dhikrly_app_touch_sound_v1';
  static SharedPreferences? _prefs;

  static void attach(SharedPreferences prefs) => _prefs = prefs;

  static bool get haptics => _prefs?.getBool(_hapticsKey) ?? false;
  static bool get sound => _prefs?.getBool(_soundKey) ?? false;

  static Future<void> setHaptics(bool on) async {
    await _prefs?.setBool(_hapticsKey, on);
    if (on) await HapticFeedback.selectionClick();
  }

  static Future<void> setSound(bool on) async {
    await _prefs?.setBool(_soundKey, on);
    if (on) await SystemSound.play(SystemSoundType.click);
  }

  /// A button, chip, row or tile was tapped.
  static void tap() {
    if (haptics) HapticFeedback.selectionClick();
    if (sound) SystemSound.play(SystemSoundType.click);
  }

  /// A count, a tick, a prayer marked.
  static void light() {
    if (haptics) HapticFeedback.lightImpact();
    if (sound) SystemSound.play(SystemSoundType.click);
  }

  /// A goal reached, a round finished.
  static void medium() {
    if (haptics) HapticFeedback.mediumImpact();
  }

  static void heavy() {
    if (haptics) HapticFeedback.heavyImpact();
  }
}
