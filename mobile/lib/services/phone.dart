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

  /// The tasbīḥ widget's count and dhikr (dhikrly_core tasbihWidgetState).
  static Future<void> updateTasbihWidget(String json) => _ask<void>('updateTasbihWidget', json);

  /// The background refresh is done, so its engine can close.
  static Future<void> refreshDone() => _ask<void>('refreshDone');

  /// Taps on the tasbīḥ widget since last asked, now taken.
  static Future<int> takeTasbihTaps() async => await _ask<int>('takeTasbihTaps') ?? 0;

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
  /// [by] names who is downloading, so the Qur'an and an update can share
  /// the one notification; [text] replaces the "done of total verses" line.
  static Future<void> downloadProgress(String title, int done, int total, {String? text, String by = 'quran'}) {
    _downloading.add(by);
    return _ask<void>('downloadProgress', {'title': title, 'done': done, 'total': total, 'text': text});
  }

  /// Ends the download notification and lets Android pause the app again.
  /// Only once nobody else is downloading. [finished] leaves a note behind,
  /// such as an update ready to install.
  static Future<void> downloadDone({String by = 'quran', String? finished}) async {
    _downloading.remove(by);
    if (_downloading.isEmpty) await _ask<void>('downloadDone', finished);
  }

  static final _downloading = <String>{};

  /// Takes away the note [downloadDone] left.
  static Future<void> downloadNoteClear() => _ask<void>('downloadNoteClear');

  /// Hands Android the week's adhāns (AdhanAlarms.kt): a JSON list of
  /// {id, at (ms), title, body, path}. An empty list cancels them.
  static Future<void> adhanSchedule(String json) => _ask<void>('adhanSchedule', json);

  /// Plays an adhān now, as at prayer time, with its Stop notification.
  static Future<void> adhanPlay({required String title, required String body, required String path}) =>
      _ask<void>('adhanPlay', {'title': title, 'body': body, 'path': path});

  static Future<void> adhanStop() => _ask<void>('adhanStop');

  /// Whether Android may hold the adhān back: battery saving for Dhikrly,
  /// exact alarms, who made the phone, and the alarm volume.
  static Future<Map<Object?, Object?>?> adhanStatus() => _ask<Map<Object?, Object?>>('adhanStatus');

  static Future<void> openBatterySettings() => _ask<void>('openBatterySettings');

  static Future<void> openExactAlarmSettings() => _ask<void>('openExactAlarmSettings');

  /// Android's notification settings for this app.
  static Future<void> openSettings() => _ask<void>('openSettings');

  /// Android's share sheet with [text].
  static Future<void> shareText(String text) => _ask<void>('shareText', text);
}
