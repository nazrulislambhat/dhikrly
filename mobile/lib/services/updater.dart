import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart' show AppLifecycleListener, WidgetsBinding, AppLifecycleState;
import 'package:flutter/services.dart' show rootBundle;
import 'package:shared_preferences/shared_preferences.dart';

import '../core/config.dart';
import 'phone.dart';

/// The list of changes that came with this copy of the app.
Future<List<WhatsNew>> installedNotes() async => WhatsNew.parse(await rootBundle.loadString('assets/whats_new.json'));

enum UpdateStep { idle, downloading, ready, failed }

/// Finds newer builds on GitHub and hands them to Android to install, as
/// TickPocket does. Only in copies installed from GitHub: the Play Store
/// updates its own.
///
/// The download keeps going with the app in the background, under the same
/// notification as Qur'an downloads, and carries on from where it stopped if
/// it was cut off. Android won't open its installer over another app, so a
/// download that finishes in the background opens it when Dhikrly is back.
class Updater extends ChangeNotifier {
  Updater(this._prefs, {int? build, Future<String> Function()? feed})
    : _build = build ?? Config.build,
      _feed = feed ?? _download;

  final SharedPreferences _prefs;
  final int _build;
  final Future<String> Function() _feed;

  /// The newer build, if there is one.
  AppUpdate? available;
  UpdateStep step = UpdateStep.idle;
  double progress = 0;

  /// This is the first time a new build has been opened.
  bool justUpdated = false;
  bool _hidden = false;
  bool _gone = false;
  bool _installOnReturn = false;
  AppLifecycleListener? _life;
  DateTime? _checked;

  /// Whether the banner should show.
  bool get wantsBanner => justUpdated || (available != null && !_hidden);

  Future<void> start() async {
    if (_build == 0) return;
    final last = _prefs.getInt('dhikrly_last_build');
    if (last != _build) {
      justUpdated = last != null && last < _build;
      await _prefs.setInt('dhikrly_last_build', _build);
      notifyListeners();
    }
    unawaited(_tidy());
    _life ??= AppLifecycleListener(onResume: _back);
    // The phone may still be getting online.
    for (final wait in const [0, 5, 30, 120]) {
      await Future<void>.delayed(Duration(seconds: wait));
      if (_gone || await check()) return;
    }
  }

  @override
  void dispose() {
    _gone = true;
    _life?.dispose();
    super.dispose();
  }

  /// Asks GitHub, at most every few hours unless someone taps. Returns false
  /// when there was no answer.
  Future<bool> check({bool now = false}) async {
    if (_build == 0 || step == UpdateStep.downloading) return true;
    if (now) _installOnReturn = false;
    final last = _checked;
    if (!now && last != null && DateTime.now().difference(last) < const Duration(hours: 6)) return true;
    try {
      final found = AppUpdate.parse(await _feed());
      _checked = DateTime.now();
      if (found.build <= _build) {
        available = null;
      } else if (found.build != available?.build) {
        available = found;
        step = UpdateStep.idle;
        _hidden = _prefs.getInt('dhikrly_update_later') == found.build;
        if (await _finished(found) != null) step = UpdateStep.ready;
      }
      notifyListeners();
      return true;
    } catch (e) {
      debugPrint('Could not check for an update: $e');
      return false;
    }
  }

  /// Puts the banner away. The update stays in More.
  Future<void> dismiss() async {
    if (justUpdated) {
      justUpdated = false;
      notifyListeners();
      return;
    }
    _hidden = true;
    notifyListeners();
    if (available case final u?) await _prefs.setInt('dhikrly_update_later', u.build);
  }

  /// Downloads if needed, then opens Android's installer, at once or when
  /// Dhikrly is back on screen.
  Future<void> install() async {
    final update = available;
    if (update == null || step == UpdateStep.downloading) return;
    _hidden = false;
    _installOnReturn = false;
    try {
      var file = await _finished(update);
      if (file == null) {
        step = UpdateStep.downloading;
        progress = 0;
        notifyListeners();
        try {
          file = await _fetch(update);
        } catch (_) {
          unawaited(Phone.downloadDone(by: 'update'));
          rethrow;
        }
        unawaited(Phone.downloadDone(by: 'update', finished: _onScreen ? null : 'Dhikrly ${update.version} is ready'));
      }
      if (_onScreen) {
        step = await Phone.install(file.path) ? UpdateStep.ready : UpdateStep.failed;
      } else {
        step = UpdateStep.ready;
        _installOnReturn = true;
      }
    } catch (e) {
      debugPrint('Could not download the update: $e');
      step = UpdateStep.failed;
    }
    notifyListeners();
  }

  static bool get _onScreen => WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed;

  /// Back on screen: open the installer for an update that finished meanwhile.
  Future<void> _back() async {
    if (!_installOnReturn) return;
    _installOnReturn = false;
    unawaited(Phone.downloadNoteClear());
    final update = available;
    final file = update == null ? null : await _finished(update);
    if (file == null || _gone) return;
    if (!await Phone.install(file.path)) step = UpdateStep.failed;
    notifyListeners();
  }

  static Future<Directory> _folder() async {
    final dir = await Phone.filesDir();
    if (dir == null) throw const FileSystemException('No folder for updates');
    return Directory('$dir/updates').create(recursive: true);
  }

  Future<File> _place(AppUpdate u) async => File('${(await _folder()).path}/dhikrly-${u.build}.apk');

  /// The downloaded file, if it is all there.
  Future<File?> _finished(AppUpdate u) async {
    try {
      final f = await _place(u);
      return f.existsSync() && f.lengthSync() == u.size ? f : null;
    } catch (_) {
      return null;
    }
  }

  /// Downloads into a .part file, carrying on from what is already there.
  Future<File> _fetch(AppUpdate u) async {
    final place = await _place(u);
    final part = File('${place.path}.part');
    var got = part.existsSync() ? part.lengthSync() : 0;
    if (got > u.size) {
      part.deleteSync();
      got = 0;
    }
    final client = HttpClient()..connectionTimeout = _patience;
    IOSink? out;
    try {
      final request = await client.getUrl(u.url);
      if (got > 0) request.headers.set(HttpHeaders.rangeHeader, 'bytes=$got-');
      final response = await request.close();
      if (got > 0 && response.statusCode == 200) {
        got = 0; // The server sent the whole file again.
      } else if (response.statusCode != 200 && response.statusCode != 206) {
        throw HttpException('Status ${response.statusCode}', uri: u.url);
      }
      out = part.openWrite(mode: got > 0 ? FileMode.append : FileMode.write);
      var shown = -1;
      void show() {
        final percent = got * 100 ~/ u.size;
        if (percent == shown) return;
        shown = percent;
        progress = (got / u.size).clamp(0, 1);
        notifyListeners();
        unawaited(
          Phone.downloadProgress(
            'Downloading Dhikrly ${u.version}',
            got ~/ 1024,
            u.size ~/ 1024,
            text: '$percent%, ${_mb(got)} of ${u.megabytes}',
            by: 'update',
          ),
        );
      }

      show();
      await for (final chunk in response.timeout(_patience)) {
        out.add(chunk);
        got += chunk.length;
        show();
      }
      await out.close();
      if (got != u.size) throw HttpException('Only $got bytes', uri: u.url);
      return await part.rename(place.path);
    } finally {
      await out?.close();
      client.close(force: true);
    }
  }

  static String _mb(int bytes) => '${(bytes / 1e6).round()} MB';

  static const _patience = Duration(seconds: 30);

  static Future<String> _download() async {
    final client = HttpClient()..connectionTimeout = _patience;
    try {
      return await () async {
        final response = await (await client.getUrl(Uri.parse(Config.updateFeed))).close();
        if (response.statusCode != 200) throw HttpException('Status ${response.statusCode}');
        return response.transform(utf8.decoder).join();
      }().timeout(_patience);
    } finally {
      client.close(force: true);
    }
  }

  /// Removes downloads that are already installed.
  Future<void> _tidy() async {
    try {
      for (final f in (await _folder()).listSync().whereType<File>()) {
        // A .part of a newer build is kept, so its download carries on.
        final n = RegExp(r'dhikrly-(\d+)\.apk').firstMatch(f.path)?[1];
        if (n == null || int.parse(n) <= _build) await f.delete();
      }
    } catch (e) {
      debugPrint('Could not tidy old updates: $e');
    }
  }
}
