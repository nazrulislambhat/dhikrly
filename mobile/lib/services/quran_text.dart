import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import '../data/app_storage.dart';

const quranTranslation = 'en.sahih';
const quranReciter = 'ar.alafasy';

String _cacheKey(int surah) => 'dhikrly_quran_chapter_${surah}_${quranTranslation}_v1';

/// A surah's text, translation and recitation addresses, from the phone when
/// it has been opened or saved before, otherwise from the website's Qur'an API
/// (and then kept on the phone). Null when it can't be had.
Future<List<QuranVerse>?> loadChapter(AppStorage storage, int surah, {bool phoneOnly = false}) async {
  final cached = storage.store.get(_cacheKey(surah));
  if (cached != null) {
    try {
      final v = versesFromChapter(jsonDecode(cached));
      if (v != null && v.isNotEmpty) return v;
    } on FormatException {
      storage.store.remove(_cacheKey(surah));
    }
  }
  if (phoneOnly) return null;
  final url = Uri.parse(
    '${Config.webBase}/api/quran?resource=chapter&number=$surah'
    '&translation=$quranTranslation&reciter=$quranReciter&includeTransliteration=true',
  );
  final res = await http.get(url).timeout(const Duration(seconds: 20));
  final verses = res.statusCode == 200 ? versesFromChapter(jsonDecode(res.body)) : null;
  if (verses == null || verses.isEmpty) return null;
  storage.store.set(_cacheKey(surah), res.body);
  return verses;
}

/// Whether the surah's text is on the phone.
bool chapterSaved(AppStorage storage, int surah) => storage.store.get(_cacheKey(surah)) != null;

/// Forgets the saved text of [surah].
void forgetChapter(AppStorage storage, int surah) => storage.store.remove(_cacheKey(surah));
