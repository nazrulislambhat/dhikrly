import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Notices a launch that froze, so the next one can start without the parts
/// most likely to blame (sync and background recitation).
///
/// A launch counts as working once a tap reaches the app or it goes to the
/// background; both need the phone's main thread, which is what a freeze
/// stops.
abstract final class SafeStart {
  static const _key = 'dhikrly_boot_v1';

  /// True while this launch runs in safe mode.
  static bool active = false;

  /// Marks this launch as begun; true when the last one never got going.
  static bool begin(SharedPreferences prefs) {
    active = prefs.getString(_key) == 'starting';
    prefs.setString(_key, 'starting');
    return active;
  }

  static void watch(SharedPreferences prefs) {
    var done = false;
    void ok() {
      if (done) return;
      done = true;
      prefs.setString(_key, 'ok');
    }

    void onPointer(PointerEvent e) {
      if (e is PointerUpEvent) {
        ok();
        GestureBinding.instance.pointerRouter.removeGlobalRoute(onPointer);
      }
    }

    GestureBinding.instance.pointerRouter.addGlobalRoute(onPointer);
    AppLifecycleListener(onPause: ok, onHide: ok);
  }

  /// Next launch starts normally.
  static Future<void> leave(SharedPreferences prefs) => prefs.setString(_key, 'ok');
}
