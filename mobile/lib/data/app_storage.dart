import 'dart:async';

import 'package:dhikrly_core/sync.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// The phone's version of the website's localStorage: the same keys, holding
/// the same text. Reads are instant (SharedPreferences keeps them in memory);
/// writes are saved in the background.
class PrefsStore implements KeyValueStore {
  PrefsStore(this._prefs);

  final SharedPreferences _prefs;

  @override
  String? get(String key) => _prefs.getString(key);

  @override
  void set(String key, String value) => unawaited(_prefs.setString(key, value));

  @override
  void remove(String key) => unawaited(_prefs.remove(key));

  @override
  Iterable<String> get keys => _prefs.getKeys();
}

/// What screens read and write. Writes to a synced key go through the sync
/// engine, which turns them into ops for the account's other devices.
class AppStorage {
  AppStorage(SharedPreferences prefs) : store = PrefsStore(prefs), _prefs = prefs;

  final PrefsStore store;
  final SharedPreferences _prefs;
  SyncEngine? _engine;

  /// Set while signed in.
  set engine(SyncEngine? e) => _engine = e;

  /// The stored text, as localStorage.getItem.
  String? getRaw(String key) => _prefs.getString(key);

  /// The stored value parsed as the website would, or [undefined].
  Object? read(String key) {
    final spec = specFor(key);
    final e = _engine;
    // Only synced keys go through the engine: it returns other keys as raw
    // text, which made settings such as the prayer-times location look unset
    // while signed in.
    if (e != null && spec != null) return e.read(key);
    final raw = _prefs.getString(key);
    if (spec != null) return parseStored(raw, spec);
    if (raw == null) return undefined;
    try {
      return jsParse(raw);
    } on FormatException {
      return raw;
    }
  }

  /// Save a value the person changed. Pass [undefined] to remove it.
  void write(String key, Object? value) {
    final e = _engine;
    if (e != null) {
      e.write(key, value);
      return;
    }
    if (isUndefined(value)) {
      store.remove(key);
      return;
    }
    final spec = specFor(key);
    store.set(key, spec != null ? serialize(value, spec) : (value is String ? value : jsStringify(value)));
  }
}
