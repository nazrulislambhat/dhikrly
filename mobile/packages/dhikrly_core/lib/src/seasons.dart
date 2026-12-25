// Ramadan's tracker and khatmah (dhikrly_ramadan_tracker_v1 and
// dhikrly_ramadan_khatmah_v1, synced), the zakāt calculation (app/zakat) and
// the ʿUmrah counters (dhikrly_tawaf_circuit_v1, dhikrly_sai_laps_v1).

const ramadanTrackerKey = 'dhikrly_ramadan_tracker_v1';
const ramadanKhatmahKey = 'dhikrly_ramadan_khatmah_v1';
const tawafCircuitKey = 'dhikrly_tawaf_circuit_v1';
const saiLapsKey = 'dhikrly_sai_laps_v1';

/// lib/ramadan.ts RamadanDayRecord.
class RamadanDay {
  RamadanDay(this.day, this.raw);

  final int day;
  final Map<String, Object?> raw;

  bool get fasted => raw['fasted'] == true;
  bool get tarawih => raw['tarawih'] == true;
  bool get quranJuz => raw['quranJuz'] == true;
  bool get sadaqah => raw['sadaqah'] == true;
  int get prayers => ((raw['prayersCount'] as num?) ?? 0).toInt().clamp(0, 5);
  int get score => [fasted, tarawih, quranJuz, sadaqah].where((b) => b).length;

  static RamadanDay of(Object? stored, int day) {
    final all = stored is Map ? stored : const {};
    final v = all['$day'];
    return RamadanDay(day, v is Map ? v.cast<String, Object?>() : <String, Object?>{});
  }

  /// The stored tracker with this day's [field] set to [value], as
  /// saveRamadanDayRecord writes it.
  Map<String, Object?> withField(Object? stored, String field, Object? value, {String? date}) {
    final all = stored is Map ? Map<String, Object?>.of(stored.cast<String, Object?>()) : <String, Object?>{};
    all['$day'] = {
      'day': day,
      'fasted': false,
      'prayersCount': 0,
      'tarawih': false,
      'quranJuz': false,
      'sadaqah': false,
      ...raw,
      if ((date ?? raw['date']) != null) 'date': date ?? raw['date'],
      field: value,
    };
    return all;
  }
}

/// The juz' of the Ramadan khatmah that are done.
Set<int> khatmahJuz(Object? stored) {
  final list = stored is Map ? stored['completedJuz'] : null;
  return list is List ? list.whereType<num>().map((n) => n.toInt()).where((n) => n >= 1 && n <= 30).toSet() : <int>{};
}

Map<String, Object?> withKhatmahJuz(Object? stored, int juz, bool done) {
  final base = stored is Map ? stored.cast<String, Object?>() : <String, Object?>{};
  final set = khatmahJuz(stored);
  done ? set.add(juz) : set.remove(juz);
  return {...base, 'completedJuz': (set.toList()..sort()), 'completedPages': base['completedPages'] ?? 0};
}

// ── Zakāt ────────────────────────────────────────────────────────────────────

const goldNisabGrams = 87.48;
const silverNisabGrams = 612.36;

class ZakatResult {
  const ZakatResult({required this.net, required this.nisab, required this.due, required this.owed});

  /// Assets less debts due now.
  final double net;
  final double nisab;
  final bool due;
  final double owed;
}

/// app/zakat: 2.5% of net zakatable wealth over a lunar year (2.577% over a
/// solar one) once it reaches the nisāb of [silver] or gold.
ZakatResult zakatFor({
  required double assets,
  required double debts,
  required double pricePerGram,
  required bool silver,
  bool lunar = true,
}) {
  final net = (assets - debts) < 0 ? 0.0 : assets - debts;
  final nisab = (silver ? silverNisabGrams : goldNisabGrams) * pricePerGram;
  final due = pricePerGram > 0 && net >= nisab;
  return ZakatResult(net: net, nisab: nisab, due: due, owed: due ? net * (lunar ? 0.025 : 0.02577) : 0);
}
