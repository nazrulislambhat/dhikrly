import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/config.dart';

/// Keeps the last few errors on the phone, so "Report a problem" in More can
/// send them. Nothing leaves the phone unless the person sends it.
abstract final class Problems {
  static const _key = 'dhikrly_problems_v1';
  static SharedPreferences? _prefs;

  static void attach(SharedPreferences prefs) => _prefs = prefs;

  static void record(Object error, StackTrace? stack) {
    debugPrint('Problem: $error\n$stack');
    final prefs = _prefs;
    if (prefs == null) return;
    final when = DateTime.now().toUtc().toIso8601String();
    final lines = (stack?.toString() ?? '').split('\n').take(12).join('\n');
    final list = [...prefs.getStringList(_key) ?? const <String>[], '$when $error\n$lines'];
    prefs.setStringList(_key, list.length > 10 ? list.sublist(list.length - 10) : list);
  }

  static List<String> get recent => _prefs?.getStringList(_key) ?? const [];

  /// Opens an email to Dhikrly with the version and the recent errors.
  static Future<void> report() async {
    final body = StringBuffer()
      ..writeln('What happened:')
      ..writeln()
      ..writeln()
      ..writeln('---')
      ..writeln('Dhikrly for Android ${Config.version} (build ${Config.build})');
    for (final p in recent.reversed.take(5)) {
      body
        ..writeln()
        ..writeln(p);
    }
    final uri = Uri(
      scheme: 'mailto',
      path: 'nazrul@dhikrly.com',
      query:
          'subject=${Uri.encodeComponent('Dhikrly for Android: a problem')}&body=${Uri.encodeComponent(body.toString())}',
    );
    await launchUrl(uri);
  }
}
