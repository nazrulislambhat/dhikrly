import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:just_audio_background/just_audio_background.dart';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'auth/session.dart';
import 'core/config.dart';
import 'data/today_model.dart';
import 'data/app_storage.dart';
import 'services/feedback.dart';
import 'services/profile.dart';
import 'services/problems.dart';
import 'services/safe_start.dart';
import 'services/quran_offline.dart';
import 'services/adhan.dart';
import 'services/phone.dart';
import 'services/reminders.dart';
import 'services/updater.dart';
import 'theme/app_theme.dart';
import 'theme/appearance.dart';
import 'ui/onboarding_page.dart';
import 'ui/shell.dart';

Future<void> main() async {
  // Errors are kept for "Report a problem" instead of being lost.
  runZonedGuarded(() => unawaited(_start()), Problems.record);
}

Future<void> _start() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  Problems.attach(prefs);
  AppFeedback.attach(prefs);
  // Safe start: if the last launch never got a tap through or went to the
  // background, it froze. This launch then leaves out sync and background
  // recitation, so the app can be used and the problem reported.
  final safe = SafeStart.begin(prefs);
  if (safe) Problems.record(StateError('The last launch of ${Config.version} stopped responding'), StackTrace.current);
  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    Problems.record(details.exception, details.stack);
  };
  // The Qur'an plays on with the screen off, with controls on the lock screen.
  if (!safe) {
    try {
      await JustAudioBackground.init(
        androidNotificationChannelId: 'com.stacknothing.dhikrly.quran',
        androidNotificationChannelName: 'Qur’an recitation',
        androidNotificationOngoing: true,
        androidNotificationIcon: 'drawable/ic_stat_dhikrly',
      );
    } catch (e, st) {
      Problems.record(e, st);
    }
  }
  final storage = AppStorage(prefs);
  AppFeedback.useStorage(storage);
  final appearance = AppearanceController(storage);
  await QuranOffline.init(storage);
  AppSession? session;
  if (Config.hasBackend) {
    await Supabase.initialize(url: Config.supabaseUrl, publishableKey: Config.supabaseKey);
    session = AppSession(storage: storage, appearance: appearance);
    if (!safe) await session.start();
  }
  Profile.apply(storage);
  session?.applied.listen((keys) {
    if (keys.contains(Profile.key)) Profile.apply(storage);
  });
  final reminders = Reminders();
  await reminders.init();
  await AdhanFiles.instance.init();
  final today = TodayModel(storage: storage, reminders: reminders, applied: session?.applied);
  await today.start();
  reminders.onAction = today.markFastedFrom;
  // A voice finished downloading, so its adhāns can be set.
  var adhanBusy = false;
  AdhanFiles.instance.addListener(() {
    final busy = AdhanFiles.instance.progress.isNotEmpty;
    if (adhanBusy && !busy) today.adhanFilesChanged();
    adhanBusy = busy;
  });
  // Copies from GitHub look for newer builds; the Play Store's updates itself.
  final updater = Config.selfUpdate ? Updater(prefs) : null;
  unawaited(updater?.start());
  final onboarded = ValueNotifier(prefs.getBool(onboardedKey) ?? false);
  SafeStart.watch(prefs);
  runApp(
    DhikrlyApp(
      appearance: appearance,
      session: session,
      today: today,
      updater: updater,
      onboarded: onboarded,
      onOnboarded: () {
        prefs.setBool(onboardedKey, true);
        onboarded.value = true;
      },
    ),
  );
}

/// Run by Android twice a day with the app closed (BackgroundRefresh.kt):
/// plans the reminders and widgets again, so they never run out.
@pragma('vm:entry-point')
Future<void> backgroundRefresh() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    final prefs = await SharedPreferences.getInstance();
    // Nothing to plan until the first-run steps are done.
    if (prefs.getBool(onboardedKey) == true) {
      final storage = AppStorage(prefs);
      final reminders = Reminders();
      await reminders.init();
      await AdhanFiles.instance.init();
      await TodayModel(storage: storage, reminders: reminders).refreshInBackground();
    }
  } catch (e) {
    debugPrint('Background refresh failed: $e');
  } finally {
    await Phone.refreshDone();
  }
}

class DhikrlyApp extends StatelessWidget {
  const DhikrlyApp({
    super.key,
    required this.appearance,
    this.session,
    this.today,
    this.updater,
    this.onboarded,
    this.onOnboarded,
  });

  final AppearanceController appearance;

  /// Null in tests and builds without an account service.
  final AppSession? session;

  /// Null in tests that only look at the frame.
  final TodayModel? today;

  /// Only in copies installed from GitHub.
  final Updater? updater;

  /// False until the first-run steps (account, location, notifications) are done.
  final ValueListenable<bool>? onboarded;
  final VoidCallback? onOnboarded;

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
          home: ValueListenableBuilder<bool>(
            valueListenable: onboarded ?? const AlwaysStoppedAnimation(true),
            builder: (context, done, _) => done || today == null
                ? Shell(appearance: appearance, session: session, today: today, updater: updater)
                : OnboardingPage(session: session, today: today!, onDone: onOnboarded ?? () {}),
          ),
        );
      },
    );
  }
}
