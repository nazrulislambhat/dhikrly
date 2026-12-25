import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'theme/app_theme.dart';
import 'theme/appearance.dart';
import 'ui/shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  runApp(DhikrlyApp(appearance: AppearanceController(prefs)));
}

class DhikrlyApp extends StatelessWidget {
  const DhikrlyApp({super.key, required this.appearance});

  final AppearanceController appearance;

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
          home: Shell(appearance: appearance),
        );
      },
    );
  }
}
