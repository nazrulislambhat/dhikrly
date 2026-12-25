import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'tokens.dart';

/// Light, dark or match device, as on the web ('glaze', 'night', 'system').
enum AppearanceMode {
  light('glaze'),
  dark('night'),
  system('system');

  const AppearanceMode(this.stored);

  /// The value stored under `themeMode`, shared with the web.
  final String stored;

  static AppearanceMode fromStored(Object? v, {bool? legacyDark}) {
    for (final m in values) {
      if (m.stored == v) return m;
    }
    return legacyDark == true ? dark : light;
  }
}

/// Keys and shapes shared with the web app (lib/appearance.ts, lib/accent.ts).
/// The change log syncs `themeMode` inside [settingsKey] and the plain string in
/// [accentKey]; `dark` stays on each device.
const String settingsKey = 'duas_settings_v3';
const String accentKey = 'dhikrly_accent_v1';

bool isAccentId(Object? v) => dhikrlyAccents.any((a) => a.id == v);

/// The person's appearance: mode and accent, saved on the device in the same
/// form as the web so the account's devices can share them.
class AppearanceController extends ChangeNotifier {
  AppearanceController(this._prefs) {
    _read();
  }

  final SharedPreferences _prefs;

  AppearanceMode _mode = AppearanceMode.light;
  String _accentId = defaultAccentId;

  AppearanceMode get mode => _mode;
  String get accentId => _accentId;
  DhikrlyAccent get accent => dhikrlyAccents.firstWhere((a) => a.id == _accentId);

  /// Whether to draw dark now, given the device's own brightness for "system".
  bool isDark(Brightness platform) => switch (_mode) {
        AppearanceMode.light => false,
        AppearanceMode.dark => true,
        AppearanceMode.system => platform == Brightness.dark,
      };

  Map<String, Object?> _settings() {
    final raw = _prefs.getString(settingsKey);
    if (raw == null) return {};
    try {
      final v = jsonDecode(raw);
      return v is Map<String, Object?> ? v : {};
    } on FormatException {
      return {};
    }
  }

  void _read() {
    final s = _settings();
    final dark = s['dark'];
    _mode = AppearanceMode.fromStored(s['themeMode'], legacyDark: dark is bool ? dark : null);
    final saved = _prefs.getString(accentKey);
    // Green was retired when emerald became the default, as on the web.
    _accentId = saved != 'green' && isAccentId(saved) ? saved! : defaultAccentId;
  }

  /// Read again after another device changed the values.
  void reload() {
    final before = (_mode, _accentId);
    _read();
    if (before != (_mode, _accentId)) notifyListeners();
  }

  Future<void> setMode(AppearanceMode mode) async {
    final platform = SchedulerBinding.instance.platformDispatcher.platformBrightness;
    _mode = mode;
    notifyListeners();
    final s = _settings()
      ..['themeMode'] = mode.stored
      ..['dark'] = isDark(platform);
    await _prefs.setString(settingsKey, jsonEncode(s));
  }

  Future<void> setAccent(String id) async {
    if (!isAccentId(id)) return;
    _accentId = id;
    notifyListeners();
    await _prefs.setString(accentKey, id);
  }
}
