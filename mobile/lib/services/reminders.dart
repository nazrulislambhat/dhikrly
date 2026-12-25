import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;

import '../theme/tokens.dart';

/// Schedules prayer chimes and adhkār reminders with Android itself, so they
/// arrive offline, with the app closed, and after a restart. What to schedule
/// comes from planReminders in dhikrly_core.
class Reminders extends ChangeNotifier {
  final _plugin = FlutterLocalNotificationsPlugin();

  /// Whether Android lets the app notify, and on the minute.
  bool allowed = true;
  bool exact = true;

  AndroidFlutterLocalNotificationsPlugin? get _android =>
      _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();

  static const _prayer = AndroidNotificationChannel(
    'prayer_chime',
    'Prayer times',
    description: 'When a prayer you chose begins. Plays the Dhikrly chime.',
    importance: Importance.high,
    sound: RawResourceAndroidNotificationSound('adhan_chime'),
  );

  static const _adhkar = AndroidNotificationChannel(
    'adhkar',
    'Morning and evening adhkār',
    description: 'At the times you set for your adhkār.',
    importance: Importance.high,
  );

  Future<void> init() async {
    if (kIsWeb) return;
    await _plugin.initialize(
      settings: const InitializationSettings(android: AndroidInitializationSettings('ic_stat_dhikrly')),
    );
    try {
      await _android?.createNotificationChannel(_prayer);
      await _android?.createNotificationChannel(_adhkar);
    } catch (e) {
      debugPrint('Could not make the notification channels: $e');
    }
    await refreshStatus();
  }

  Future<void> refreshStatus() async {
    if (kIsWeb) return;
    allowed = await _android?.areNotificationsEnabled() ?? true;
    exact = await _android?.canScheduleExactNotifications() ?? true;
    notifyListeners();
  }

  Future<bool> askPermission() async {
    await _android?.requestNotificationsPermission();
    await refreshStatus();
    return allowed;
  }

  /// Opens the system screen for "Alarms & reminders".
  Future<void> askExact() async {
    await _android?.requestExactAlarmsPermission();
    await refreshStatus();
  }

  List<PlannedReminder>? _next;
  bool _running = false;
  String? _scheduled;

  /// Replaces everything pending. Only one runs at a time; calls that arrive
  /// meanwhile collapse into one with the newest plan, and a plan the same as
  /// the one already with Android is skipped. (Each run asks Android for up to
  /// 60 alarms on its main thread, so repeats made the app stop responding.)
  Future<void> reschedule(List<PlannedReminder> plan) async {
    if (kIsWeb) return;
    _next = plan;
    if (_running) return;
    _running = true;
    try {
      while (_next != null) {
        final p = _next!;
        _next = null;
        final sig = '$allowed$exact|${p.take(60).join('|')}';
        if (sig == _scheduled) continue;
        try {
          await _reschedule(p);
          _scheduled = sig;
        } catch (e) {
          debugPrint('Could not schedule reminders: $e');
        }
      }
    } finally {
      _running = false;
    }
  }

  Future<void> _reschedule(List<PlannedReminder> plan) async {
    final canBeExact = await _android?.canScheduleExactNotifications() ?? false;
    await _plugin.cancelAllPendingNotifications();
    // Android keeps up to 500 alarms per app; two or three days is a few dozen.
    for (final r in plan.take(60)) {
      final channel = r.kind == ReminderKind.prayer ? _prayer : _adhkar;
      await _plugin.zonedSchedule(
        id: r.id,
        title: r.title,
        body: r.body,
        // An exact instant. Phones report zone names the tz database may not
        // know (Asia/Calcutta), so avoid names; the plan is rebuilt on resume.
        scheduledDate: tz.TZDateTime.from(r.at.toUtc(), tz.UTC),
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            channel.id,
            channel.name,
            channelDescription: channel.description,
            importance: Importance.high,
            priority: Priority.high,
            category: AndroidNotificationCategory.reminder,
            // The status-bar D is tinted with the brand's day sky.
            color: LogoSky.day,
            sound: channel.sound,
          ),
        ),
        androidScheduleMode: canBeExact
            ? AndroidScheduleMode.exactAllowWhileIdle
            : AndroidScheduleMode.inexactAllowWhileIdle,
      );
    }
  }
}
