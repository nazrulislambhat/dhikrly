/// A calendar day with no time or time zone: the "today" a person sees.
///
/// The website passes a JavaScript Date and reads its local year, month and
/// day; this is the same thing made explicit.
class CivilDate implements Comparable<CivilDate> {
  const CivilDate(this.year, this.month, this.day);

  /// The calendar day of [dateTime] in its own zone (local or UTC).
  factory CivilDate.of(DateTime dateTime) => CivilDate(dateTime.year, dateTime.month, dateTime.day);

  /// Parses a `yyyy-mm-dd` key, as the website stores days.
  factory CivilDate.parse(String key) {
    final p = key.split('-');
    if (p.length != 3) throw FormatException('Not a date key: $key');
    return CivilDate(int.parse(p[0]), int.parse(p[1]), int.parse(p[2]));
  }

  final int year;

  /// 1 to 12.
  final int month;
  final int day;

  DateTime get _utc => DateTime.utc(year, month, day);

  CivilDate addDays(int days) => CivilDate.of(DateTime.utc(year, month, day + days));

  /// 1 for 1 January.
  int get dayOfYear => _utc.difference(DateTime.utc(year)).inDays + 1;

  /// 1 = Monday ... 7 = Sunday, as in [DateTime.weekday].
  int get weekday => _utc.weekday;

  /// `yyyy-mm-dd`, as the website's day keys.
  String get key =>
      '${year.toString().padLeft(4, '0')}-${month.toString().padLeft(2, '0')}-${day.toString().padLeft(2, '0')}';

  @override
  int compareTo(CivilDate other) => _utc.compareTo(other._utc);

  @override
  bool operator ==(Object other) =>
      other is CivilDate && other.year == year && other.month == month && other.day == day;

  @override
  int get hashCode => Object.hash(year, month, day);

  @override
  String toString() => key;
}
