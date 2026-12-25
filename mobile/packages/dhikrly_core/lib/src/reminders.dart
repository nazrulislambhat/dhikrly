// Which reminders the phone schedules with Android: a chime when each chosen
// prayer begins (kept on this phone), and the morning and evening adhkār
// reminders the person set on any device (duas_notifications_v1, synced).

import 'prayer_day.dart';
import 'today.dart';

/// Prayers this phone chimes for. Kept on this phone only: each device decides
/// whether it makes a sound.
const prayerAlertsKey = 'dhikrly_prayer_alerts_v1';

/// The website's `NotifSettings`, synced between devices.
const adhkarRemindersKey = 'duas_notifications_v1';

class PrayerAlerts {
  const PrayerAlerts(this.on);

  final Set<PrayerName> on;

  static PrayerAlerts fromStored(Object? v) => PrayerAlerts({
        if (v is Map)
          for (final p in PrayerName.values)
            if (v[p.name] == true) p,
      });

  PrayerAlerts toggled(PrayerName p, bool enabled) => PrayerAlerts({...on.where((x) => x != p), if (enabled) p});

  Map<String, Object?> toStored() => {for (final p in PrayerName.values) p.name: on.contains(p)};
}

class AdhkarReminders {
  const AdhkarReminders({
    required this.raw,
    required this.morningEnabled,
    required this.morningTime,
    required this.eveningEnabled,
    required this.eveningTime,
  });

  /// Everything stored, so a save keeps what this app doesn't use.
  final Map<String, Object?> raw;
  final bool morningEnabled;
  final String morningTime;
  final bool eveningEnabled;
  final String eveningTime;

  static String _time(Object? v, String fallback) =>
      v is String && RegExp(r'^\d{1,2}:\d{2}$').hasMatch(v) ? v : fallback;

  /// `load(NOTIFICATION_KEY, DEFAULT_SETTINGS)` on the website.
  static AdhkarReminders fromStored(Object? v) {
    final m = v is Map ? v.cast<String, Object?>() : <String, Object?>{};
    return AdhkarReminders(
      raw: m,
      morningEnabled: m['morningEnabled'] == true,
      morningTime: _time(m['morningTime'], '06:00'),
      eveningEnabled: m['eveningEnabled'] == true,
      eveningTime: _time(m['eveningTime'], '18:00'),
    );
  }

  Map<String, Object?> copyWith(
          {bool? morningEnabled, String? morningTime, bool? eveningEnabled, String? eveningTime}) =>
      {
        ...raw,
        'morningEnabled': morningEnabled ?? this.morningEnabled,
        'morningTime': morningTime ?? this.morningTime,
        'eveningEnabled': eveningEnabled ?? this.eveningEnabled,
        'eveningTime': eveningTime ?? this.eveningTime,
      };
}

enum ReminderKind { prayer, morning, evening }

class PlannedReminder {
  const PlannedReminder(
      {required this.id, required this.at, required this.kind, required this.title, required this.body});

  /// Stable for the same reminder on the same day, so rescheduling replaces it.
  final int id;
  final DateTime at;
  final ReminderKind kind;
  final String title;
  final String body;

  @override
  String toString() => '$id ${at.toIso8601String()} $title';
}

/// Reminders from [now] over the next [days] days, soonest first. [timesFor]
/// gives a calendar day's prayer times (in the phone's zone); [now] is local.
List<PlannedReminder> planReminders({
  required DateTime now,
  required DayPrayerTimes Function(DateTime localDay) timesFor,
  required PrayerAlerts alerts,
  required AdhkarReminders adhkar,
  int days = 2,
}) {
  final out = <PlannedReminder>[];
  for (var d = 0; d <= days; d++) {
    final day = DateTime(now.year, now.month, now.day + d);
    final friday = day.weekday == DateTime.friday;
    // yyMMdd of the day keeps ids distinct across days and stable on reschedule.
    final base = ((day.year % 100) * 10000 + day.month * 100 + day.day) * 10;
    if (alerts.on.isNotEmpty) {
      final t = timesFor(day);
      for (final p in PrayerName.values) {
        final at = t.of(p);
        if (!alerts.on.contains(p) || at == null) continue;
        final label = prayerLabel(p, friday: friday);
        out.add(PlannedReminder(
          id: base + p.index,
          at: at,
          kind: ReminderKind.prayer,
          title: 'Time for $label',
          body: '$label begins at ${formatClock(at.toLocal())}.',
        ));
      }
    }
    void adhkarAt(bool enabled, String hhmm, ReminderKind kind, int slot, String title, String body) {
      if (!enabled) return;
      final parts = hhmm.split(':');
      final at = DateTime(day.year, day.month, day.day, int.parse(parts[0]), int.parse(parts[1]));
      out.add(PlannedReminder(id: base + slot, at: at, kind: kind, title: title, body: body));
    }

    adhkarAt(adhkar.morningEnabled, adhkar.morningTime, ReminderKind.morning, 6, 'Morning adhkār',
        'Time for your morning adhkār and duʿāʾ.');
    adhkarAt(adhkar.eveningEnabled, adhkar.eveningTime, ReminderKind.evening, 7, 'Evening adhkār',
        'Time for your evening adhkār and duʿāʾ.');
  }
  out.removeWhere((r) => !r.at.isAfter(now));
  out.sort((a, b) => a.at.compareTo(b.at));
  return out;
}

/// One prayer as the home-screen widget shows it.
class WidgetPrayer {
  const WidgetPrayer(this.name, this.at);

  final String name;
  final DateTime at;

  Map<String, Object?> toJson() => {'name': name, 'at': at.millisecondsSinceEpoch};
}

/// The next [days] days of prayer times for the widget, from today's Fajr, so
/// it can move on to the next prayer by itself while the app is closed.
Map<String, Object?> widgetSchedule({
  required DateTime now,
  required DayPrayerTimes Function(DateTime localDay) timesFor,
  required String city,
  int days = 3,
}) {
  final prayers = <WidgetPrayer>[];
  for (var d = 0; d < days; d++) {
    final day = DateTime(now.year, now.month, now.day + d);
    final t = timesFor(day);
    for (final p in PrayerName.values) {
      final at = t.of(p);
      if (at != null) prayers.add(WidgetPrayer(prayerLabel(p, friday: day.weekday == DateTime.friday), at));
    }
  }
  return {
    'city': city,
    'madeAt': now.millisecondsSinceEpoch,
    'prayers': [for (final p in prayers) p.toJson()],
  };
}
