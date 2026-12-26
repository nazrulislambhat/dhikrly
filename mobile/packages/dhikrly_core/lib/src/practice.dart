// The website's adhkār, tasbīḥ and Qur'an logic in plain Dart:
// hooks/useChecked.ts, app/tasbeeh/page.tsx, lib/quranTracker.ts and the
// reading progress in app/quran/page.tsx. Values are the decoded JSON the
// website stores, so the phone and the website read each other's data.

import 'practice_data.dart';

// ── Adhkār (duas_checked_v3, synced) ─────────────────────────────────────────

const adhkarCheckedKey = 'duas_checked_v3';

/// The ids ticked on [day] (the UTC day key, as the website's getTodayKey).
Map<String, bool> checkedOn(Object? stored, String day) {
  final d = stored is Map ? stored[day] : null;
  return {
    if (d is Map)
      for (final e in d.entries)
        if (e.key is String && e.value == true) e.key as String: true,
  };
}

/// useChecked's toggle and save: the day's map with [id] flipped, the oldest
/// days pruned to 365 first, as `pruneOldEntries`.
Map<String, Object?> toggleChecked(Object? stored, String day, String id) {
  final all = stored is Map ? Map<String, Object?>.of(stored.cast<String, Object?>()) : <String, Object?>{};
  final keys = all.keys.toList()..sort();
  if (keys.length > 365) {
    for (final k in keys.take(keys.length - 365)) {
      all.remove(k);
    }
  }
  final today =
      all[day] is Map ? Map<String, Object?>.of((all[day]! as Map).cast<String, Object?>()) : <String, Object?>{};
  today[id] = today[id] != true;
  all[day] = today;
  return all;
}

/// The adhkār of a category, in the website's order.
List<AdhkarItem> adhkarIn(String category) => allAdhkar.where((a) => a.category == category).toList();

/// Morning before noon, evening after, as Today on the website.
String periodCategory(DateTime localNow) => localNow.hour >= 12 ? 'evening' : 'morning';

// ── Tasbīḥ (app/tasbeeh/page.tsx) ────────────────────────────────────────────

const tasbihLifetimeKey = 'dhikrly_tasbeeh_lifetime_v1';

/// The lifetime count as the website reads it (`parseInt(...) || 0`).
int lifetimeOf(Object? stored) {
  if (stored is num) return stored.isFinite ? stored.truncate() : 0;
  if (stored is String) return int.tryParse(RegExp(r'^\s*-?\d+').stringMatch(stored)?.trim() ?? '') ?? 0;
  return 0;
}

/// The counter on screen. Like the website's page it lives in memory; only the
/// lifetime total is saved and synced.
class TasbihSession {
  TasbihSession({DhikrPreset? preset})
      : preset = preset ?? dhikrPresets.first,
        target = (preset ?? dhikrPresets.first).defaultTarget;

  DhikrPreset preset;
  int count = 0;

  /// 0 means no limit.
  int target;
  int rounds = 0;
  final List<int> _history = [];

  /// After-prayer tasbīḥ: 33, 33 and 34 of the first three presets in turn.
  bool sequence = false;
  int sequenceStep = 0;

  bool get canUndo => _history.isNotEmpty || count > 0;

  /// One tap. Returns true when it completed a round.
  bool increment() {
    _history.add(count);
    if (_history.length > 31) _history.removeAt(0);
    final next = count + 1;
    count = next;
    if (target > 0 && next >= target) {
      rounds++;
      if (sequence) {
        sequenceStep = (sequenceStep + 1) % 3;
        preset = dhikrPresets[sequenceStep];
        target = sequenceStep == 2 ? 34 : 33;
      }
      count = 0;
      return true;
    }
    return false;
  }

  void undo() {
    if (_history.isNotEmpty) {
      count = _history.removeLast();
    } else if (count > 0) {
      count--;
    }
  }

  void reset() {
    count = 0;
    rounds = 0;
    _history.clear();
  }

  void choose(DhikrPreset p) {
    preset = p;
    target = p.defaultTarget;
    count = 0;
    sequence = false;
  }

  void setGoal(int goal) {
    target = goal;
    count = 0;
    sequence = false;
  }

  void startAfterPrayer() {
    sequence = true;
    sequenceStep = 0;
    preset = dhikrPresets.first;
    target = 33;
    count = 0;
    rounds = 0;
  }
}

// ── Qur'an ───────────────────────────────────────────────────────────────────

/// Where you were and the verses read each day. Kept per device, as the
/// website keeps it per browser.
const quranProgressKey = 'quran_reading_progress_v1';

/// Reading logs and completed surahs (synced).
const quranTrackerKey = 'dhikrly_quran_tracker_v1';

SurahMeta? surahByNumber(int n) => n >= 1 && n <= allSurahs.length ? allSurahs[n - 1] : null;

/// The local date, as the reader's `localDateKey()`.
String localDateKey(DateTime local) =>
    '${local.year.toString().padLeft(4, '0')}-${local.month.toString().padLeft(2, '0')}-${local.day.toString().padLeft(2, '0')}';

class QuranProgress {
  const QuranProgress({required this.lastSurah, required this.lastAyah, required this.dailyVerses});

  final int? lastSurah;
  final int? lastAyah;
  final Map<String, List<String>> dailyVerses;

  int versesOn(String date) => dailyVerses[date]?.length ?? 0;

  static QuranProgress fromStored(Object? v) {
    final m = v is Map ? v : const {};
    final last = m['lastRead'];
    final daily = m['dailyVerses'];
    return QuranProgress(
      lastSurah: last is Map && last['surah'] is num ? (last['surah'] as num).toInt() : null,
      lastAyah: last is Map && last['ayah'] is num ? (last['ayah'] as num).toInt() : null,
      dailyVerses: {
        if (daily is Map)
          for (final e in daily.entries)
            if (e.key is String && e.value is List) e.key as String: (e.value as List).whereType<String>().toList(),
      },
    );
  }

  /// `recordRead`: this verse is where you are, and counts once for the day.
  /// Keeps the newest 30 days. Null when nothing changed.
  QuranProgress? read(int surah, int ayah, String date) {
    final key = '$surah:$ayah';
    final today = dailyVerses[date] ?? const <String>[];
    if (lastSurah == surah && lastAyah == ayah && today.contains(key)) return null;
    final daily = {
      ...dailyVerses,
      date: today.contains(key) ? today : [...today, key]
    };
    final kept = (daily.keys.toList()..sort()).reversed.take(30).toSet();
    return QuranProgress(
      lastSurah: surah,
      lastAyah: ayah,
      dailyVerses: {
        for (final k in daily.keys.toList()..sort())
          if (kept.contains(k)) k: daily[k]!,
      },
    );
  }

  Map<String, Object?> toStored() => {
        'lastRead': lastSurah == null ? null : {'surah': lastSurah, 'ayah': lastAyah},
        'dailyVerses': dailyVerses,
      };
}

/// The completed surahs in the tracker.
Set<int> completedSurahs(Object? tracker) {
  final c = tracker is Map ? tracker['completedSurahs'] : null;
  return {if (c is List) ...c.whereType<num>().map((n) => n.toInt())};
}

/// `addReadingLog` for the whole surah: a log at the front and the surah
/// marked complete. [id] is `ql_<ms>_<5 random>` as on the website.
Map<String, Object?> logWholeSurah(Object? tracker, int surahNumber, {required DateTime now, required String id}) {
  final m = tracker is Map ? tracker.cast<String, Object?>() : <String, Object?>{};
  final s = surahByNumber(surahNumber)!;
  final logs = m['logs'] is List ? List<Object?>.of(m['logs']! as List) : <Object?>[];
  final iso = now
      .toUtc()
      .toIso8601String()
      .replaceFirst(RegExp(r'\.\d+Z$'), '.${now.toUtc().millisecond.toString().padLeft(3, '0')}Z');
  logs.insert(0, {
    'id': id,
    'date': iso.substring(0, 10),
    'surahNumber': s.number,
    'surahName': s.englishName,
    'surahArabicName': s.name,
    'fromAyah': 1,
    'toAyah': s.numberOfAyahs,
    'ayahsCount': s.numberOfAyahs,
    'isCompletedSurah': true,
    'createdAt': iso,
  });
  final done = completedSurahs(m)..add(s.number);
  return {
    ...m,
    'completedSurahs': done.toList()..sort(),
    'logs': logs,
    'updatedAt': iso,
  };
}

/// One verse as the reader shows it.
class QuranVerse {
  const QuranVerse({
    required this.number,
    required this.arabic,
    required this.translation,
    this.transliteration,
    this.audio,
    this.page,
  });

  final int number;
  final String arabic;
  final String translation;
  final String? transliteration;
  final String? audio;
  final int? page;
}

/// The website's `/api/quran?resource=chapter` answer as verses: the Arabic
/// (quran-uthmani, Indo-Pak script where the website has it), [translation],
/// and the transliteration with its tags removed. Null when an edition is
/// missing, as the website reports it unavailable.
List<QuranVerse>? versesFromChapter(Object? editions,
    {String translation = 'en.sahih', String reciter = 'ar.alafasy'}) {
  if (editions is! List) return null;
  Map? find(String id) {
    for (final e in editions) {
      if (e is Map && e['edition'] is Map && (e['edition'] as Map)['identifier'] == id) return e;
    }
    return null;
  }

  final arabic = find('quran-uthmani');
  final translated = find(translation);
  if (arabic == null || translated == null) return null;
  final recitation = find(reciter);
  final translit = find('en.transliteration');
  List ayahs(Map? e) => e?['ayahs'] is List ? e!['ayahs'] as List : const [];
  String? textAt(Map? e, int i) {
    final a = ayahs(e);
    return i < a.length && a[i] is Map && (a[i] as Map)['text'] is String ? (a[i] as Map)['text'] as String : null;
  }

  final out = <QuranVerse>[];
  final list = ayahs(arabic);
  for (var i = 0; i < list.length; i++) {
    final a = list[i];
    if (a is! Map) continue;
    final rec = ayahs(recitation);
    final audio = i < rec.length && rec[i] is Map ? (rec[i] as Map)['audio'] : null;
    out.add(QuranVerse(
      number: (a['numberInSurah'] as num?)?.toInt() ?? i + 1,
      arabic: a['text'] is String ? a['text'] as String : '',
      translation: textAt(translated, i) ?? '',
      transliteration: textAt(translit, i)?.replaceAll(RegExp(r'<[^>]+>'), '').trim(),
      audio: audio is String ? audio : null,
      page: (a['page'] as num?)?.toInt(),
    ));
  }
  return out;
}

// ── Qur'an bookmarks and daily goal (lib/quran.ts) ───────────────────────────

const quranBookmarksKey = 'quran_bookmarks_v1';
const quranDailyGoalKey = 'quran_daily_goal_v1';
const defaultQuranDailyGoal = 10;

typedef QuranMark = ({int surah, int ayah, String createdAt});

List<QuranMark> bookmarksOf(Object? stored) => [
      if (stored is List)
        for (final b in stored)
          if (b is Map && b['surah'] is num && b['ayah'] is num)
            (
              surah: (b['surah'] as num).toInt(),
              ayah: (b['ayah'] as num).toInt(),
              createdAt: b['createdAt'] is String ? b['createdAt'] as String : '',
            ),
    ];

bool isBookmarked(Object? stored, int surah, int ayah) =>
    bookmarksOf(stored).any((b) => b.surah == surah && b.ayah == ayah);

/// The list with the verse added (newest first) or taken out.
List<Map<String, Object?>> toggleBookmark(Object? stored, int surah, int ayah, DateTime now) {
  final list = bookmarksOf(stored);
  final had = list.any((b) => b.surah == surah && b.ayah == ayah);
  final rest = [
    for (final b in list)
      if (!(b.surah == surah && b.ayah == ayah)) {'surah': b.surah, 'ayah': b.ayah, 'createdAt': b.createdAt},
  ];
  return had
      ? rest
      : [
          {'surah': surah, 'ayah': ayah, 'createdAt': now.toUtc().toIso8601String()},
          ...rest
        ];
}

int dailyGoalOf(Object? stored) => stored is num && stored > 0 ? stored.toInt() : defaultQuranDailyGoal;
