import 'dart:async';

import 'package:dhikrly_core/sync.dart';
import 'package:flutter/widgets.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/config.dart';
import '../data/app_storage.dart';
import '../data/supabase_backend.dart';
import '../services/problems.dart';
import '../theme/appearance.dart';

/// The signed-in person, if any, and the sync that runs while they are.
///
/// The app works without an account, as the website does. Signed in, it joins
/// the same account's change log as the website: a change on either shows on
/// the other within a second or so.
class AppSession extends ChangeNotifier with WidgetsBindingObserver {
  AppSession({required this.storage, required this.appearance});

  final AppStorage storage;
  final AppearanceController appearance;

  SyncEngine? _engine;
  StreamSubscription<AuthState>? _authSub;
  StreamSubscription<Set<String>>? _appliedSub;
  StreamSubscription<SyncState>? _stateSub;
  final _applied = StreamController<Set<String>>.broadcast();

  User? get user => Config.hasBackend ? Supabase.instance.client.auth.currentUser : null;
  bool get signedIn => user != null;
  SyncState? get syncState => _engine?.state;

  /// Keys another device changed; screens showing them read them again.
  Stream<Set<String>> get applied => _applied.stream;

  GoTrueClient get _auth => Supabase.instance.client.auth;

  Future<void> start() async {
    if (!Config.hasBackend) return;
    WidgetsBinding.instance.addObserver(this);
    _authSub = _auth.onAuthStateChange.listen((_) => unawaited(_follow()), onError: (Object _) => unawaited(_follow()));
    await _follow();
  }

  String? _syncingFor;
  Future<void> _queue = Future.value();

  /// One change of account at a time: two auth events close together must not
  /// start two syncs for the same person.
  Future<void> _follow() => _queue = _queue.then((_) => _followNow()).catchError((Object e, StackTrace st) {
    Problems.record(e, st);
  });

  Future<void> _followNow() async {
    final id = user?.id;
    if (id == null) {
      await _stopSync();
    } else if (_syncingFor != id) {
      await _stopSync();
      _syncingFor = id;
      final engine = SyncEngine(store: storage.store, backend: SupabaseSyncBackend(Supabase.instance.client));
      _engine = engine;
      storage.engine = engine;
      _appliedSub = engine.applied.listen((keys) {
        if (keys.contains(settingsKey) || keys.contains(accentKey)) appearance.reload();
        _applied.add(keys);
      });
      _stateSub = engine.states.listen((_) => notifyListeners());
      unawaited(engine.start(id).catchError((Object e, StackTrace st) => Problems.record(e, st)));
    }
    notifyListeners();
  }

  Future<void> _stopSync() async {
    _syncingFor = null;
    final e = _engine;
    if (e == null) return;
    _engine = null;
    storage.engine = null;
    await _appliedSub?.cancel();
    await _stateSub?.cancel();
    await e.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Back on screen: catch up at once rather than wait for the next check.
    if (state == AppLifecycleState.resumed) _engine?.wake();
  }

  Future<bool> syncNow() async => await _engine?.syncNow() ?? false;

  Future<void> signIn(String email, String password) async {
    await _auth.signInWithPassword(email: email, password: password);
  }

  /// Returns true when Supabase sent an email to confirm the address first.
  Future<bool> signUp(String email, String password) async {
    final res = await _auth.signUp(email: email, password: password, emailRedirectTo: Config.authRedirect);
    return res.session == null;
  }

  Future<void> resetPassword(String email) async {
    await _auth.resetPasswordForEmail(email, redirectTo: Config.authRedirect);
  }

  Future<void> signInWithGoogle() async {
    await _auth.signInWithOAuth(OAuthProvider.google, redirectTo: Config.authRedirect);
  }

  Future<void> signOut() async {
    await _stopSync();
    await _auth.signOut();
    notifyListeners();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    unawaited(_authSub?.cancel());
    unawaited(_stopSync());
    unawaited(_applied.close());
    super.dispose();
  }
}
