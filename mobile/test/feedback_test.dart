import 'package:dhikrly/services/feedback.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('haptics buzz the motor once per tap, never calling themselves', () async {
    final calls = <String>[];
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        calls.add('${call.method}:${call.arguments}');
        return null;
      },
    );
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('dhikrly/phone'),
      (call) async {
        calls.add('${call.method}:${call.arguments}');
        return null;
      },
    );
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    AppFeedback.attach(prefs);

    AppFeedback.tap();
    expect(calls, isEmpty, reason: 'both are off until turned on');

    await prefs.setBool('dhikrly_app_haptics_v1', true);
    await prefs.setBool('dhikrly_app_touch_sound_v1', true);
    for (final f in [AppFeedback.tap, AppFeedback.light, AppFeedback.medium, AppFeedback.heavy]) {
      calls.clear();
      f();
      await Future<void>.delayed(Duration.zero);
      expect(calls.where((c) => c.startsWith('vibrate:')).length, 1);
    }
  });
}
