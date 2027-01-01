// Ramadan mode, as lib/ramadan.ts: which day of Ramadan it is, a day's fast
// as fasted or missed (a missed fast goes into qaḍāʾ), the odd nights of the
// last ten, and the khatmah as pages a day that catch up after a missed day.

import 'civil_date.dart';
import 'hijri.dart';
import 'seasons.dart';

/// The Ramadan to show on a day: this one while it runs, else the next.
class RamadanWhen {
  const RamadanWhen({required this.year, required this.day, required this.length, required this.start});

  /// Its Hijri year.
  final int year;

  /// Today's day of it, 1 to [length], or null before it begins.
  final int? day;

  /// 29 or 30.
  final int length;

  /// Its first day.
  final CivilDate start;

  bool get running => day != null;
}

/// The Ramadan to show on [today], or null outside the Hijri table.
RamadanWhen? ramadanWhen(CivilDate today) {
  final h = toHijri(today);
  if (h == null) return null;
  final year = h.month <= 9 ? h.year : h.year + 1;
  final start = fromHijri(year, 9, 1);
  if (start == null) return null;
  return RamadanWhen(
    year: year,
    day: h.month == 9 ? h.day : null,
    length: hijriMonthLength(year, 9) ?? 30,
    start: start,
  );
}

/// Night [n] of Ramadan begins at Maghrib on day n − 1. The odd nights of the
/// last ten are 21, 23, 25, 27 and 29.
const oddNights = [21, 23, 25, 27, 29];

bool isOddNight(int night) => oddNights.contains(night);

// ── Fasts ────────────────────────────────────────────────────────────────────

enum FastMark { none, fasted, missed }

/// A day of [year]'s Ramadan in the tracker. Days saved in another year, or
/// before Dhikrly kept the year, read as empty, so last Ramadan doesn't show.
RamadanDay ramadanDayOf(Object? stored, int day, int year) {
  final d = RamadanDay.of(stored, day);
  final saved = d.raw['hijriYear'];
  return saved is num && saved.toInt() == year ? d : RamadanDay(day, <String, Object?>{});
}

FastMark fastMarkOf(RamadanDay d) =>
    d.fasted ? FastMark.fasted : (d.raw['missed'] == true ? FastMark.missed : FastMark.none);

/// The tracker and qaḍāʾ after marking [day]'s fast. Missing a fast adds one
/// to the fasts owed in qaḍāʾ; taking the mark away takes it off again.
({Map<String, Object?> tracker, Map<String, Object?> qada}) markFast({
  required Object? tracker,
  required Object? qada,
  required int day,
  required int year,
  required FastMark mark,
  String? date,
}) {
  final before = fastMarkOf(ramadanDayOf(tracker, day, year));
  final current = ramadanDayOf(tracker, day, year);
  final fields = <String, Object?>{
    ...current.raw,
    'day': day,
    'hijriYear': year,
    'fasted': mark == FastMark.fasted,
    'missed': mark == FastMark.missed,
    if ((date ?? current.raw['date']) != null) 'date': date ?? current.raw['date'],
  };
  final all = tracker is Map ? Map<String, Object?>.of(tracker.cast<String, Object?>()) : <String, Object?>{};
  all['$day'] = {
    'prayersCount': 0,
    'tarawih': false,
    'quranJuz': false,
    'sadaqah': false,
    ...fields,
  };
  final q = qada is Map ? Map<String, Object?>.of(qada.cast<String, Object?>()) : <String, Object?>{};
  final owed = qadaFasts(q);
  if (before != FastMark.missed && mark == FastMark.missed) q['fasts'] = owed + 1;
  if (before == FastMark.missed && mark != FastMark.missed) q['fasts'] = owed > 0 ? owed - 1 : 0;
  return (tracker: all, qada: q);
}

/// The tracker with another of [day]'s fields set, keeping the year.
Map<String, Object?> setRamadanField(Object? tracker, int day, int year, String field, Object? value) {
  final current = ramadanDayOf(tracker, day, year);
  final all = tracker is Map ? Map<String, Object?>.of(tracker.cast<String, Object?>()) : <String, Object?>{};
  all['$day'] = {
    'day': day,
    'fasted': false,
    'prayersCount': 0,
    'tarawih': false,
    'quranJuz': false,
    'sadaqah': false,
    ...current.raw,
    'hijriYear': year,
    field: value,
  };
  return all;
}

/// The fasts owed in qaḍāʾ (dhikrly_qada_tracker_v1 "fasts").
int qadaFasts(Object? qada) {
  final v = qada is Map ? qada['fasts'] : null;
  return v is num && v > 0 ? v.toInt() : 0;
}

/// Qaḍāʾ with [delta] fasts owed, never below none.
Map<String, Object?> withQadaFasts(Object? qada, int delta) {
  final q = qada is Map ? Map<String, Object?>.of(qada.cast<String, Object?>()) : <String, Object?>{};
  final n = qadaFasts(q) + delta;
  q['fasts'] = n > 0 ? n : 0;
  return q;
}

// ── Khatmah ──────────────────────────────────────────────────────────────────

const quranPages = 604;

enum KhatmahGoal { day30, night27, twice }

KhatmahGoal khatmahGoalOf(Object? stored) => switch (stored is Map ? stored['goal'] : null) {
      'night27' => KhatmahGoal.night27,
      'twice' => KhatmahGoal.twice,
      _ => KhatmahGoal.day30,
    };

class KhatmahDay {
  const KhatmahDay(this.day, this.from, this.to);

  final int day;

  /// Pages counted from the start of the plan: 1 to 604, or to 1208 twice.
  final int from;
  final int to;

  @override
  bool operator ==(Object other) => other is KhatmahDay && other.day == day && other.from == from && other.to == to;

  @override
  int get hashCode => Object.hash(day, from, to);

  @override
  String toString() => 'day $day: $from-$to';
}

/// A page of the plan as a page of the muṣḥaf, 1 to 604.
int mushafPageOf(int planPage) => (planPage - 1) % quranPages + 1;

class KhatmahPlan {
  const KhatmahPlan({
    required this.goal,
    required this.total,
    required this.read,
    required this.endDay,
    required this.today,
    required this.doneToday,
    required this.behind,
    required this.coming,
  });

  final KhatmahGoal goal;

  /// 604, or 1208 for twice.
  final int total;

  /// Pages read so far.
  final int read;

  /// The day to finish by: the month's last, or 26 to finish by night 27.
  final int endDay;

  /// Today's pages, or null once the plan is finished.
  final KhatmahDay? today;
  final bool doneToday;

  /// Pages behind an even pace, spread over the days left.
  final int behind;

  /// The next days, as the pace stands.
  final List<KhatmahDay> coming;

  bool get finished => read >= total;
}

int _ceilDiv(int a, int b) => (a + b - 1) ~/ b;

/// The khatmah for [today] (1 before Ramadan begins) of [year]'s Ramadan.
/// Pages saved in another year count as none read.
KhatmahPlan khatmahPlan(Object? stored, {required int year, required int today, required int length}) {
  final s = stored is Map ? stored : const {};
  final sameYear = s['year'] is num && (s['year'] as num).toInt() == year;
  final goal = khatmahGoalOf(s);
  final total = goal == KhatmahGoal.twice ? quranPages * 2 : quranPages;
  final endDay = goal == KhatmahGoal.night27 ? 26 : length;
  int num0(Object? v) => v is num ? v.toInt() : 0;
  final read = sameYear ? num0(s['completedPages']).clamp(0, total) : 0;
  final day = today.clamp(1, endDay);
  final doneToday = sameYear && num0(s['doneDay']) == today && num0(s['doneTo']) > 0;

  List<KhatmahDay> comingFrom(int firstDay, int alreadyRead, {int max = 4}) {
    final out = <KhatmahDay>[];
    var r = alreadyRead;
    for (var d = firstDay; d <= endDay && out.length < max && r < total; d++) {
      final share = _ceilDiv(total - r, endDay - d + 1);
      out.add(KhatmahDay(d, r + 1, r + share));
      r += share;
    }
    return out;
  }

  if (doneToday) {
    return KhatmahPlan(
      goal: goal,
      total: total,
      read: read,
      endDay: endDay,
      today: KhatmahDay(today, num0(s['doneFrom']), num0(s['doneTo'])),
      doneToday: true,
      behind: 0,
      coming: comingFrom(today + 1, read),
    );
  }
  final days = comingFrom(day, read, max: 5);
  final expected = total * (day - 1) ~/ endDay;
  return KhatmahPlan(
    goal: goal,
    total: total,
    read: read,
    endDay: endDay,
    today: days.isEmpty ? null : days.first,
    doneToday: false,
    behind: expected > read ? expected - read : 0,
    coming: days.length > 1 ? days.sublist(1) : const [],
  );
}

/// The khatmah with today's pages read.
Map<String, Object?> markKhatmahRead(Object? stored, KhatmahPlan plan, {required int year, required int today}) {
  final base = stored is Map ? Map<String, Object?>.of(stored.cast<String, Object?>()) : <String, Object?>{};
  final t = plan.today;
  if (t == null || plan.doneToday) return base;
  return {
    ...base,
    'year': year,
    'goal': plan.goal.name,
    'completedPages': t.to,
    'doneDay': today,
    'doneFrom': t.from,
    'doneTo': t.to,
  };
}

/// The khatmah with today's pages not read after all.
Map<String, Object?> unmarkKhatmahRead(Object? stored, KhatmahPlan plan) {
  final base = stored is Map ? Map<String, Object?>.of(stored.cast<String, Object?>()) : <String, Object?>{};
  final t = plan.today;
  if (t == null || !plan.doneToday) return base;
  return {...base, 'completedPages': t.from - 1, 'doneDay': null, 'doneFrom': null, 'doneTo': null};
}

Map<String, Object?> withKhatmahGoal(Object? stored, KhatmahGoal goal, {required int year}) {
  final base = stored is Map ? Map<String, Object?>.of(stored.cast<String, Object?>()) : <String, Object?>{};
  final sameYear = base['year'] is num && (base['year'] as num).toInt() == year;
  return {
    ...base,
    if (!sameYear) ...{'completedPages': 0, 'doneDay': null, 'doneFrom': null, 'doneTo': null},
    'year': year,
    'goal': goal.name,
  };
}
