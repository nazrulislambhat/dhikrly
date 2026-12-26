// The duʿāʾ collection from data/duas.json (the website's Adhkār page), read
// one after another with a count for those said more than once.

export 'my_duas.g.dart';

class MyDua {
  const MyDua({
    required this.id,
    required this.title,
    required this.ar,
    required this.transliteration,
    required this.en,
    required this.source,
    required this.countLabel,
    required this.sessions,
  });

  final String id;
  final String title;
  final String ar;
  final String transliteration;
  final String en;
  final String source;

  /// As written in the collection, such as "7× morning · 7× evening".
  final String countLabel;

  /// Morning, Evening, After Ṣalāh, Daily, Anytime.
  final List<String> sessions;

  /// How many times it is read in one sitting: the first number written
  /// before × or x, such as 3, 7, 100 or 1000. Once when none is given.
  int get target => duaTarget(countLabel);

  /// The count label without its number, for the line under the title.
  String get when {
    final t = target;
    final plain = countLabel
        .replaceAll(RegExp(r'^\s*\d+\s*[×xX]\s*'), '')
        .replaceAll(RegExp(r'\s*·\s*\d+\s*[×xX]\s*'), ', ')
        .replaceAll(' · ', ', ')
        .trim();
    final times = t == 1 ? 'Once' : '$t times';
    if (plain.isEmpty) return times;
    if (RegExp(r'^\d').hasMatch(countLabel.trim())) return '$times, $plain';
    return plain[0].toUpperCase() + plain.substring(1);
  }
}

int duaTarget(String countLabel) {
  final m = RegExp(r'(\d[\d,]*)\s*[×xX]').firstMatch(countLabel);
  if (m == null) return 1;
  final n = int.tryParse(m[1]!.replaceAll(',', ''));
  return n == null || n < 1 ? 1 : n;
}

/// The chips, in this order, with only sessions that have a duʿāʾ.
const myDuaSessions = ['Morning', 'Evening', 'After Ṣalāh', 'Daily', 'Anytime'];

/// Today's counts for duʿāʾ said more than once, kept on this phone. The tick
/// itself, once the count is reached, is the synced one (duas_checked_v3).
const myDuaCountsKey = 'dhikrly_my_dua_counts_v1';

Map<String, int> countsOn(Object? stored, String day) {
  final d = stored is Map ? stored[day] : null;
  return {
    if (d is Map)
      for (final e in d.entries)
        if (e.key is String && e.value is num) e.key as String: (e.value as num).toInt(),
  };
}

/// Today's counts with [id] set to [n]; other days are dropped.
Map<String, Object?> withCount(Object? stored, String day, String id, int n) => {
      day: {...countsOn(stored, day), id: n},
    };
