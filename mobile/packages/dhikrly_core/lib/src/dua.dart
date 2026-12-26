// Duʿāʾ for life's situations, your own duʿāʾ (duas_custom_v1) and the
// 10,000 Istighfār (dhikrly_10k_istighfar_v1), as the website keeps them.

/// lib/situationsData.ts SituationalDua.
class SituationalDua {
  const SituationalDua({
    required this.id,
    required this.category,
    required this.feeling,
    required this.title,
    required this.arabic,
    required this.transliteration,
    required this.translation,
    required this.context,
    required this.reference,
    required this.virtue,
    required this.tip,
    this.audioUrl,
  });

  final String id;
  final String category;
  final String feeling;
  final String title;
  final String arabic;
  final String transliteration;
  final String translation;
  final String context;
  final String reference;
  final String virtue;
  final String tip;
  final String? audioUrl;
}

class IstighfarFormula {
  const IstighfarFormula({
    required this.id,
    required this.name,
    required this.arabic,
    required this.transliteration,
    required this.meaning,
    required this.note,
  });

  final String id;
  final String name;
  final String arabic;
  final String transliteration;
  final String meaning;
  final String note;
}

class IstighfarVirtue {
  const IstighfarVirtue({
    required this.id,
    required this.source,
    required this.arabic,
    required this.text,
    required this.benefit,
    required this.kind,
  });

  final String id;
  final String source;
  final String? arabic;
  final String text;
  final String benefit;
  final String kind;
}

class IstighfarMilestone {
  const IstighfarMilestone({required this.count, required this.title, required this.titleAr, required this.reflection});

  final int count;
  final String title;
  final String titleAr;
  final String reflection;
}

/// lib/ramadan.ts RamadanDua.
class RamadanDua {
  const RamadanDua({
    required this.id,
    required this.category,
    required this.title,
    required this.arabic,
    required this.transliteration,
    required this.meaning,
    required this.reference,
    required this.significance,
  });

  final String id;
  final String category;
  final String title;
  final String arabic;
  final String transliteration;
  final String meaning;
  final String reference;
  final String significance;
}

/// lib/umrahData.ts PilgrimageStep.
class UmrahStep {
  const UmrahStep({
    required this.id,
    required this.number,
    required this.title,
    required this.titleAr,
    required this.place,
    required this.description,
    required this.virtue,
    this.arabic,
    this.transliteration,
    this.meaning,
    this.warning,
  });

  final String id;
  final int number;
  final String title;
  final String titleAr;
  final String place;
  final String description;
  final String virtue;
  final String? arabic;
  final String? transliteration;
  final String? meaning;
  final String? warning;
}

class UmrahDua {
  const UmrahDua({
    required this.title,
    required this.arabic,
    required this.transliteration,
    required this.meaning,
    required this.reference,
  });

  final String title;
  final String arabic;
  final String transliteration;
  final String meaning;
  final String reference;
}

// ── Your own duʿāʾ (types/index.ts Dua, custom: true) ────────────────────────

const customDuasKey = 'duas_custom_v1';

class CustomDua {
  const CustomDua({
    required this.id,
    required this.title,
    required this.arabic,
    required this.meaning,
    this.transliteration = '',
    this.titleAr = '',
    this.count = '1×',
    this.sessions = const ['Anytime'],
    this.raw = const {},
  });

  final String id;
  final String title;
  final String titleAr;
  final String arabic;
  final String transliteration;
  final String meaning;
  final String count;
  final List<String> sessions;

  /// Everything stored, so a save keeps fields this app doesn't use.
  final Map<String, Object?> raw;

  static List<CustomDua> listFrom(Object? stored) {
    if (stored is! List) return const [];
    final out = <CustomDua>[];
    for (final v in stored) {
      if (v is! Map) continue;
      final m = v.cast<String, Object?>();
      String str(String k) => m[k] is String ? m[k] as String : '';
      if (str('id').isEmpty) continue;
      out.add(CustomDua(
        id: str('id'),
        title: str('title'),
        titleAr: str('titleAr'),
        arabic: str('ar'),
        transliteration: str('transliteration'),
        meaning: str('en'),
        count: str('count').isEmpty ? '1×' : str('count'),
        sessions: m['session'] is List ? (m['session'] as List).whereType<String>().toList() : const ['Anytime'],
        raw: m,
      ));
    }
    return out;
  }

  Map<String, Object?> toStored() => {
        ...raw,
        'id': id,
        'category': raw['category'] ?? 'dua',
        'session': sessions,
        'priority': raw['priority'] ?? false,
        'count': count,
        'title': title,
        'titleAr': titleAr,
        'transliteration': transliteration,
        'en': meaning,
        'ar': arabic,
        'custom': true,
      };
}

/// The list with [dua] added at the end, as AddDuaModal saves it.
List<Map<String, Object?>> withCustomDua(Object? stored, CustomDua dua) =>
    [...CustomDua.listFrom(stored).map((d) => d.toStored()), dua.toStored()];

/// The list without the duʿāʾ whose id is [id].
List<Map<String, Object?>> withoutCustomDua(Object? stored, String id) => [
      for (final d in CustomDua.listFrom(stored))
        if (d.id != id) d.toStored()
    ];

// ── 10,000 Istighfār (lib/istighfar10k.ts) ────────────────────────────────────

const istighfarKey = 'dhikrly_10k_istighfar_v1';

String _dayKey(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

class IstighfarState {
  const IstighfarState({
    required this.count,
    required this.target,
    required this.completedRounds,
    required this.formulaId,
    required this.daily,
    required this.history,
    required this.raw,
    this.completedAt,
  });

  final int count;
  final int target;
  final int completedRounds;
  final String formulaId;
  final Map<String, int> daily;
  final List<int> history;
  final String? completedAt;
  final Map<String, Object?> raw;

  int todayOn(DateTime now) => daily[_dayKey(now)] ?? 0;
  bool get canUndo => history.isNotEmpty && count > 0;

  static int _int(Object? v, int fallback, {int min = 0}) =>
      v is num && v == v.roundToDouble() && v >= min ? v.toInt() : fallback;

  /// sanitizeIstighfar10kState.
  static IstighfarState fromStored(Object? v, {required List<String> formulaIds}) {
    final m = v is Map ? v.cast<String, Object?>() : <String, Object?>{};
    final count = _int(m['count'], 0);
    final target = _int(m['target'], 10000, min: 1);
    final daily = <String, int>{};
    if (m['dailyHistory'] is Map) {
      (m['dailyHistory'] as Map).forEach((k, n) {
        if (n is num) daily['$k'] = n.toInt();
      });
    }
    final history = m['history'] is List
        ? (m['history'] as List).whereType<num>().map((n) => n.toInt()).where((n) => n > 0).toList()
        : <int>[];
    final id = m['selectedFormulaId'];
    return IstighfarState(
      count: count,
      target: target,
      completedRounds: _int(m['completedRounds'], count ~/ target),
      formulaId: id is String && formulaIds.contains(id) ? id : 'astaghfirullah',
      daily: daily,
      history: history.length > 30 ? history.sublist(history.length - 30) : history,
      completedAt: m['completedAt'] is String ? m['completedAt'] as String : null,
      raw: m,
    );
  }

  Map<String, Object?> _stored({
    required int count,
    int? completedRounds,
    String? formulaId,
    Map<String, int>? daily,
    List<int>? history,
    Object? completedAt = _keep,
    required DateTime now,
    bool counted = true,
  }) {
    final stamp = now.toUtc().toIso8601String();
    return {
      ...raw,
      'count': count,
      'target': target,
      'completedRounds': completedRounds ?? this.completedRounds,
      'selectedFormulaId': formulaId ?? this.formulaId,
      'dailyHistory': daily ?? this.daily,
      'history': history ?? this.history,
      'lastUpdated': stamp,
      'completedAt': identical(completedAt, _keep) ? this.completedAt : completedAt,
      'countUpdatedAt': counted ? stamp : raw['countUpdatedAt'],
    };
  }

  /// incrementIstighfar10k: [delta] more (1 to 1,000), counted today.
  Map<String, Object?> add(int delta, DateTime now) {
    final d = delta.clamp(1, 1000);
    final next = count + d;
    final just = count < target && next >= target;
    final h = [...history, d];
    return _stored(
      count: next,
      completedRounds: completedRounds + (just ? 1 : 0),
      daily: {...daily, _dayKey(now): todayOn(now) + d},
      history: h.length > 30 ? h.sublist(h.length - 30) : h,
      completedAt: just ? now.toUtc().toIso8601String() : completedAt,
      now: now,
    );
  }

  /// The milestone [delta] more would pass, if any.
  static int? passed(int before, int after, List<int> milestones) {
    for (final m in milestones) {
      if (before < m && after >= m) return m;
    }
    return null;
  }

  /// undoIstighfar10k: takes back the last count.
  Map<String, Object?> undo(DateTime now) {
    if (!canUndo) return _stored(count: count, now: now, counted: false);
    final last = history.last;
    final next = (count - last).clamp(0, count);
    final today = (todayOn(now) - last).clamp(0, 1 << 31);
    return _stored(
      count: next,
      daily: {...daily, _dayKey(now): today},
      history: history.sublist(0, history.length - 1),
      completedAt: next >= target ? completedAt : null,
      now: now,
    );
  }

  /// resetIstighfar10k: back to zero; rounds and history by day stay.
  Map<String, Object?> reset(DateTime now) => _stored(count: 0, history: const [], completedAt: null, now: now);

  Map<String, Object?> withFormula(String id, DateTime now) =>
      _stored(count: count, formulaId: id, now: now, counted: false);
}

const Object _keep = Object();

/// One sunnah of Friday, with its hadith.
class JumuahItem {
  const JumuahItem({
    required this.id,
    required this.title,
    required this.arabicTitle,
    required this.desc,
    required this.hadith,
  });

  final String id;
  final String title;
  final String arabicTitle;
  final String desc;
  final String hadith;
}

/// Each Friday's ticks, as the website keeps them (lib/jumuah.ts).
const jumuahPrefix = 'dhikrly_jumuah_';

/// The Friday a day belongs to: Friday itself, or Thursday from 18:00 (the
/// Islamic day begins at Maghrib); null on other days.
DateTime? jumuahFriday(DateTime now) {
  if (now.weekday == DateTime.friday) return DateTime(now.year, now.month, now.day);
  if (now.weekday == DateTime.thursday && now.hour >= 18) return DateTime(now.year, now.month, now.day + 1);
  return null;
}

/// The coming Friday, or today when it is Friday.
DateTime nextFriday(DateTime now) {
  final d = DateTime(now.year, now.month, now.day);
  return d.add(Duration(days: (DateTime.friday - d.weekday) % 7));
}

class JumuahState {
  const JumuahState({this.completed = const {}, this.salawat = 0, this.kahfRead = false});

  final Map<String, bool> completed;
  final int salawat;
  final bool kahfRead;

  static JumuahState fromStored(Object? v) {
    final m = v is Map ? v : const {};
    final c = m['completedSunnahs'];
    return JumuahState(
      completed: {
        if (c is Map)
          for (final e in c.entries)
            if (e.key is String && e.value == true) e.key as String: true,
      },
      salawat: (m['salawatCount'] as num?)?.toInt() ?? 0,
      kahfRead: m['kahfRead'] == true,
    );
  }

  Map<String, Object?> toStored() => {'completedSunnahs': completed, 'salawatCount': salawat, 'kahfRead': kahfRead};

  JumuahState toggled(String id) => JumuahState(
      completed: {...completed, id: !(completed[id] ?? false)}..removeWhere((k, v) => !v),
      salawat: salawat,
      kahfRead: id == 'surah_kahf' ? !(completed[id] ?? false) : kahfRead);

  JumuahState withSalawat(int n) => JumuahState(completed: completed, salawat: n < 0 ? 0 : n, kahfRead: kahfRead);
}
