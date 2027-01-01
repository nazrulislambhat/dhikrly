// Change-log sync, the device part: a port of the website's lib/sync/engine.ts
// for one app (no tabs, so no leader election).
//
// 1. A change is saved on the device at once and turned into ops in a queue.
// 2. A moment later the queue goes to the server (sync_ops), which numbers
//    every op; each op has its own id, so sending twice never counts twice.
// 3. After sending, the device sends one "changed" nudge on the person's
//    channel; other devices fetch everything after the last number they saw.
// 4. A new device starts from a snapshot, then the ops after it, and keeps
//    what it had: counters take the larger number, lists keep every item.
//
// Storage keys, server rows and ids are the website's, so the app and the
// website are two devices on the same account.

import 'dart:async';
import 'dart:math' as math;

import 'js_json.dart';
import 'ops.dart';

/// Where the app keeps values: the website's localStorage, here.
abstract class KeyValueStore {
  String? get(String key);
  void set(String key, String value);
  void remove(String key);
  Iterable<String> get keys;
}

/// The account's side: Supabase tables sync_ops and sync_snapshots, and the
/// Realtime channel `dhikrly-sync-ops-<uid>`.
abstract class SyncBackend {
  /// Upsert rows into sync_ops, ignoring rows whose (user_id, op_id) exists.
  Future<void> insertOps(List<Map<String, Object?>> rows);

  /// Rows of sync_ops with id > [after], oldest first, at most [limit].
  Future<List<Map<String, Object?>>> fetchOps(String userId, int after, int limit);

  /// The snapshot row ({last_op_id, state}) or null.
  Future<Map<String, Object?>?> fetchSnapshot(String userId);

  /// Insert a snapshot unless one exists (the first device on the account).
  Future<void> insertFirstSnapshot(String userId, Map<String, Object?> state);

  /// Replace the snapshot.
  Future<void> saveSnapshot(String userId, int lastOpId, Map<String, Object?> state);

  /// What the sync before 2.12.0 kept, as stored values by key (lib/sync/legacy.ts).
  Future<Map<String, Object?>> readLegacyState(String userId);

  /// Join the person's channel. [onNudge] runs when another device sent ops;
  /// [onLive] when the connection comes up or goes down. Returns a closer.
  Future<void Function()> connect(String userId,
      {required void Function() onNudge, required void Function(bool live) onLive});

  /// Tell the person's other devices that ops were saved.
  Future<void> nudge();
}

enum SyncStatus { synced, syncing, offline, error }

class SyncState {
  const SyncState({required this.status, required this.lastSyncAt, required this.live});
  final SyncStatus status;
  final DateTime? lastSyncAt;
  final bool live;

  @override
  bool operator ==(Object other) =>
      other is SyncState && other.status == status && other.lastSyncAt == lastSyncAt && other.live == live;

  @override
  int get hashCode => Object.hash(status, lastSyncAt, live);
}

const String deviceKey = 'dhikrly_device_id_v1';
const String lastSyncKey = 'dhikrly_last_sync_v2';
String metaKey(String uid) => 'dhikrly_sync_meta_v2_$uid';
String queueKey(String uid) => 'dhikrly_sync_queue_v2_$uid';

const int _page = 1000;
const int _snapshotEvery = 500;

class SyncEngine {
  SyncEngine({
    required this.store,
    required this.backend,
    this.pushDelay = const Duration(milliseconds: 250),
    this.pollLive = const Duration(seconds: 5),
    this.pollOffline = const Duration(seconds: 3),
    this.retryDelay = const Duration(seconds: 5),
    this.joinRetryDelay = const Duration(seconds: 10),
    DateTime Function()? clock,
    String Function()? newId,
  })  : _clock = clock ?? DateTime.now,
        _newId = newId ?? _uuid4;

  final KeyValueStore store;
  final SyncBackend backend;
  final Duration pushDelay;
  final Duration pollLive;
  final Duration pollOffline;
  final Duration retryDelay;
  final Duration joinRetryDelay;
  final DateTime Function() _clock;
  final String Function() _newId;

  String? _userId;
  String _deviceId = '';
  int _session = 0;
  ({int cursor, int snapshotAt})? _meta;
  Timer? _pushTimer;
  Timer? _pullTimer;
  Timer? _pollTimer;
  DateTime _lastPoll = DateTime.fromMillisecondsSinceEpoch(0);
  Future<bool>? _pushing;
  Future<bool>? _pulling;
  bool _pullAgain = false;
  Future<bool>? _joining;
  bool _pushFailed = false;
  bool _pullFailed = false;
  bool _online = true;
  void Function()? _disconnect;

  SyncState _state = const SyncState(status: SyncStatus.synced, lastSyncAt: null, live: false);
  final _states = StreamController<SyncState>.broadcast();
  final _applied = StreamController<Set<String>>.broadcast();

  /// The current status, and its changes.
  SyncState get state => _state;
  Stream<SyncState> get states => _states.stream;

  /// Keys changed by another device (or by joining), after they are saved here.
  Stream<Set<String>> get applied => _applied.stream;

  String get deviceId => _deviceId;
  String? get userId => _userId;
  bool get hasJoined => _userId != null && store.get(metaKey(_userId!)) != null;

  /* ---------- status ---------- */

  void _setState({SyncStatus? status, DateTime? lastSyncAt, bool? live}) {
    final next = SyncState(
      status: status ?? _state.status,
      lastSyncAt: lastSyncAt ?? _state.lastSyncAt,
      live: live ?? _state.live,
    );
    if (next == _state) return;
    _state = next;
    if (!_states.isClosed) _states.add(next);
  }

  void _refreshStatus() {
    if (_userId == null) return _setState(status: SyncStatus.synced);
    if (!_online) return _setState(status: SyncStatus.offline);
    if (_pushFailed || _pullFailed) return _setState(status: SyncStatus.error);
    if (_readQueue().isNotEmpty || _pushing != null || _pulling != null || _joining != null) {
      return _setState(status: SyncStatus.syncing);
    }
    final at = _clock();
    store.set(lastSyncKey, '${at.millisecondsSinceEpoch}');
    _setState(status: SyncStatus.synced, lastSyncAt: at);
  }

  /// Tell the engine whether the phone is online; it catches up when it is.
  void setOnline(bool online) {
    _online = online;
    _refreshStatus();
    if (online) wake();
  }

  /* ---------- values ---------- */

  /// The value stored under [key], or [undefined].
  Object? read(String key) {
    final spec = specFor(key);
    final raw = store.get(key);
    if (spec == null) return raw ?? undefined;
    return parseStored(raw, spec);
  }

  /// Save a value the person changed on this device. Synced keys become ops.
  /// Pass [undefined] to remove the key.
  void write(String key, Object? value) {
    final spec = specFor(key);
    final beforeRaw = store.get(key);
    if (isUndefined(value)) {
      store.remove(key);
    } else {
      store.set(key, spec == null ? (value is String ? value : jsStringify(value)) : serialize(value, spec));
    }
    if (spec == null || _userId == null || !hasJoined) return;
    final afterRaw = store.get(key);
    final drafts = diffValue(key, parseStored(beforeRaw, spec), parseStored(afterRaw, spec), spec);
    if (drafts.isNotEmpty) _enqueue(drafts);
  }

  /// Save a value from the account; it is not turned back into ops.
  void _writeRemote(String key, Object? value) {
    final spec = specFor(key);
    if (spec == null) return;
    if (isUndefined(value)) {
      store.remove(key);
    } else {
      store.set(key, serialize(value, spec));
    }
  }

  Object? _stripLocal(Object? value, KeySpec spec) {
    final local = spec.local;
    if (local == null || value is! Map) return value;
    final out = <String, Object?>{...value.cast<String, Object?>()};
    for (final p in local) {
      if (!p.contains('.')) out.remove(p);
    }
    return out;
  }

  /// Every synced key on this device, without device-only fields.
  Map<String, Object?> _localState() {
    final out = <String, Object?>{};
    for (final key in store.keys.toList()) {
      final spec = specFor(key);
      if (spec == null) continue;
      final v = parseStored(store.get(key), spec);
      if (!isUndefined(v)) out[key] = _stripLocal(v, spec);
    }
    return out;
  }

  /* ---------- the queue ---------- */

  List<SyncOp> _readQueue() {
    final uid = _userId;
    if (uid == null) return const [];
    final raw = store.get(queueKey(uid));
    if (raw == null) return const [];
    try {
      final list = jsParse(raw);
      if (list is! List) return const [];
      return [for (final o in list) SyncOp.fromQueueJson((o! as Map).cast<String, Object?>())];
    } on Object {
      return const [];
    }
  }

  void _writeQueue(List<SyncOp> q) {
    final uid = _userId;
    if (uid == null) return;
    if (q.isNotEmpty) {
      store.set(queueKey(uid), jsStringify([for (final o in q) o.toQueueJson()]));
    } else {
      store.remove(queueKey(uid));
    }
  }

  void _saveMeta() {
    final uid = _userId;
    final m = _meta;
    if (uid == null || m == null) return;
    store.set(metaKey(uid), jsStringify({'cursor': m.cursor, 'snapshotAt': m.snapshotAt, 'specs': specsVersion}));
  }

  String _nowIso() =>
      _clock().toUtc().toIso8601String().replaceFirstMapped(RegExp(r'\.(\d{3})\d*Z$'), (m) => '.${m[1]}Z');

  void _enqueue(List<SyncOp> drafts, {String Function(SyncOp d, int i)? idFor}) {
    final at = _nowIso();
    final q = [..._readQueue()];
    for (var i = 0; i < drafts.length; i++) {
      final d = drafts[i];
      q.add(d.copyWith(opId: idFor != null ? idFor(d, i) : _newId(), clientTs: at, deviceId: _deviceId));
    }
    _writeQueue(coalesce(q));
    _refreshStatus();
    _schedulePush();
  }

  /* ---------- server ---------- */

  void _schedulePush([Duration? delay]) {
    if (_userId == null) return;
    _pushTimer?.cancel();
    _pushTimer = Timer(delay ?? pushDelay, () {
      _pushTimer = null;
      unawaited(push());
    });
  }

  void _schedulePull([Duration delay = Duration.zero]) {
    if (_userId == null) return;
    _pullTimer?.cancel();
    _pullTimer = Timer(delay, () {
      _pullTimer = null;
      unawaited(pull());
    });
  }

  /// Send the queue. Resolves true when nothing is left to send.
  Future<bool> push() {
    final uid = _userId;
    if (uid == null || _joining != null || _meta == null) return Future.value(false);
    final running = _pushing;
    if (running != null) return running;
    if (_readQueue().isEmpty) return Future.value(true);
    if (!_online) {
      _refreshStatus();
      return Future.value(false);
    }
    final mySession = _session;
    final f = () async {
      var sent = 0;
      try {
        for (;;) {
          if (_session != mySession) return false;
          final batch = _readQueue().take(500).toList();
          if (batch.isEmpty) break;
          final rows = [
            for (final op in batch)
              {
                'user_id': uid,
                'op_id': op.opId,
                'device_id': op.deviceId ?? _deviceId,
                'key': op.key,
                'type': op.type.name,
                'path': op.path,
                'value': isUndefined(op.value) ? null : op.value,
                'client_ts': op.clientTs,
              },
          ];
          await backend.insertOps(rows);
          final done = batch.map((o) => o.opId).toSet();
          _writeQueue(_readQueue().where((o) => !done.contains(o.opId)).toList());
          sent += batch.length;
        }
        _pushFailed = false;
        if (sent > 0) {
          unawaited(backend.nudge().catchError((Object _) {}));
          // Move the cursor past our own ops, in order.
          _schedulePull(const Duration(milliseconds: 300));
        }
        return true;
      } on Object {
        _pushFailed = true;
        _schedulePush(retryDelay);
        return false;
      } finally {
        _pushing = null;
        _refreshStatus();
      }
    }();
    _pushing = f;
    return f;
  }

  Future<List<SyncOp>> _fetchOps(String uid, int after) async {
    final out = <SyncOp>[];
    var from = after;
    for (;;) {
      final rows = await backend.fetchOps(uid, from, _page);
      for (final r in rows) {
        out.add(SyncOp.fromServerRow(r));
      }
      if (rows.length < _page) return out;
      from = (rows.last['id'] as num?)?.toInt() ?? from;
    }
  }

  /// Fetch and apply anything new. Resolves true when up to date.
  Future<bool> pull() {
    final uid = _userId;
    final meta = _meta;
    if (uid == null || meta == null || _joining != null) return Future.value(false);
    final running = _pulling;
    if (running != null) {
      _pullAgain = true;
      return running;
    }
    final mySession = _session;
    final f = () async {
      try {
        final batch = (await _fetchOps(uid, meta.cursor)).where((op) => specFor(op.key) != null).toList();
        final m = _meta;
        if (_session != mySession || m == null) return false;
        if (batch.isNotEmpty) {
          final keys = batch.map((o) => o.key).toSet();
          final values = {for (final k in keys) k: read(k)};
          final changed = applyBatch(values, batch, _deviceId, _readQueue());
          changed.forEach(_writeRemote);
          final top = batch.map((o) => o.id ?? 0).fold<int>(m.cursor, math.max);
          _meta = (cursor: top, snapshotAt: m.snapshotAt);
          _saveMeta();
          _announce(changed.keys.toSet());
        }
        _pullFailed = false;
        unawaited(_maybeSnapshot());
        return true;
      } on Object {
        _pullFailed = true;
        return false;
      } finally {
        _pulling = null;
        _refreshStatus();
        if (_pullAgain) {
          _pullAgain = false;
          _schedulePull();
        }
      }
    }();
    _pulling = f;
    return f;
  }

  void _announce(Set<String> keys) {
    if (keys.isEmpty || _applied.isClosed) return;
    _applied.add(keys);
  }

  Future<void> _maybeSnapshot() async {
    final uid = _userId;
    final m = _meta;
    if (uid == null || m == null || _readQueue().isNotEmpty) return;
    if (m.cursor - m.snapshotAt < _snapshotEvery) return;
    final at = m.cursor;
    try {
      await backend.saveSnapshot(uid, at, _localState());
      final now = _meta;
      if (now != null) {
        _meta = (cursor: now.cursor, snapshotAt: at);
        _saveMeta();
      }
    } on Object {
      // The next pull tries again.
    }
  }

  /* ---------- joining ---------- */

  Future<bool> _join(String uid, int mySession) async {
    var base = await backend.fetchSnapshot(uid);
    var ops = await _fetchOps(uid, ((base?['last_op_id'] as num?) ?? 0).toInt());
    if (_session != mySession) return false;

    if (base == null && ops.isEmpty) {
      // The first device on the new sync: bring in what the old sync kept,
      // keeping this device's own values, and make that the starting point.
      Map<String, Object?> legacy;
      try {
        legacy = await backend.readLegacyState(uid);
      } on Object {
        legacy = const {};
      }
      if (_session != mySession) return false;
      final here = _localState();
      final imported = <String>{};
      for (final e in legacy.entries) {
        final spec = specFor(e.key);
        if (spec == null) continue;
        final mine = here.containsKey(e.key) ? here[e.key] : undefined;
        final merged = mergeForJoin(e.value, mine, spec);
        if (!deepEqual(merged, mine)) {
          _writeRemote(e.key, merged);
          imported.add(e.key);
        }
      }
      _announce(imported);
      await backend.insertFirstSnapshot(uid, _localState());
      base = await backend.fetchSnapshot(uid);
      ops = await _fetchOps(uid, ((base?['last_op_id'] as num?) ?? 0).toInt());
      if (_session != mySession) return false;
    }

    final baseAt = ((base?['last_op_id'] as num?) ?? 0).toInt();
    final server = <String, Object?>{...((base?['state'] as Map?)?.cast<String, Object?>() ?? const {})};
    for (final op in ops) {
      if (specFor(op.key) != null) {
        server[op.key] = applyOp(server.containsKey(op.key) ? server[op.key] : undefined, op);
      }
    }

    final local = _localState();
    final changedKeys = <String>{};
    final drafts = <SyncOp>[];
    for (final key in <String>{...keysOf(server), ...keysOf(local)}) {
      final spec = specFor(key);
      if (spec == null) continue;
      final l = local.containsKey(key) ? local[key] : undefined;
      final s = server.containsKey(key) ? server[key] : undefined;
      final merged = mergeForJoin(l, s, spec);
      if (!deepEqual(merged, l)) {
        // Device-only fields stay as they are.
        final current = read(key);
        Object? keep = merged;
        final localPaths = spec.local;
        if (localPaths != null && current is Map && merged is Map) {
          keep = <String, Object?>{
            ...merged.cast<String, Object?>(),
            for (final p in localPaths)
              if (current.containsKey(p)) p: current[p],
          };
        }
        _writeRemote(key, keep);
        changedKeys.add(key);
      }
      drafts.addAll(diffValue(key, s, merged, spec));
    }

    final cursor = ops.map((o) => o.id ?? 0).fold<int>(baseAt, math.max);
    _meta = (cursor: cursor, snapshotAt: baseAt);
    _saveMeta();
    // The same catch-up always gets the same ids, so sending twice adds nothing.
    if (drafts.isNotEmpty) {
      _enqueue(
        drafts,
        idFor: (d, i) => stableId(
          '$_deviceId|join|$cursor|$i|${d.key}|${d.type.name}|${d.path.join('/')}|${jsStringifyOrNull(d.value) ?? 'undefined'}',
        ),
      );
    }
    _announce(changedKeys);
    return true;
  }

  /* ---------- lifecycle ---------- */

  /// Start syncing for a signed-in person. Safe to call again for the same person.
  Future<void> start(String uid) async {
    if (_userId == uid) return;
    stop();
    _userId = uid;
    _session += 1;
    final mySession = _session;
    _pushFailed = _pullFailed = false;
    _deviceId = store.get(deviceKey) ?? '';
    if (_deviceId.isEmpty) {
      _deviceId = _newId();
      store.set(deviceKey, _deviceId);
    }
    final rawMeta = store.get(metaKey(uid));
    _meta = null;
    if (rawMeta != null) {
      try {
        final m = (jsParse(rawMeta)! as Map).cast<String, Object?>();
        // Keys were added to the sync since this device joined: join again,
        // which merges what it has under them with the account.
        _meta = m['specs'] == specsVersion
            ? (cursor: (m['cursor']! as num).toInt(), snapshotAt: ((m['snapshotAt'] as num?) ?? 0).toInt())
            : null;
      } on Object {
        _meta = null;
      }
    }
    _refreshStatus();

    try {
      final close = await backend.connect(
        uid,
        onNudge: () => _schedulePull(),
        onLive: (live) {
          _setState(live: live);
          // After a reconnect, catch up on anything missed while it was down.
          if (live) _schedulePull();
        },
      );
      if (_session != mySession) {
        close();
        return;
      }
      _disconnect = close;
    } on Object {
      // Polling still keeps the device up to date.
    }

    // The live connection drops now and then; checking every few seconds keeps
    // changes within seconds anyway.
    _pollTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      final every = _state.live ? pollLive : pollOffline;
      if (_clock().difference(_lastPoll) < every) return;
      _lastPoll = _clock();
      _schedulePull();
      _schedulePush(Duration.zero);
    });

    while (_meta == null && _session == mySession) {
      final j = _join(uid, mySession).catchError((Object _) {
        _pullFailed = true;
        return false;
      });
      _joining = j;
      _refreshStatus();
      await j;
      _joining = null;
      _refreshStatus();
      if (_meta == null && _session == mySession) await Future<void>.delayed(joinRetryDelay);
    }
    if (_session != mySession) return;
    _pullFailed = false;
    _schedulePull();
    _schedulePush(Duration.zero);
  }

  /// The app came back to the screen, or the network came back.
  void wake() {
    _schedulePull();
    _schedulePush(Duration.zero);
  }

  void stop() {
    _session += 1;
    _pushTimer?.cancel();
    _pullTimer?.cancel();
    _pollTimer?.cancel();
    _pushTimer = _pullTimer = _pollTimer = null;
    _disconnect?.call();
    _disconnect = null;
    _meta = null;
    _userId = null;
    _joining = null;
    _setState(status: SyncStatus.synced, live: false);
  }

  /// Send anything waiting and fetch anything new. True when fully up to date.
  Future<bool> syncNow() async {
    if (_userId == null) return false;
    final j = _joining;
    if (j != null) await j;
    final sent = await push();
    final fetched = await pull();
    _refreshStatus();
    return sent && fetched;
  }

  /// Erase keys on this device only; the next start takes the account's copy.
  void eraseThisDevice(Iterable<String> keys) {
    for (final k in keys) {
      store.remove(k);
    }
    final uid = _userId;
    if (uid != null) {
      store.remove(metaKey(uid));
      store.remove(queueKey(uid));
    }
    _meta = null;
  }

  Future<void> dispose() async {
    stop();
    await _states.close();
    await _applied.close();
  }
}

final math.Random _random = math.Random.secure();

String _uuid4() {
  final b = List<int>.generate(16, (_) => _random.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  String h(int i) => b[i].toRadixString(16).padLeft(2, '0');
  final s = List.generate(16, h).join();
  return '${s.substring(0, 8)}-${s.substring(8, 12)}-${s.substring(12, 16)}-${s.substring(16, 20)}-${s.substring(20)}';
}
