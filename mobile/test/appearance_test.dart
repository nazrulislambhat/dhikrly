import 'dart:convert';

import 'package:dhikrly/data/app_storage.dart';
import 'package:dhikrly/main.dart';
import 'package:dhikrly/theme/appearance.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<AppearanceController> controllerWith(Map<String, Object> values) async {
  SharedPreferences.setMockInitialValues(values);
  return AppearanceController(AppStorage(await SharedPreferences.getInstance()));
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('reads the web’s mode, following the phone until one is chosen', () async {
    expect((await controllerWith({})).mode, AppearanceMode.system);
    expect((await controllerWith({settingsKey: '{"themeMode":"system"}'})).mode, AppearanceMode.system);
    expect((await controllerWith({settingsKey: '{"themeMode":"glaze"}'})).mode, AppearanceMode.light);
    expect((await controllerWith({settingsKey: '{"dark":true}'})).mode, AppearanceMode.system);
    expect((await controllerWith({settingsKey: 'not json'})).mode, AppearanceMode.system);
  });

  test('reads the accent, with green and unknown ids falling back to emerald', () async {
    expect((await controllerWith({})).accentId, 'emerald');
    expect((await controllerWith({accentKey: 'rose'})).accentId, 'rose');
    expect((await controllerWith({accentKey: 'green'})).accentId, 'emerald');
    expect((await controllerWith({accentKey: 'neon'})).accentId, 'emerald');
  });

  test('saves in the web’s shape, keeping the other settings', () async {
    final c = await controllerWith({settingsKey: '{"sound":false,"themeMode":"glaze","dark":false}'});
    await c.setMode(AppearanceMode.dark);
    await c.setAccent('teal');
    await Future<void>.delayed(Duration.zero);
    final prefs = await SharedPreferences.getInstance();
    final saved = jsonDecode(prefs.getString(settingsKey)!) as Map<String, Object?>;
    expect(saved['themeMode'], 'night');
    expect(saved['dark'], true);
    expect(saved['sound'], false);
    expect(prefs.getString(accentKey), 'teal');
  });

  test('match device follows the device', () async {
    final c = await controllerWith({settingsKey: '{"themeMode":"system"}'});
    expect(c.isDark(Brightness.dark), true);
    expect(c.isDark(Brightness.light), false);
  });

  test('reload picks up a change made by another device', () async {
    final c = await controllerWith({});
    var told = 0;
    c.addListener(() => told++);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(settingsKey, '{"themeMode":"night"}');
    await prefs.setString(accentKey, 'plum');
    c.reload();
    expect(c.mode, AppearanceMode.dark);
    expect(c.accentId, 'plum');
    expect(told, 1);
  });

  testWidgets('choosing Dark and Rose in More changes the whole app', (tester) async {
    final c = await controllerWith({});
    await tester.pumpWidget(DhikrlyApp(appearance: c));
    expect(Theme.of(tester.element(find.text('Today').first)).brightness, Brightness.light);

    await tester.tap(find.text('More'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.bySemanticsLabel('Dark'));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Dark'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.bySemanticsLabel('Rose'));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Rose'));
    await tester.pumpAndSettle();

    final theme = Theme.of(tester.element(find.text('Look and feel')));
    expect(theme.brightness, Brightness.dark);
    expect(theme.colorScheme.primary, const Color(0xFFFF8AA6));
    expect(c.mode, AppearanceMode.dark);
    expect(c.accentId, 'rose');
  });
}
