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

  /// Android's notification settings for this app.
  static Future<void> openSettings() => _ask<void>('openSettings');
}
