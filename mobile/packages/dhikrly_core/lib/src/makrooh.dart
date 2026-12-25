// The website's lib/makroohTimes.ts: the three times voluntary prayer is
// disliked (Sahih Muslim 831), and each prayer's window.

import 'prayer_day.dart';

enum MakroohId { sunrise, zenith, sunset }

class MakroohInterval {
  const MakroohInterval({
    required this.id,
    required this.name,
    required this.nameAr,
    required this.start,
    required this.end,
    required this.description,
    required this.rule,
    required this.hadithRef,
  });

  final MakroohId id;
  final String name;
  final String nameAr;
  final DateTime start;
  final DateTime end;
  final String description;
  final String rule;
  final String hadithRef;
}

const _minute = Duration(minutes: 1);

/// The three intervals, or an empty list if a needed time doesn't exist that day.
List<MakroohInterval> getMakroohIntervals(DayPrayerTimes times, {AsrMethod asrMethod = AsrMethod.standard}) {
  final sunrise = times.sunrise;
  final dhuhr = times.dhuhr;
  final maghrib = times.maghrib;
  if (sunrise == null || dhuhr == null || maghrib == null) return const [];
  final isHanafi = asrMethod == AsrMethod.hanafi;
  final sunsetMinutes = isHanafi ? 10 : 20;
  return [
    MakroohInterval(
      id: MakroohId.sunrise,
      name: 'Sunrise Proscription (Ṭulū‘)',
      nameAr: 'عند طلوع الشمس حتى ترتفع',
      start: sunrise,
      end: sunrise.add(_minute * 15),
      description: 'From sunrise until the sun rises a spear’s length (~15 minutes).',
      rule: 'All voluntary (nafl) prayers and prostrations are prohibited.',
      hadithRef: 'Sahih Muslim 831',
    ),
    MakroohInterval(
      id: MakroohId.zenith,
      name: 'Midday Zenith (Zawāl / Istiwā’)',
      nameAr: 'عند قيام قائم الظهيرة حتى تزول',
      start: dhuhr.subtract(_minute * 15),
      end: dhuhr,
      description: 'When the sun is at its highest point until it declines at Dhuhr (~15 min before Dhuhr).',
      rule: 'Voluntary prayers are prohibited as Hellfire is stoked at this time.',
      hadithRef: 'Sahih Muslim 831',
    ),
    MakroohInterval(
      id: MakroohId.sunset,
      name: isHanafi ? 'Pre-Sunset Proscription (Ghurūb — Ḥanafī)' : 'Pre-Sunset Proscription (Ghurūb)',
      nameAr: 'حين تتضيّف الشمس للغروب',
      start: maghrib.subtract(_minute * sunsetMinutes),
      end: maghrib,
      description: isHanafi
          ? 'When the sun pales and sets (~10 minutes before Maghrib in Ḥanafī fiqh).'
          : 'When the sun pales and sets (~20 minutes before Maghrib adhan).',
      rule: 'Voluntary prayers prohibited (except obligatory Asr if delayed).',
      hadithRef: 'Sahih Muslim 831',
    ),
  ];
}

class MakroohStatus {
  const MakroohStatus({required this.isMakrooh, required this.activeInterval, required this.minutesRemaining});
  final bool isMakrooh;
  final MakroohInterval? activeInterval;
  final int minutesRemaining;
}

MakroohStatus checkMakroohStatus(DayPrayerTimes times, DateTime now, {AsrMethod asrMethod = AsrMethod.standard}) {
  for (final i in getMakroohIntervals(times, asrMethod: asrMethod)) {
    if (!now.isBefore(i.start) && now.isBefore(i.end)) {
      final remaining = i.end.millisecondsSinceEpoch - now.millisecondsSinceEpoch;
      return MakroohStatus(isMakrooh: true, activeInterval: i, minutesRemaining: (remaining / 60000).ceil());
    }
  }
  return const MakroohStatus(isMakrooh: false, activeInterval: null, minutesRemaining: 0);
}

class PrayerWindow {
  const PrayerWindow({required this.name, required this.start, required this.end, this.endLabel});
  final PrayerName name;
  final DateTime? start;
  final DateTime? end;
  final String? endLabel;
}

/// Start and end for each of the five prayers, as `getPrayerWindows`.
Map<PrayerName, PrayerWindow> getPrayerWindows(DayPrayerTimes t) {
  DateTime? ishaMidnight = t.midnight;
  final maghrib = t.maghrib;
  final fajr = t.fajr;
  if (ishaMidnight == null && maghrib != null && fajr != null) {
    final m = maghrib.millisecondsSinceEpoch;
    final v = m + (fajr.millisecondsSinceEpoch + 24 * 60 * 60 * 1000 - m) / 2;
    ishaMidnight = DateTime.fromMillisecondsSinceEpoch(v.floor(), isUtc: true);
  }
  return {
    PrayerName.fajr: PrayerWindow(name: PrayerName.fajr, start: t.fajr, end: t.sunrise, endLabel: 'Sunrise'),
    PrayerName.dhuhr: PrayerWindow(name: PrayerName.dhuhr, start: t.dhuhr, end: t.asr, endLabel: 'Asr Adhan'),
    PrayerName.asr: PrayerWindow(name: PrayerName.asr, start: t.asr, end: t.maghrib, endLabel: 'Sunset'),
    PrayerName.maghrib: PrayerWindow(name: PrayerName.maghrib, start: t.maghrib, end: t.isha, endLabel: 'Isha Adhan'),
    PrayerName.isha:
        PrayerWindow(name: PrayerName.isha, start: t.isha, end: ishaMidnight, endLabel: 'Midnight (Nisf al-Layl)'),
  };
}
