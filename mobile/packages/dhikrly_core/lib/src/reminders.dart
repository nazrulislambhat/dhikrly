// Which reminders the phone schedules with Android: a chime when each chosen
// prayer begins (kept on this phone), and the morning and evening adhkār
// reminders the person set on any device (duas_notifications_v1, synced).

import 'civil_date.dart';
import 'hijri.dart';
import 'practice.dart';
import 'practice_data.dart';
import 'prayer_day.dart';
import 'ramadan_plan.dart';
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
      eveningTime: _time(m['eveningTime'], '21:00'),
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

/// The other reminders, kept on this phone: Sūrat al-Kahf on Friday, the
/// last third of the night for tahajjud, suhoor and iftar in Ramadan, how
/// early the prayer chime comes, and whether it plays the chime or the
/// phone's own sound.
const extraRemindersKey = 'dhikrly_extra_reminders_v1';

class ExtraReminders {
  const ExtraReminders({
    this.kahf = false,
    this.kahfTime = '10:00',
    this.tahajjud = false,
    this.suhoor = false,
    this.suhoorBefore = 30,
    this.iftar = false,
    this.chimeBefore = 0,
    this.phoneSound = false,
    this.suhoorAlarm = true,
    this.qadrNights = false,
    this.quiet = false,
    this.quietFrom = '22:00',
    this.quietTo = '06:00',
    this.quietLetPrayers = true,
    this.quietLetSuhoor = true,
  });

  final bool kahf;
  final String kahfTime;
  final bool tahajjud;
  final bool suhoor;

  /// Minutes before Fajr.
  final int suhoorBefore;
  final bool iftar;

  /// Suhoor rings like an alarm, on silent too, until it's stopped.
  final bool suhoorAlarm;

  /// After ʿIshāʾ on the odd nights of the last ten.
  final bool qadrNights;

  /// Quiet hours: no reminders from [quietFrom] to [quietTo] ("HH:MM", local,
  /// and the window may run past midnight), except prayers and suḥūr when let
  /// through.
  final bool quiet;
  final String quietFrom;
  final String quietTo;
  final bool quietLetPrayers;
  final bool quietLetSuhoor;

  /// Minutes before each chosen prayer begins.
  final int chimeBefore;
  final bool phoneSound;

  static const chimeChoices = [0, 5, 10, 15, 30];
  static const suhoorChoices = [15, 30, 45, 60];

  static int _pick(Object? v, List<int> choices, int fallback) =>
      v is num && choices.contains(v.toInt()) ? v.toInt() : fallback;

  static ExtraReminders fromStored(Object? v) {
    final m = v is Map ? v : const {};
    return ExtraReminders(
      kahf: m['kahf'] == true,
      kahfTime: AdhkarReminders._time(m['kahfTime'], '10:00'),
      tahajjud: m['tahajjud'] == true,
      suhoor: m['suhoor'] == true,
      suhoorBefore: _pick(m['suhoorBefore'], suhoorChoices, 30),
      iftar: m['iftar'] == true,
      chimeBefore: _pick(m['chimeBefore'], chimeChoices, 0),
      phoneSound: m['phoneSound'] == true,
      suhoorAlarm: m['suhoorAlarm'] != false,
      qadrNights: m['qadrNights'] == true,
      quiet: m['quiet'] == true,
      quietFrom: _hhmm(m['quietFrom'], '22:00'),
      quietTo: _hhmm(m['quietTo'], '06:00'),
      quietLetPrayers: m['quietLetPrayers'] != false,
      quietLetSuhoor: m['quietLetSuhoor'] != false,
    );
  }

  Map<String, Object?> toStored() => {
        'kahf': kahf,
        'kahfTime': kahfTime,
        'tahajjud': tahajjud,
        'suhoor': suhoor,
        'suhoorBefore': suhoorBefore,
        'iftar': iftar,
        'chimeBefore': chimeBefore,
        'phoneSound': phoneSound,
        'suhoorAlarm': suhoorAlarm,
        'qadrNights': qadrNights,
        'quiet': quiet,
        'quietFrom': quietFrom,
        'quietTo': quietTo,
        'quietLetPrayers': quietLetPrayers,
        'quietLetSuhoor': quietLetSuhoor,
      };

  ExtraReminders copyWith({
    bool? kahf,
    String? kahfTime,
    bool? tahajjud,
    bool? suhoor,
    int? suhoorBefore,
    bool? iftar,
    int? chimeBefore,
    bool? phoneSound,
    bool? suhoorAlarm,
    bool? qadrNights,
    bool? quiet,
    String? quietFrom,
    String? quietTo,
    bool? quietLetPrayers,
    bool? quietLetSuhoor,
  }) =>
      ExtraReminders(
        kahf: kahf ?? this.kahf,
        kahfTime: kahfTime ?? this.kahfTime,
        tahajjud: tahajjud ?? this.tahajjud,
        suhoor: suhoor ?? this.suhoor,
        suhoorBefore: suhoorBefore ?? this.suhoorBefore,
        iftar: iftar ?? this.iftar,
        chimeBefore: chimeBefore ?? this.chimeBefore,
        phoneSound: phoneSound ?? this.phoneSound,
        suhoorAlarm: suhoorAlarm ?? this.suhoorAlarm,
        qadrNights: qadrNights ?? this.qadrNights,
        quiet: quiet ?? this.quiet,
        quietFrom: quietFrom ?? this.quietFrom,
        quietTo: quietTo ?? this.quietTo,
        quietLetPrayers: quietLetPrayers ?? this.quietLetPrayers,
        quietLetSuhoor: quietLetSuhoor ?? this.quietLetSuhoor,
      );
}

String _hhmm(Object? v, String fallback) {
  if (v is! String) return fallback;
  final m = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(v);
  if (m == null) return fallback;
  final h = int.parse(m[1]!);
  final min = int.parse(m[2]!);
  return h < 24 && min < 60 ? '${h.toString().padLeft(2, '0')}:${m[2]}' : fallback;
}

/// Whether a local time falls in quiet hours from [from] to [to] ("HH:MM").
/// A window whose end is before its start runs past midnight; equal ends
/// make no window.
bool inQuietHours(DateTime local, String from, String to) {
  int mins(String t) {
    final p = t.split(':');
    return int.parse(p[0]) * 60 + int.parse(p[1]);
  }

  final m = local.hour * 60 + local.minute;
  final f = mins(from);
  final t = mins(to);
  if (f == t) return false;
  return f < t ? (m >= f && m < t) : (m >= f || m < t);
}

/// The duʿāʾ at ifṭār, as the Ramadan page shows it.
const iftarDuaArabic = 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ';
const iftarDua = 'The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.';
const iftarDuaSource = 'Sunan Abī Dāwūd 2357';

const suhoorHadithArabic = 'تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً';
const suhoorHadith = 'Take suḥūr, for in suḥūr there is blessing.';
const suhoorHadithSource = 'Ṣaḥīḥ al-Bukhārī 1923, Ṣaḥīḥ Muslim 1095';

const qadrDuaArabic = 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي';
const qadrDua = 'O Allah, You are Pardoning and love to pardon, so pardon me.';
const qadrDuaSource = 'Jāmiʿ at-Tirmidhī 3513';

/// Whether [day] falls in Ramadan by the Umm al-Qura table.
bool isRamadanOn(DateTime day) => toHijri(CivilDate(day.year, day.month, day.day))?.month == 9;

/// The website's Sunnah reminders (lib/sunnahData.ts, dhikrly_sunnah_notifs_v1).
/// Off on the phone until set, on the website or here.
const sunnahRemindersKey = 'dhikrly_sunnah_notifs_v1';

class SunnahReminders {
  const SunnahReminders({
    this.fajr = false,
    this.dhuhr = false,
    this.duha = false,
    this.sleep = false,
    this.friday = false,
    this.fasting = false,
  });

  final bool fajr, dhuhr, duha, sleep, friday, fasting;

  static SunnahReminders fromStored(Object? v) {
    final m = v is Map ? v : const {};
    return SunnahReminders(
      fajr: m['fajrEnabled'] == true,
      dhuhr: m['dhuhrEnabled'] == true,
      duha: m['duhaEnabled'] == true,
      sleep: m['sleepEnabled'] == true,
      friday: m['fridayEnabled'] == true,
      fasting: m['fastingEnabled'] == true,
    );
  }

  Map<String, Object?> toStored() => {
        'fajrEnabled': fajr,
        'dhuhrEnabled': dhuhr,
        'duhaEnabled': duha,
        'sleepEnabled': sleep,
        'fridayEnabled': friday,
        'fastingEnabled': fasting,
      };

  bool get any => fajr || dhuhr || duha || sleep || friday || fasting;
}

enum ReminderKind { prayer, morning, evening, kahf, tahajjud, suhoor, iftar, sunnah, qadr }

class PlannedReminder {
  const PlannedReminder({
    required this.id,
    required this.at,
    required this.kind,
    required this.title,
    required this.body,
    this.prayer,
    this.begins,
  });

  /// Stable for the same reminder on the same day, so rescheduling replaces it.
  final int id;
  final DateTime at;
  final ReminderKind kind;
  final String title;
  final String body;

  /// For a prayer reminder: which prayer, and when it begins (the reminder
  /// itself can come a few minutes earlier). The adhān plays at [begins].
  final PrayerName? prayer;
  final DateTime? begins;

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
  ExtraReminders extra = const ExtraReminders(),
  SunnahReminders sunnah = const SunnahReminders(),
  int days = 2,
}) {
  final out = <PlannedReminder>[];
  for (var d = 0; d <= days; d++) {
    final day = DateTime(now.year, now.month, now.day + d);
    final friday = day.weekday == DateTime.friday;
    // yyMMdd of the day keeps ids distinct across days and stable on reschedule.
    final base = ((day.year % 100) * 10000 + day.month * 100 + day.day) * 20;
    final early = Duration(minutes: extra.chimeBefore);
    if (alerts.on.isNotEmpty) {
      final t = timesFor(day);
      for (final p in PrayerName.values) {
        final at = t.of(p);
        if (!alerts.on.contains(p) || at == null) continue;
        final label = prayerLabel(p, friday: friday);
        out.add(PlannedReminder(
          id: base + p.index,
          at: at.subtract(early),
          kind: ReminderKind.prayer,
          title: extra.chimeBefore == 0 ? 'Time for $label' : '$label in ${extra.chimeBefore} minutes',
          body: '$label begins at ${formatClock(at.toLocal())}.',
          prayer: p,
          begins: at,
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
    if (friday) {
      adhkarAt(extra.kahf, extra.kahfTime, ReminderKind.kahf, 10, 'Sūrat al-Kahf',
          'It is Friday, the day to read Sūrat al-Kahf.');
    }
    if (sunnah.any) {
      final t = timesFor(day);
      void at(bool on, DateTime? when, int slot, String title, String body) {
        if (on && when != null)
          out.add(PlannedReminder(id: base + slot, at: when, kind: ReminderKind.sunnah, title: title, body: body));
      }

      at(sunnah.fajr, t.fajr?.add(const Duration(minutes: 1)), 14, 'Sunnah of Fajr',
          'Two rakʿahs before Fajr, better than the world and all in it (Ṣaḥīḥ Muslim 725).');
      if (!friday) {
        at(sunnah.dhuhr, t.dhuhr?.add(const Duration(minutes: 1)), 15, 'Sunnah of Dhuhr',
            'Four rakʿahs before Dhuhr and two after.');
      }
      at(sunnah.duha, t.sunrise?.add(const Duration(minutes: 20)), 16, 'Ḍuḥā',
          'The time for the Ḍuḥā prayer has begun, until shortly before Dhuhr.');
      at(sunnah.sleep, DateTime(day.year, day.month, day.day, 22), 17, 'Before sleep',
          'Wuḍūʾ, Āyat al-Kursī, the three Quls, and sleeping on the right side.');
      final tomorrow = DateTime(day.year, day.month, day.day + 1);
      if (sunnah.fasting && (tomorrow.weekday == DateTime.monday || tomorrow.weekday == DateTime.thursday)) {
        at(true, DateTime(day.year, day.month, day.day, 21), 18, 'A sunnah fast tomorrow',
            'Tomorrow is ${tomorrow.weekday == DateTime.monday ? 'Monday' : 'Thursday'}, a day the Prophet ﷺ fasted.');
      }
      if (friday) {
        at(sunnah.friday, DateTime(day.year, day.month, day.day, 8), 19, 'Jumuʿah',
            'Ghusl, clean clothes, al-Kahf, abundant ṣalawāt and an early start to the masjid.');
      }
    }
    final needTimes = extra.tahajjud || extra.suhoor || extra.iftar || extra.qadrNights;
    if (needTimes) {
      final t = timesFor(day);
      // The last third of the night that ends with this day's Fajr starts
      // the evening before, so it is worked out from yesterday's times.
      final night = timesFor(DateTime(day.year, day.month, day.day - 1)).lastThirdOfNight;
      if (extra.tahajjud && night != null) {
        out.add(PlannedReminder(
          id: base + 11,
          at: night,
          kind: ReminderKind.tahajjud,
          title: 'The last third of the night',
          body:
              'A time for tahajjud and duʿāʾ, until Fajr${t.fajr == null ? '' : ' at ${formatClock(t.fajr!.toLocal())}'}.',
        ));
      }
      final hijri = toHijri(CivilDate(day.year, day.month, day.day));
      if (hijri != null && hijri.month == 9) {
        if (extra.suhoor && t.fajr != null) {
          out.add(PlannedReminder(
            id: base + 12,
            at: t.fajr!.subtract(Duration(minutes: extra.suhoorBefore)),
            kind: ReminderKind.suhoor,
            title: 'Suḥūr',
            body:
                'Fajr is at ${formatClock(t.fajr!.toLocal())}, in ${extra.suhoorBefore} minutes.\n\n$suhoorHadithArabic\n$suhoorHadith\n$suhoorHadithSource',
          ));
        }
        if (extra.iftar && t.maghrib != null) {
          out.add(PlannedReminder(
            id: base + 13,
            at: t.maghrib!,
            kind: ReminderKind.iftar,
            title: 'It’s Maghrib, time for ifṭār',
            body: 'Day ${hijri.day} of Ramadan. Break your fast.\n\n$iftarDuaArabic\n$iftarDua\n$iftarDuaSource',
          ));
        }
        final night = hijri.day + 1;
        if (extra.qadrNights && isOddNight(night) && t.isha != null) {
          out.add(PlannedReminder(
            id: base + 8,
            at: t.isha!.add(const Duration(minutes: 30)),
            kind: ReminderKind.qadr,
            title: 'Night $night of Ramadan',
            body:
                'One of the odd nights of the last ten. Seek Laylat al-Qadr in it.\n\n$qadrDuaArabic\n$qadrDua\n$qadrDuaSource',
          ));
        }
      }
    }
  }
  out.removeWhere((r) => !r.at.isAfter(now));
  if (extra.quiet) {
    out.removeWhere((r) {
      if (r.kind == ReminderKind.prayer && extra.quietLetPrayers) return false;
      if (r.kind == ReminderKind.suhoor && extra.quietLetSuhoor) return false;
      return inQuietHours(r.at.toLocal(), extra.quietFrom, extra.quietTo);
    });
  }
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
  final today = CivilDate(now.year, now.month, now.day);
  final ramadan = ramadanWhen(today);
  return {
    'city': city,
    'madeAt': now.millisecondsSinceEpoch,
    'prayers': [for (final p in prayers) p.toJson()],
    // The Ramadan to count down to or through, from local midnight of day 1.
    if (ramadan != null)
      'ramadan': {
        'year': ramadan.year,
        'start': DateTime(ramadan.start.year, ramadan.start.month, ramadan.start.day).millisecondsSinceEpoch,
        'length': ramadan.length,
      },
    // A week of the duʿāʾ of the day, so the widget moves on with the app closed.
    'dhikr': [
      for (var d = 0; d < 7; d++)
        () {
          final day = DateTime(now.year, now.month, now.day + d);
          final a = dhikrOfTheDay(CivilDate(day.year, day.month, day.day));
          return {
            'date': CivilDate(day.year, day.month, day.day).toString(),
            'title': a.title,
            'ar': a.ar,
            'en': a.en,
            'source': a.source.replaceAll(' · ', ', ').replaceAll('`', 'ʿ'),
          };
        }(),
    ],
  };
}

/// The adhkār short enough for a widget, each with its named source.
final List<AdhkarItem> widgetAdhkar = [
  for (final a in allAdhkar)
    if (a.ar.length <= 150 && a.en.length <= 200) a,
];

/// One of [widgetAdhkar], a different one each day, the same all day.
AdhkarItem dhikrOfTheDay(CivilDate day) {
  final n = DateTime.utc(day.year, day.month, day.day).millisecondsSinceEpoch ~/ 86400000;
  return widgetAdhkar[n % widgetAdhkar.length];
}

/// The tasbīḥ counter (tasbih_counter_v1) after [taps] more taps, as the
/// Tasbīḥ screen counts them: a round ends at the goal, and the after-prayer
/// sequence moves on to its next dhikr.
({Map<String, Object?> stored, int taps}) tasbihAfterTaps(Object? stored, int taps) {
  final v = stored is Map ? stored.cast<String, Object?>() : const <String, Object?>{};
  final s = TasbihSession();
  final preset = dhikrPresets.where((p) => p.id == v['presetId']).firstOrNull;
  if (preset != null) s.preset = preset;
  if (v['target'] is num) s.target = (v['target'] as num).toInt();
  if (v['count'] is num) s.count = (v['count'] as num).toInt().clamp(0, 1 << 30);
  if (v['rounds'] is num) s.rounds = (v['rounds'] as num).toInt().clamp(0, 1 << 30);
  if (v['sequence'] is bool) s.sequence = v['sequence'] as bool;
  if (v['sequenceStep'] is num) s.sequenceStep = (v['sequenceStep'] as num).toInt() % 3;
  final n = taps < 0 ? 0 : taps;
  for (var i = 0; i < n; i++) {
    s.increment();
  }
  return (
    stored: {
      ...v,
      'count': s.count,
      'rounds': s.rounds,
      'target': s.target,
      'presetId': s.preset.id,
      'sequence': s.sequence,
      'sequenceStep': s.sequenceStep,
    },
    taps: n,
  );
}

/// What the tasbīḥ widget shows: the count, the goal (0 for none) and the dhikr.
Map<String, Object?> tasbihWidgetState(Object? stored) {
  final v = stored is Map ? stored : const {};
  final preset = dhikrPresets.where((p) => p.id == v['presetId']).firstOrNull ?? dhikrPresets.first;
  return {
    'count': v['count'] is num ? (v['count'] as num).toInt() : 0,
    'target': v['target'] is num ? (v['target'] as num).toInt() : preset.defaultTarget,
    'name': preset.transliteration,
    'presetId': preset.id,
    'sequence': v['sequence'] == true,
    'sequenceStep': v['sequenceStep'] is num ? (v['sequenceStep'] as num).toInt() % 3 : 0,
    // The after-prayer sequence's three, so the widget can move on by itself.
    'sequenceNames': [for (final p in dhikrPresets.take(3)) p.transliteration],
  };
}
