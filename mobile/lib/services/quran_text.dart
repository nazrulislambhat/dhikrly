import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import '../data/app_storage.dart';

const quranTranslation = 'en.sahih';

/// The reciter the website plays by default, and the one saved offline.
const quranReciter = 'ar.alafasy';

/// The reciters the website's Qur'an API offers verse by verse.
const quranReciters = <({String id, String name})>[
  (id: 'ar.alafasy', name: 'Mishary Rashid Alafasy'),
  (id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary'),
  (id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi'),
  (id: 'ar.abdurrahmaansudais', name: 'Abdul Rahman Al-Sudais'),
  (id: 'ar.abdulbasitmurattal', name: 'Abdul Basit Abdul Samad'),
];

const _reciterKey = 'dhikrly_app_quran_reciter_v1';

/// The reciter chosen on this phone.
String chosenReciter(AppStorage storage) {
  final r = storage.store.get(_reciterKey);
  return quranReciters.any((x) => x.id == r) ? r! : quranReciter;
}

void chooseReciter(AppStorage storage, String id) => storage.store.set(_reciterKey, id);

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
  if (phoneOnly) return null;
  final url = Uri.parse(
    '${Config.webBase}/api/quran?resource=chapter&number=$surah'
    '&translation=$quranTranslation&reciter=$reciter&includeTransliteration=true',
  );
  final res = await http.get(url).timeout(const Duration(seconds: 20));
  final verses = res.statusCode == 200 ? versesFromChapter(jsonDecode(res.body), reciter: reciter) : null;
  if (verses == null || verses.isEmpty) return null;
  storage.store.set(key, res.body);
  return verses;
}

/// Whether the surah's text is on the phone.
bool chapterSaved(AppStorage storage, int surah) => storage.store.get(_cacheKey(surah)) != null;

/// Forgets the saved text of [surah].
void forgetChapter(AppStorage storage, int surah) => storage.store.remove(_cacheKey(surah));
