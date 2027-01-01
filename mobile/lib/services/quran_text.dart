import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import '../data/app_storage.dart';

const quranTranslation = 'en.sahih';

/// The reciter the website plays by default.
const quranReciter = 'ar.alafasy';

/// The reciters the website's Qur'an API offers verse by verse.
const quranReciters = <({String id, String name})>[
  (id: 'ar.alafasy', name: 'Mishary Rashid Alafasy'),
  (id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary'),
  (id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi'),
  (id: 'ar.abdurrahmaansudais', name: 'Abdul Rahman Al-Sudais'),
  (id: 'ar.abdulbasitmurattal', name: 'Abdul Basit Abdul Samad'),
  (id: 'ar.mahermuaiqly', name: 'Maher Al Muaiqly'),
];

const _reciterKey = 'dhikrly_app_quran_reciter_v1';

/// The reader's settings shared with the website (quran_settings_v1), where
/// the reciter is kept, so a choice made on either shows on both.
const quranSettingsKey = 'quran_settings_v1';

String chosenReciter(AppStorage storage) {
  final s = storage.read(quranSettingsKey);
  final shared = s is Map ? s['reciter'] : null;
  if (shared is String && quranReciters.any((r) => r.id == shared)) return shared;
  final r = storage.store.get(_reciterKey);
  return quranReciters.any((x) => x.id == r) ? r! : quranReciters.first.id;
}

void chooseReciter(AppStorage storage, String id) {
  final s = storage.read(quranSettingsKey);
  storage.write(quranSettingsKey, {if (s is Map) ...s.cast<String, Object?>(), 'reciter': id});
  storage.store.set(_reciterKey, id);
  onReciterChosen?.call(id);
}

/// Told when the reciter changes, so offline downloads follow it.
void Function(String id)? onReciterChosen;

/// How the reader shows the Qur'an, shared with the website's reader through
/// quran_settings_v1: Arabic and translation sizes (in the website's pixels)
/// and whether the translation and transliteration show.
class QuranPrefs {
  const QuranPrefs({
    this.arabicSize = 32,
    this.translationSize = 15,
    this.showTranslation = true,
    this.showTransliteration = true,
    this.pages = false,
    this.mushafPage,
    this.wordByWord = true,
    this.highlightWords = true,
    this.followRecitation = true,
    this.mushafTranslation = false,
    this.mushafTransliteration = false,
    this.mushafNoteSize = 14,
  });

  final double arabicSize;
  final double translationSize;
  final bool showTranslation;
  final bool showTransliteration;

  /// Read page by page, as in a printed muṣḥaf (the website's "Pages").
  final bool pages;

  /// The muṣḥaf page last open, 1 to 604.
  final int? mushafPage;

  /// Each word's meaning under it.
  final bool wordByWord;

  /// The word the reciter is saying is marked.
  final bool highlightWords;

  /// The reader keeps the verse being recited on screen.
  final bool followRecitation;

  /// Each verse's translation under it on the muṣḥaf page. Off keeps pages Arabic only.
  final bool mushafTranslation;

  /// Each verse's transliteration under it on the muṣḥaf page.
  final bool mushafTransliteration;

  /// Size of that text on the page, 12 to 18.
  final double mushafNoteSize;

  static const arabicSizes = [24.0, 28.0, 32.0, 36.0, 40.0, 44.0];
  static const translationSizes = [13.0, 15.0, 17.0, 19.0];

  /// The current choice, for every open reader.
  static final current = ValueNotifier<QuranPrefs>(const QuranPrefs());

  static QuranPrefs load(AppStorage storage) {
    final v = storage.read(quranSettingsKey);
    final m = v is Map ? v : const {};
    double num0(Object? x, double d) => x is num && x > 8 && x < 80 ? x.toDouble() : d;
    final p = QuranPrefs(
      arabicSize: num0(m['arabicFontSize'], 32),
      translationSize: num0(m['translationFontSize'], 15),
      showTranslation: m['showTranslation'] != false,
      showTransliteration: m['showTransliteration'] != false,
      pages: m['viewMode'] == 'mushaf',
      wordByWord: m['showWordByWord'] != false,
      highlightWords: m['highlightWords'] != false,
      followRecitation: m['followRecitation'] != false,
      mushafTranslation: m['mushafTranslation'] == true,
      mushafTransliteration: m['mushafTransliteration'] == true,
      mushafNoteSize:
          m['mushafNoteSize'] is num && (m['mushafNoteSize'] as num) >= 12 && (m['mushafNoteSize'] as num) <= 18
          ? (m['mushafNoteSize'] as num).toDouble()
          : 14,
      mushafPage: m['mushafPage'] is int && (m['mushafPage'] as int) >= 1 && (m['mushafPage'] as int) <= 604
          ? m['mushafPage'] as int
          : null,
    );
    current.value = p;
    return p;
  }

  static void save(AppStorage storage, Map<String, Object?> fields) {
    final v = storage.read(quranSettingsKey);
    storage.write(quranSettingsKey, {if (v is Map) ...v.cast<String, Object?>(), ...fields});
    load(storage);
  }

  /// The phone's size for the Arabic: the website's 32px reads as 28 here.
  double get arabicPhone => arabicSize * 0.875;
}

String reciterName(String id) => quranReciters.firstWhere((x) => x.id == id, orElse: () => quranReciters.first).name;

String _cacheKey(int surah, [String reciter = quranReciter]) => reciter == quranReciter
    ? 'dhikrly_quran_chapter_${surah}_${quranTranslation}_v1'
    : 'dhikrly_quran_chapter_${surah}_${quranTranslation}_${reciter}_v1';

/// A surah's text, translation and recitation addresses, from the phone when
/// it has been opened or saved before, otherwise from the website's Qur'an API
/// (and then kept on the phone). Null when it can't be had.
Future<List<QuranVerse>?> loadChapter(
  AppStorage storage,
  int surah, {
  bool phoneOnly = false,
  String reciter = quranReciter,
}) async {
  final key = _cacheKey(surah, reciter);
  final cached = storage.store.get(key);
  if (cached != null) {
    try {
      final v = versesFromChapter(jsonDecode(cached), reciter: reciter);
      if (v != null && v.isNotEmpty) return v;
    } on FormatException {
      storage.store.remove(key);
    }
  }
  // The text is the same for every reciter, so offline, a copy saved with
  // another reciter still shows it (the recitation then comes from the
  // phone's downloads, when there are any).
  List<QuranVerse>? savedWithAnother() {
    for (final r in quranReciters) {
      if (r.id == reciter) continue;
      final other = storage.store.get(_cacheKey(surah, r.id));
      if (other == null) continue;
      try {
        final v = versesFromChapter(jsonDecode(other), reciter: reciter);
        if (v != null && v.isNotEmpty) return v;
      } on FormatException {
        continue;
      }
    }
    return null;
  }

  if (phoneOnly) return savedWithAnother();
  final url = Uri.parse(
    '${Config.webBase}/api/quran?resource=chapter&number=$surah'
    '&translation=$quranTranslation&reciter=$reciter&includeTransliteration=true',
  );
  final http.Response res;
  try {
    res = await http.get(url).timeout(const Duration(seconds: 20));
  } catch (_) {
    final saved = savedWithAnother();
    if (saved != null) return saved;
    rethrow;
  }
  final verses = res.statusCode == 200 ? versesFromChapter(jsonDecode(res.body), reciter: reciter) : null;
  if (verses == null || verses.isEmpty) return savedWithAnother();
  storage.store.set(key, res.body);
  return verses;
}

/// Whether the surah's text is on the phone.
bool chapterSaved(AppStorage storage, int surah) => storage.store.get(_cacheKey(surah)) != null;

/// Forgets the saved text of [surah].
void forgetChapter(AppStorage storage, int surah) => storage.store.remove(_cacheKey(surah));

/// A word's place in a verse's recitation: its position (1-based, as
/// Quran.com counts words) and when it starts and ends, as fractions of the
/// verse's audio. From the website's /api/quran?resource=segments.
typedef WordTiming = ({int word, double from, double to});

final _segmentMemo = <String, Map<int, List<WordTiming>>>{};

/// The word timings of every verse in [surah] for [reciter]; empty when the
/// website has none (then words are timed by their length).
Future<Map<int, List<WordTiming>>> loadWordTimings(AppStorage storage, int surah, String reciter) async {
  final key = 'dhikrly_quran_segments_${surah}_${reciter}_v1';
  final memo = _segmentMemo[key];
  if (memo != null) return memo;
  Map<int, List<WordTiming>> parse(String body) {
    final out = <int, List<WordTiming>>{};
    final segs = (jsonDecode(body) as Map)['segments'];
    if (segs is! Map) return out;
    segs.forEach((k, v) {
      final ayah = int.tryParse('$k');
      if (ayah == null || v is! List) return;
      out[ayah] = [
        for (final t in v)
          if (t is List && t.length >= 3 && t[0] is num && t[1] is num && t[2] is num)
            (word: (t[0] as num).toInt(), from: (t[1] as num).toDouble(), to: (t[2] as num).toDouble()),
      ];
    });
    return out;
  }

  final cached = storage.store.get(key);
  if (cached != null) {
    try {
      return _segmentMemo[key] = parse(cached);
    } catch (_) {}
  }
  try {
    final res = await http
        .get(Uri.parse('${Config.webBase}/api/quran?resource=segments&number=$surah&reciter=$reciter'))
        .timeout(const Duration(seconds: 12));
    if (res.statusCode != 200) return const {};
    final parsed = parse(res.body);
    if (parsed.isNotEmpty) storage.store.set(key, res.body);
    return _segmentMemo[key] = parsed;
  } catch (_) {
    return const {};
  }
}

final _wordsMemo = <int, Map<int, List<VerseWord>>>{};

/// Each verse's words with their meanings, for [surah]: from the phone once
/// loaded, otherwise from the website's word-by-word data. Empty when neither
/// is there; the reader then shows the verse's text without meanings.
Map<int, List<VerseWord>>? cachedChapterWords(int surah) => _wordsMemo[surah];

Future<Map<int, List<VerseWord>>> loadChapterWords(AppStorage storage, int surah) async {
  final memo = _wordsMemo[surah];
  if (memo != null) return memo;
  final key = 'dhikrly_quran_words_${surah}_v1';
  final cached = storage.store.get(key);
  if (cached != null) {
    try {
      final parsed = chapterWords(jsonDecode(cached));
      if (parsed.isNotEmpty) return _wordsMemo[surah] = parsed;
    } catch (_) {}
  }
  try {
    final res = await http
        .get(Uri.parse('${Config.webBase}/api/quran?resource=wbw&number=$surah'))
        .timeout(const Duration(seconds: 20));
    if (res.statusCode != 200) return const {};
    final parsed = chapterWords(jsonDecode(res.body));
    if (parsed.isNotEmpty) {
      storage.store.set(key, res.body);
      _wordsMemo[surah] = parsed;
    }
    return parsed;
  } catch (_) {
    return const {};
  }
}

final _verseEnd = RegExp(r'^[۝۞﴿﴾\d٠-٩۰-۹\s]+$');
final _waqf = RegExp(r'^[\u0615-\u061E\u06D6-\u06ED]+$');

/// A verse's Arabic as the words the reciter says (lib/quranWordSync.ts
/// tokenizeArabicWords): stop marks stay with the word before them.
List<String> spokenWords(String arabic) {
  final words = <String>[];
  for (final tok in arabic.trim().split(RegExp(r'\s+'))) {
    if (tok.isEmpty || _verseEnd.hasMatch(tok)) continue;
    if (_waqf.hasMatch(tok) && words.isNotEmpty) {
      words[words.length - 1] = '${words.last} $tok';
      continue;
    }
    words.add(tok);
  }
  return words;
}

/// Which word (0-based in [words]) is being said at [ratio] of the verse's
/// audio: from [timings] when there are any, otherwise by each word's length.
int wordAt(double ratio, List<String> words, List<WordTiming>? timings, {int offset = 0}) {
  if (words.isEmpty) return 0;
  if (timings != null && timings.isNotEmpty) {
    var pos = timings.first.word;
    for (final t in timings) {
      if (ratio >= t.from && ratio <= t.to) {
        pos = t.word;
        break;
      }
      if (ratio >= t.from) pos = t.word;
    }
    return (pos - 1 + offset).clamp(0, words.length - 1);
  }
  final weights = [
    for (final w in words) w.replaceAll(RegExp(r'[\u0610-\u061E\u064B-\u065F\u0670\u06D6-\u06ED\s]'), '').length + 1,
  ];
  final total = weights.fold(0, (a, b) => a + b);
  final progress = ((ratio - 0.03) / 0.83).clamp(0.0, 0.9999) * total;
  var acc = 0;
  for (var i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (progress < acc) return i;
  }
  return words.length - 1;
}
