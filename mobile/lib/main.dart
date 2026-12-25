import 'dart:async';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'auth/session.dart';
import 'core/config.dart';
import 'data/today_model.dart';
import 'data/app_storage.dart';
import 'services/reminders.dart';
import 'services/updater.dart';
import 'theme/app_theme.dart';
import 'theme/appearance.dart';
import 'ui/shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  final storage = AppStorage(prefs);
  final appearance = AppearanceController(storage);
  AppSession? session;
  if (Config.hasBackend) {
    await Supabase.initialize(url: Config.supabaseUrl, publishableKey: Config.supabaseKey);
    session = AppSession(storage: storage, appearance: appearance);
    await session.start();
  }
  final reminders = Reminders();
  await reminders.init();
  final today = TodayModel(storage: storage, reminders: reminders, applied: session?.applied);
  await today.start();
  // Copies from GitHub look for newer builds; the Play Store's updates itself.
  final updater = Config.selfUpdate ? Updater(prefs) : null;
  unawaited(updater?.start());
  runApp(DhikrlyApp(appearance: appearance, session: session, today: today, updater: updater));
}

class DhikrlyApp extends StatelessWidget {
  const DhikrlyApp({super.key, required this.appearance, this.session, this.today, this.updater});

  final AppearanceController appearance;

  /// Null in tests and builds without an account service.
  final AppSession? session;

  /// Null in tests that only look at the frame.
  final TodayModel? today;

  /// Only in copies installed from GitHub.
  final Updater? updater;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: appearance,
      builder: (context, _) {
        final mode = switch (appearance.mode) {
          AppearanceMode.light => ThemeMode.light,
          AppearanceMode.dark => ThemeMode.dark,
          AppearanceMode.system => ThemeMode.system,
        };
        return MaterialApp(
          title: 'Dhikrly',
          debugShowCheckedModeBanner: false,
          themeMode: mode,
          theme: buildTheme(dark: false, accent: appearance.accent),
          darkTheme: buildTheme(dark: true, accent: appearance.accent),
          home: Shell(appearance: appearance, session: session, today: today, updater: updater),
        );
      },
    );
  }
}
