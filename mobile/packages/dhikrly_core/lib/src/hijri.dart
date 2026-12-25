// Hijri dates on the Umm al-Qura calendar, as the website's
// getHijriDayMonthYear (Intl, islamic-umalqura).

import 'civil_date.dart';
import 'hijri_table.dart';

class HijriDate {
  const HijriDate(this.year, this.month, this.day);

  final int year;

  /// 1 (Muharram) to 12 (Dhu'l-Hijjah).
  final int month;
  final int day;

  String get monthName => hijriMonthNames[month - 1];

  /// "16 Rajab 1448": day, month, year, no era, as the website shows it.
  String get dayMonthYear => '$day $monthName $year';

  @override
  bool operator ==(Object other) =>
      other is HijriDate && other.year == year && other.month == month && other.day == day;

  @override
  int get hashCode => Object.hash(year, month, day);

  @override
  String toString() => dayMonthYear;
}

int _epochDay(CivilDate d) => DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/ 86400000;

/// The Hijri date of a Gregorian day, or null outside 1356 to 1500 AH
/// (14 March 1937 to 16 November 2077), where the website's data ends too.
HijriDate? toHijri(CivilDate date) {
  final day = _epochDay(date);
  const starts = hijriMonthStarts;
  if (day < starts.first || day >= starts.last) return null;
  // The last month whose first day is on or before this day.
  var lo = 0;
  var hi = starts.length - 2;
  while (lo < hi) {
    final mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= day) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  final index = lo + (hijriTableFirstMonth - 1);
  return HijriDate(hijriTableFirstYear + index ~/ 12, index % 12 + 1, day - starts[lo] + 1);
}

/// The Gregorian day a Hijri date falls on, or null outside the table.
CivilDate? fromHijri(int year, int month, int day) {
  final index = (year - hijriTableFirstYear) * 12 + (month - hijriTableFirstMonth);
  if (index < 0 || index >= hijriMonthStarts.length - 1) return null;
  final length = hijriMonthStarts[index + 1] - hijriMonthStarts[index];
  if (day < 1 || day > length) return null;
  final ms = (hijriMonthStarts[index] + day - 1) * 86400000;
  return CivilDate.of(DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true));
}

/// The number of days in a Hijri month (29 or 30), or null outside the table.
int? hijriMonthLength(int year, int month) {
  final index = (year - hijriTableFirstYear) * 12 + (month - hijriTableFirstMonth);
  if (index < 0 || index >= hijriMonthStarts.length - 1) return null;
  return hijriMonthStarts[index + 1] - hijriMonthStarts[index];
}
