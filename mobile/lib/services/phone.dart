import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// The few things only Android knows or can do. Answered by MainActivity.kt
/// (android_overlay/kotlin).
abstract final class Phone {
  static const _channel = MethodChannel('dhikrly/phone');

  static Future<T?> _ask<T>(String method, [Object? argument]) async {
    try {
      return await _channel.invokeMethod<T>(method, argument);
    } catch (e) {
      debugPrint('$method failed: $e');
      return null;
    }
  }

  /// The phone's time zone, such as Asia/Kolkata.
  static Future<String?> timeZone() => _ask<String>('timeZone');

  /// Gives the home-screen widget the next days' prayer times (JSON from
  /// dhikrly_core's widgetSchedule).
  static Future<void> updateWidget(String json) => _ask<void>('updateWidget', json);

  /// Where the app may keep its own files (downloaded updates).
  static Future<String?> filesDir() => _ask<String>('filesDir');

  /// Opens Android's installer for a downloaded update. Android checks it is
  /// signed with the same key, and asks before replacing the app.
  static Future<bool> install(String path) async => await _ask<bool>('install', path) ?? false;

  /// A short buzz: tick (a tap), click (a count or tick) or heavy (a goal).
  /// Never awaited, so a slow answer can't hold up the tap.
  static void vibrate(String kind) {
    _channel.invokeMethod<void>('vibrate', kind).catchError((Object e) => debugPrint('vibrate failed: $e'));
  }

  /// Keeps the app running while the Qur'an downloads, with a progress
  /// notification (DownloadService.kt). Called again to update the progress.
  static Future<void> downloadProgress(String title, int done, int total) =>
      _ask<void>('downloadProgress', {'title': title, 'done': done, 'total': total});

  /// Ends the download notification and lets Android pause the app again.
  static Future<void> downloadDone() => _ask<void>('downloadDone');

  /// Android's notification settings for this app.
  static Future<void> openSettings() => _ask<void>('openSettings');
}
