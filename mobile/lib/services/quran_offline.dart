import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../data/app_storage.dart';
import 'phone.dart';
import 'quran_text.dart';

/// What is being downloaded right now.
class OfflineJob {
  OfflineJob(this.label, this.total);

  final String label;
  final int total;
  int done = 0;
  int failed = 0;
  bool cancelled = false;

  double get progress => total == 0 ? 1 : done / total;
}

/// The Qur'an kept on the phone: each surah's text and translation, and each
/// verse's recitation as a file, so the reader and the player work with no
/// connection. Files live in the app's own folder (quran/<reciter>/SSS/AAA.mp3);
/// a list of how many verses each surah has saved is kept on this phone only.
class QuranOffline extends ChangeNotifier {
  QuranOffline._(this.storage);

  static QuranOffline? _instance;
  static QuranOffline get instance => _instance!;

  /// Call once at start, before the reader opens.
  static Future<QuranOffline> init(AppStorage storage) async {
    final o = _instance ??= QuranOffline._(storage);
    final dir = await Phone.filesDir();
    if (dir != null) o._root = '$dir/quran/$quranReciter';
    o._counts = _readCounts(storage.store.get(_countsKey));
    return o;
  }

  static const _countsKey = 'dhikrly_offline_quran_v1';

  final AppStorage storage;
  String? _root;
  Map<int, int> _counts = {};
  OfflineJob? job;
  String? error;

  bool get available => _root != null;

  static Map<int, int> _readCounts(String? raw) {
    if (raw == null) return {};
    try {
      final m = jsonDecode(raw) as Map;
      return {for (final e in m.entries) int.parse('${e.key}'): (e.value as num).toInt()};
    } catch (_) {
      return {};
    }
  }

  void _saveCounts() =>
      storage.store.set(_countsKey, jsonEncode({for (final e in _counts.entries) '${e.key}': e.value}));

  String _path(int surah, int ayah) =>
      '$_root/${surah.toString().padLeft(3, '0')}/${ayah.toString().padLeft(3, '0')}.mp3';

  /// Verses of [surah] saved on the phone.
  int savedIn(int surah) => _counts[surah] ?? 0;

  bool surahSaved(int surah) => savedIn(surah) >= (surahByNumber(surah)?.numberOfAyahs ?? 1 << 30);

  /// Saved verses inside juz' [juz] (counts whole saved surahs exactly, and
  /// partly saved ones by checking the files).
  int savedInJuz(int juz) {
    var n = 0;
    for (final g in juzSegments(juz)) {
      final len = g.to - g.from + 1;
      if (surahSaved(g.surah)) {
        n += len;
      } else if (savedIn(g.surah) > 0 && _root != null) {
        for (var a = g.from; a <= g.to; a++) {
          if (File(_path(g.surah, a)).existsSync()) n++;
        }
      }
    }
    return n;
  }

  int get savedVerses => _counts.values.fold(0, (a, b) => a + b);

  /// The recitation file for a verse, when it's on the phone.
  String? localAudio(int surah, int ayah) {
    if (_root == null || savedIn(surah) == 0) return null;
    final p = _path(surah, ayah);
    return File(p).existsSync() ? p : null;
  }

  /// The space the saved recitations take, in bytes.
  Future<int> bytesUsed() async {
    final root = _root;
    if (root == null) return 0;
    final d = Directory(root);
    if (!await d.exists()) return 0;
    var total = 0;
    await for (final f in d.list(recursive: true, followLinks: false)) {
      if (f is File) total += await f.length();
    }
    return total;
  }

  Future<void> saveSurah(int surah) {
    final m = surahByNumber(surah)!;
    return _download(m.englishName, [(surah: surah, from: 1, to: m.numberOfAyahs)]);
  }

  Future<void> saveJuz(int juz) => _download('Juzʾ $juz', juzSegments(juz));

  Future<void> saveAll() => _download('The whole Qur’an', [
    for (var s = 1; s <= 114; s++) (surah: s, from: 1, to: surahByNumber(s)!.numberOfAyahs),
  ]);

  void cancel() {
    job?.cancelled = true;
    notifyListeners();
  }

  Future<void> _download(String label, List<JuzSegment> segments) async {
    if (job != null) return;
    if (_root == null) {
      error = 'This phone didn’t give Dhikrly a folder to save into.';
      notifyListeners();
      return;
    }
    error = null;
    final total = segments.fold(0, (n, g) => n + g.to - g.from + 1);
    final j = job = OfflineJob(label, total);
    notifyListeners();
    final client = http.Client();
    try {
      for (final g in segments) {
        if (j.cancelled) break;
        List<QuranVerse>? verses;
        try {
          verses = await loadChapter(storage, g.surah);
        } catch (_) {
          verses = null;
        }
        if (verses == null) {
          j.failed += g.to - g.from + 1;
          j.done += g.to - g.from + 1;
          notifyListeners();
          continue;
        }
        final byNumber = {for (final v in verses) v.number: v.audio};
        final queue = [for (var a = g.from; a <= g.to; a++) a];
        Future<void> worker() async {
          while (queue.isNotEmpty && !j.cancelled) {
            final a = queue.removeAt(0);
            final ok = await _fetch(client, g.surah, a, byNumber[a]);
            if (!ok) j.failed++;
            j.done++;
            notifyListeners();
          }
        }

        await Future.wait([for (var i = 0; i < 4; i++) worker()]);
        _recount(g.surah, verses.length);
      }
    } finally {
      client.close();
      _saveCounts();
      if (j.failed > 0 && !j.cancelled) {
        error =
            '${j.failed} ${j.failed == 1 ? 'verse' : 'verses'} of $label didn’t download. Try again to fetch the rest.';
      }
      job = null;
      notifyListeners();
    }
  }

  /// Saves one verse's recitation; true when it's on the phone.
  Future<bool> _fetch(http.Client client, int surah, int ayah, String? url) async {
    final path = _path(surah, ayah);
    final file = File(path);
    if (await file.exists()) return true;
    if (url == null) return false;
    try {
      final res = await client.get(Uri.parse(url)).timeout(const Duration(seconds: 40));
      if (res.statusCode != 200 || res.bodyBytes.length < 256) return false;
      await file.parent.create(recursive: true);
      final part = File('$path.part');
      await part.writeAsBytes(res.bodyBytes, flush: true);
      await part.rename(path);
      return true;
    } catch (_) {
      return false;
    }
  }

  void _recount(int surah, int verses) {
    var n = 0;
    for (var a = 1; a <= verses; a++) {
      if (File(_path(surah, a)).existsSync()) n++;
    }
    if (n == 0) {
      _counts.remove(surah);
    } else {
      _counts[surah] = n;
    }
  }

  Future<void> deleteSurah(int surah) async {
    final root = _root;
    if (root != null) {
      final d = Directory('$root/${surah.toString().padLeft(3, '0')}');
      if (await d.exists()) await d.delete(recursive: true);
    }
    _counts.remove(surah);
    _saveCounts();
    notifyListeners();
  }

  Future<void> deleteJuz(int juz) async {
    for (final g in juzSegments(juz)) {
      for (var a = g.from; a <= g.to; a++) {
        final f = File(_path(g.surah, a));
        if (await f.exists()) await f.delete();
      }
      _recount(g.surah, surahByNumber(g.surah)!.numberOfAyahs);
    }
    _saveCounts();
    notifyListeners();
  }

  Future<void> deleteAll() async {
    final root = _root;
    if (root != null) {
      final d = Directory(root);
      if (await d.exists()) await d.delete(recursive: true);
    }
    _counts = {};
    _saveCounts();
    notifyListeners();
  }
}
