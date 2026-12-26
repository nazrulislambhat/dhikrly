import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/config.dart';
import '../data/app_storage.dart';

/// The daily list, shared with the website the way it shares it: on this
/// phone in dhikrly_daily_todos_v1, and in the account's user metadata
/// (daily_todos) when signed in.
class DailyList extends ChangeNotifier {
  DailyList(this._storage, {Stream<Set<String>>? applied, DateTime Function()? clock})
    : _clock = clock ?? DateTime.now {
    _list = DailyTodos.forDay(_storage.read(dailyTodosKey), _today());
    // The list also syncs through the account's change log (the website reads
    // the same key): a change from another device arrives here.
    _appliedSub = applied?.listen((keys) {
      if (!keys.contains(dailyTodosKey)) return;
      _list = DailyTodos.forDay(_storage.read(dailyTodosKey), _today());
      notifyListeners();
    });
    if (Config.hasBackend) {
      _authSub = Supabase.instance.client.auth.onAuthStateChange.listen((_) => _mergeRemote(), onError: (Object _) {});
      _mergeRemote();
    }
  }

  final AppStorage _storage;
  final DateTime Function() _clock;
  StreamSubscription<AuthState>? _authSub;
  StreamSubscription<Set<String>>? _appliedSub;
  late DailyTodos _list;

  String _today() {
    final d = _clock();
    return '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
  }

  /// Today's list; a new day starts fresh the first time it is read.
  DailyTodos get list {
    if (_list.date != _today()) _list = DailyTodos.forDay(_list.toJson(), _today());
    return _list;
  }

  void _mergeRemote() {
    final user = Supabase.instance.client.auth.currentUser;
    final remote = user?.userMetadata?['daily_todos'];
    if (remote == null) return;
    final merged = list.mergedWith(remote);
    if (merged.toJson().toString() == _list.toJson().toString()) return;
    _list = merged;
    _storage.write(dailyTodosKey, _list.toJson());
    notifyListeners();
  }

  void toggle(String id) => _save(list.toggled(id));
  void add(String title) => _save(list.withCustom(title, id: 'custom_${_clock().millisecondsSinceEpoch}'));
  void remove(String id) => _save(list.without(id));

  void _save(DailyTodos next) {
    _list = next;
    _storage.write(dailyTodosKey, next.toJson());
    notifyListeners();
    if (!Config.hasBackend) return;
    final auth = Supabase.instance.client.auth;
    if (auth.currentUser == null) return;
    unawaited(
      auth
          .updateUser(
            UserAttributes(
              data: {'daily_todos': next.toJson(), 'daily_todos_updated_at': DateTime.now().toUtc().toIso8601String()},
            ),
          )
          .then((_) {}, onError: (Object e) => debugPrint('Could not sync the daily list: $e')),
    );
  }

  @override
  void dispose() {
    unawaited(_authSub?.cancel());
    unawaited(_appliedSub?.cancel());
    super.dispose();
  }
}
