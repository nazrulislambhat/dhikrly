import 'dart:async';
import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;

import '../theme/tokens.dart';
import 'adhan.dart';
import 'phone.dart';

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

  /// The same, with the phone's own notification sound.
  static const _prayerPhone = AndroidNotificationChannel(
    'prayer_phone_sound',
    'Prayer times (phone sound)',
    description: 'When a prayer you chose begins. Plays the phone’s notification sound.',
    importance: Importance.high,
  );

  static const _more = AndroidNotificationChannel(
    'more_reminders',
    'Al-Kahf, tahajjud, suhoor and iftar',
    description: 'Sūrat al-Kahf on Friday, the last third of the night, and suhoor and iftar in Ramadan.',
    importance: Importance.high,
  );

  /// Whether the prayer chime uses the phone's sound instead of the Dhikrly chime.
  bool phoneSound = false;

  /// The adhān instead of the chime, when it's on and its voice is on the phone.
  AdhanPrefs adhan = const AdhanPrefs();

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
      await _android?.createNotificationChannel(_prayerPhone);
      await _android?.createNotificationChannel(_more);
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
        final sig = '$allowed$exact$phoneSound|$adhan|${_adhanReady()}|${p.take(250).join('|')}';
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

  /// Which voices are on the phone, so a finished download reschedules.
  String _adhanReady() =>
      adhan.on ? [adhan.voice, adhan.fajr].map((id) => AdhanFiles.instance.has(adhanVoice(id)!)).join() : '';

  Future<void> _reschedule(List<PlannedReminder> plan) async {
    final canBeExact = await _android?.canScheduleExactNotifications() ?? false;
    await _plugin.cancelAllPendingNotifications();
    // Prayers with an adhān: Android plays it when the prayer begins
    // (AdhanAlarms.kt). A reminder set to come early still chimes first.
    final adhans = <Map<String, Object>>[];
    // Android keeps up to 500 alarms per app; a week is well under that.
    for (final r in plan.take(250)) {
      if (adhan.on && r.kind == ReminderKind.prayer && r.prayer != null && r.begins != null) {
        final pick = adhan.forPrayer(r.prayer!);
        if (AdhanFiles.instance.has(pick.voice)) {
          final label = r.body.split(' begins').first;
          adhans.add({
            'id': r.id,
            'at': r.begins!.millisecondsSinceEpoch,
            'title': 'Time for $label',
            'body': r.body,
            'path': AdhanFiles.instance.pathOf(pick.voice, short: pick.short)!,
          });
          if (!r.at.isBefore(r.begins!)) continue;
        }
      }
      final channel = switch (r.kind) {
        ReminderKind.prayer => phoneSound ? _prayerPhone : _prayer,
        ReminderKind.morning || ReminderKind.evening => _adhkar,
        _ => _more,
      };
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
    await Phone.adhanSchedule(jsonEncode(adhans));
  }
}
